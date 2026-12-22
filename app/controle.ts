import { instalar, localizarR, verificar } from './ambiente';
import { SessaoR } from './r-sessao';
import { Falha, responder } from './disco';
import type { Servicos } from './canais';
import type { EventoDeResultado, EventoDeInstalacao, SituacaoDoR } from '../nucleo/contrato';
import type { Projeto, ResultadoDeBloco } from '../nucleo/tipos';
import { validarProjeto } from '../nucleo/validar';

type Resultados = Record<string,ResultadoDeBloco>;
interface Dependencias {
  servidor:string;
  versao:string;
  salvo:()=>Promise<string|null>;
  definirR:(caminho:string)=>Promise<void>;
  escolher:()=>Promise<string|null>;
  localizar?:typeof localizarR;
  verificar?:typeof verificar;
  autorizar:(pasta:string)=>Promise<void>;
  ler:(pasta:string, projeto:Projeto)=>Promise<Resultados>;
  guardar:(pasta:string, projeto:Projeto, resultados:Resultados)=>Promise<void>;
  tempo:()=>Promise<number>;
  emitir:(e:EventoDeResultado)=>void;
  situacao:(s:SituacaoDoR)=>void;
  instalar:(e:EventoDeInstalacao)=>void;
}
export function criarControle(d:Dependencias) {
  let sessao:SessaoR|undefined;
  let estado:SituacaoDoR|undefined;
  let geracao=0;
  let instalacao:AbortController|undefined;
  let gravacao:Promise<void>=Promise.resolve();
  let pastaDaSessao:string|undefined;
  let ativo:{pasta:string; projeto:Projeto; resultados:Resultados; pedido:number}|undefined;
  const localizar=d.localizar??localizarR;
  function situacao(s:SituacaoDoR) {
    estado=s;
    d.situacao(s);
  }
  function encerrar() {
    geracao++;
    sessao?.encerrar();
    sessao=undefined;
    estado=undefined;
  }
  function resultado(e:EventoDeResultado) {
    if(!ativo || ativo.pedido!==e.pedido) return;
    if(e.tipo==='bloco') {
      ativo.resultados[e.id]=e.resultado;
      d.emitir(e);
      return;
    }
    const {pasta,projeto,resultados}=ativo;
    ativo=undefined;
    // Um teste interrompido também guarda o que terminou: o próximo continua dali.
    const guardar=gravacao.then(()=>d.guardar(pasta,projeto,resultados));
    gravacao=guardar.catch(()=>{});
    // Perder o preenchimento da próxima abertura não invalida o teste que a pessoa está vendo.
    void gravacao.then(()=>d.emitir(e));
  }
  const r:Servicos['r']={
    async situacao() {
      if(estado) return estado;
      const caminho=await localizar(await d.salvo());
      return estado??{estado:caminho?'pronto':'ausente'};
    },
    testar:p=>responder(async()=>{
      const atual=++geracao;
      sessao?.cancelar();
      const validado=validarProjeto(p.projeto);
      if(!validado.ok) throw new Falha(validado.mensagem);
      await d.autorizar(p.pasta);
      await gravacao;
      if(atual!==geracao) throw new Falha('Teste cancelado.','cancelado');
      const [caminho,tempo,resultados]=await Promise.all([
        sessao?undefined:d.salvo().then(localizar),d.tempo(),p.desde?d.ler(p.pasta,validado.projeto):{} as Resultados,
      ]);
      if(atual!==geracao) throw new Falha('Teste cancelado.','cancelado');
      if(!sessao) {
        if(!caminho) throw new Falha('Não encontrei o R. Confira a instalação em Configurações.');
        sessao=new SessaoR({r:caminho,servidor:d.servidor,emitir:resultado,situacao});
      }
      const prefixo:Resultados={};
      if(p.desde) for(const b of validado.projeto.secoes.flatMap(s=>s.blocos)) {
        if(b.id===p.desde) break;
        if(b.tipo==='codigo' && Object.hasOwn(resultados,b.id)) prefixo[b.id]=resultados[b.id]!;
      }
      ativo={pasta:p.pasta,projeto:validado.projeto,resultados:prefixo,pedido:p.pedido};
      pastaDaSessao=p.pasta;
      sessao.testar({...p,projeto:validado.projeto},tempo);
      return null;
    }),
    async cancelar() {
      geracao++;
      sessao?.cancelar();
      return {ok:true,valor:null};
    },
  };
  const ambiente:Servicos['ambiente']={
    async verificar() {
      const dados=await (d.verificar??verificar)(await d.salvo(),d.versao);
      if(estado?.estado!=='ocupado') situacao(dados.r?{estado:'pronto',versao:dados.r.versao}:{estado:'ausente'});
      return dados;
    },
    instalar:passo=>responder(async()=>{
      if(instalacao) throw new Falha('A instalação já está em andamento.');
      const controle=instalacao=new AbortController();
      encerrar();
      void d.salvo().then(salvo=>instalar(passo,salvo,d.instalar,controle.signal))
        .catch(erro=>d.instalar({tipo:'fim',passo,ok:false,mensagem:'Não consegui instalar.',detalhes:String(erro)}))
        .finally(()=>{instalacao=undefined});
      return null;
    }),
    escolherR:()=>responder(async()=>{
      const caminho=await d.escolher();
      if(!caminho) return null;
      if(!/(^|[/\\])Rscript(\.exe)?$/i.test(caminho) || await localizar(caminho)!==caminho)
        throw new Falha('Escolha o executável Rscript da instalação do R.');
      await d.definirR(caminho);
      encerrar();
      return ambiente.verificar();
    }),
  };
  return {r,ambiente,
    /** O R trabalha dentro da pasta do projeto, e o Windows não deixa mover uma pasta em uso. */
    async largar(pasta:string){if(pasta===pastaDaSessao)encerrar();await gravacao},
    encerrar:async()=>{encerrar();instalacao?.abort();await gravacao}};
}
