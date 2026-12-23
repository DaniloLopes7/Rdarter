import { validarResultados } from "./validacao";
import { createInterface } from 'node:readline';
import { randomUUID } from 'node:crypto';
import { enderecoDeArquivo, type EventoDeResultado, type PedidoDeTeste, type SituacaoDoR } from '../nucleo/contrato';
import { rodaR, todosOsBlocos } from '../nucleo/blocos';
import { codigoDoItem, medidaDoItem } from '../nucleo/item';
import { medidaDoGrafico, colunasDoCartao } from '../nucleo/json-para-qmd';
import { iniciar, encerrarArvore } from './processos';

interface Opcoes {
  r:string;
  servidor:string;
  emitir:(e:EventoDeResultado)=>void;
  situacao?:(s:SituacaoDoR)=>void;
  argumentos?:string[];
  folgaMs?:number;
  /** Abrir o R pode levar muito mais que um bloco, por exemplo no primeiro uso do Windows. */
  aberturaMs?:number;
}

function blocosDeTeste({projeto}:PedidoDeTeste, padrao:number) {
  return todosOsBlocos(projeto).filter(rodaR).map(b=>b.tipo==='item'?{
    id:b.id, r:codigoDoItem(b,projeto.pagina), item:true, executar:true, tempoLimite:padrao, medida:medidaDoItem(b,projeto.pagina), colunas:null,
  }:({
    id:b.id, item:false, r:b.r, executar:b.executar!==false, tempoLimite:b.tempoLimite??padrao,
    medida:medidaDoGrafico(b,projeto.pagina),colunas:colunasDoCartao(b,projeto.pagina),
  }));
}

export class SessaoR {
  private processo?:ReturnType<typeof iniciar>;
  private pasta?:string;
  private fotos:string[]=[];
  private atual?:PedidoDeTeste;
  private blocos:ReturnType<typeof blocosDeTeste>=[];
  private indice=0;
  /** Posições dos blocos que o pedido roda, na ordem. */
  private fila:number[]=[];
  private prazo?:NodeJS.Timeout;
  private lote='';
  private versao?:string;
  private padrao=10;
  /** O bloco atual derrubou o R ou passou do limite: os seguintes ficam sem teste. */
  private perdida=false;
  /** O R já abriu e espera pedidos. */
  private aberta=false;
  constructor(private opcoes:Opcoes) {}

  private abrir(pasta:string) {
    const {r,servidor,argumentos}=this.opcoes;
    const filho=iniciar(r,[...(argumentos??['--vanilla']),servidor],pasta);
    this.processo=filho;
    this.pasta=pasta;
    this.aberta=false;
    let detalhes='';
    filho.stderr.setEncoding('utf8').on('data',(texto:string)=>{detalhes=(detalhes+texto).slice(-4096)});
    const falha=(erro?:Error)=>{
      if(this.processo!==filho) return;
      this.fechar();
      this.fim(false,detalhes||erro?.message||'O supervisor do R foi interrompido.');
    };
    filho.once('error',falha);
    filho.once('close',()=>falha());
    filho.stdin.on('error',falha);
    createInterface({input:filho.stdout,crlfDelay:Infinity}).on('line',linha=>{
      if(this.processo!==filho) return;
      try { this.receber(linha); }
      catch { falha(Error('Resposta inválida do supervisor do R.')); }
    });
  }

  testar(p:PedidoDeTeste,tempoPadrao=10) {
    this.cancelar();
    clearTimeout(this.prazo);
    if(this.pasta!==p.pasta) this.fechar();
    this.atual=p;
    this.padrao=tempoPadrao;
    this.perdida=false;
    this.lote=randomUUID();
    this.blocos=blocosDeTeste(p,tempoPadrao);
    this.indice=Math.max(0,this.blocos.findIndex(b=>b.id===p.desde));
    for(let i=0;i<this.indice;i++) {
      if(this.fotos[i]!==JSON.stringify(this.blocos[i])) this.indice=0;
    }
    // Um item não muda o ambiente: dá para rodar só ele, se tudo o que vem antes já rodou.
    let so=p.so?.map(id=>this.blocos.findIndex(b=>b.id===id&&b.item)).filter(i=>i>=0).sort((a,b)=>a-b)??[];
    if(so.length&&!this.blocos.slice(0,so.at(-1)).every((b,i)=>so.includes(i)||this.fotos[i]===JSON.stringify(b))) so=[];
    if(!so.length) this.fotos.length=this.indice;
    this.fila=so.length?so:this.blocos.map((_,i)=>i).slice(this.indice);
    this.indice=0;
    if(!this.blocos.length) return this.fim(false);
    this.opcoes.situacao?.({estado:'ocupado',versao:this.versao});
    if(!this.processo) this.abrir(p.pasta);
    this.limitar();
    this.processo!.stdin.write(JSON.stringify({
      comando:'testar',pedido:p.pedido,pasta:'.rdarter/figuras',
      aPartirDe:so.length?'':this.blocos[this.fila[0]!-1]?.id,
      blocos:this.fila.map(i=>so.length?{...this.blocos[i]!,depoisDe:this.blocos[i-1]?.id??''}:this.blocos[i]!),
    })+'\n');
  }

  private receber(linha:string) {
    const e=JSON.parse(linha);
    if(e.evento==='reabrindo') {
      this.aberta=false;
      this.fotos=[];
      this.opcoes.situacao?.({estado:'reiniciando',versao:this.versao});
      if(this.atual) this.limitar();
      return;
    }
    if(e.evento==='pronto') {
      this.versao=e.r;
      this.aberta=true;
      this.opcoes.situacao?.({estado:this.atual?'ocupado':'pronto',versao:this.versao});
      if(this.atual) this.limitar();
      return;
    }
    const p=this.atual;
    if(!p||p.pedido!==e.pedido) return;
    if(e.evento==='semFoto' && (p.desde||p.so)) {
      this.fechar();
      this.atual=undefined;
      return this.testar({...p,desde:undefined,so:undefined},this.padrao);
    }
    if(e.evento==='fim') {
      if(!this.perdida && this.indice!==this.fila.length) throw Error('Resposta incompleta.');
      return this.fim(false);
    }
    const posicao=this.fila[this.indice],bloco=posicao===undefined?undefined:this.blocos[posicao];
    if(e.evento!=='bloco'||posicao===undefined||!bloco||bloco.id!==e.id) throw Error('Bloco inesperado.');
    const resultado=e.resultado;
    resultado.graficos=resultado.graficos.map((arquivo:string)=>{
      const relativo=arquivo.replaceAll('\\','/');
      if(!/^\.rdarter\/figuras\/[a-z0-9-]+\.(?:png|svg)$/.test(relativo)) throw Error('Gráfico inválido.');
      return enderecoDeArquivo(p.pasta,relativo)+'?v='+this.lote;
    });
    if(!validarResultados({[bloco.id]:resultado})) throw Error("Resultado inválido.");
    this.perdida=e.sessaoPerdida===true;
    if(this.perdida) this.fotos=[];
    else this.fotos[posicao]=JSON.stringify(bloco);
    this.indice++;
    this.limitar();
    this.opcoes.emitir({tipo:'bloco',pedido:p.pedido,id:e.id,resultado});
  }

  private limitar() {
    clearTimeout(this.prazo);
    const b=this.aberta && !this.perdida?this.blocos[this.fila[this.indice]??-1]:undefined;
    this.prazo=setTimeout(()=>{
      const p=this.atual;
      this.fechar();
      if(p&&b) this.opcoes.emitir({tipo:'bloco',pedido:p.pedido,id:b.id,resultado:{
        status:'tempo',saida:[],avisos:[],graficos:[],
        erros:[{linha:1,mensagem:'O supervisor do R não respondeu no tempo limite.'}],
      }});
      this.fim(false,b?undefined:'O R não respondeu. Teste de novo.');
    },this.aberta?(b?.tempoLimite??0)*1000+(this.opcoes.folgaMs??5000):this.opcoes.aberturaMs??60000);
  }

  private fim(cancelado:boolean,falha?:string) {
    clearTimeout(this.prazo);
    const pedido=this.atual?.pedido;
    this.atual=undefined;
    if(this.processo) this.prazo=setTimeout(()=>this.fechar(),600000).unref();
    this.opcoes.situacao?.({estado:'pronto',versao:this.versao});
    if(pedido!==undefined) this.opcoes.emitir({tipo:'fim',pedido,cancelado,...(falha?{falha}:{})});
  }
  private fechar() {
    clearTimeout(this.prazo);
    if(this.processo) encerrarArvore(this.processo);
    this.processo=undefined;
    this.fotos=[];
  }
  cancelar() {
    if(!this.atual) return;
    this.fechar();
    this.fim(true);
  }
  encerrar() { this.cancelar();this.fechar(); }
}
