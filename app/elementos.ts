import { readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { extname,basename } from 'node:path';
import { camposDoHtml, limparCss, nomeDoElemento, problemaDoCss } from '../nucleo/elemento';
import { ELEMENTOS_DO_APP } from '../nucleo/prontos';
import { usoDoElemento } from '../nucleo/blocos';
import { arquivoDoItem, itemDoArquivo } from '../nucleo/item';
import { objeto, validarElemento } from '../nucleo/validar';
import type { Configuracoes, Elemento } from '../nucleo/tipos';
import type { ArquivoSolto, PonteRDarter, ResultadoDeImportacao } from '../nucleo/contrato';
import type { Dependencias } from './projetos';
import { caminhoSeguro, erroDe, Falha, gravar, nomeSeguro, responder } from './disco';
import { tipoImagem } from './protocolo';

export async function lerSolto(arquivo:string):Promise<ArquivoSolto>{
  return {nome:basename(arquivo),dados:await readFile(arquivo)};
}
const base=(f:ArquivoSolto)=>basename(f.nome,extname(f.nome));
const texto=(f:ArquivoSolto)=>new TextDecoder('utf-8',{fatal:true}).decode(f.dados);

export function criarElementos(d:Dependencias,obter:()=>Configuracoes){
  async function pasta(){
    const {elementos}=obter().pastas;
    try{return await realpath(elementos)}
    catch(e){throw new Falha('A pasta dos elementos não está disponível: '+elementos+'. Conecte o disco ou escolha outra pasta em Configurações.',undefined,String(e))}
  }
  async function destino(nome:string){
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(nome))throw new Falha('Nome de elemento inválido.');
    return caminhoSeguro(await pasta(),nome+'.json');
  }
  async function listar(){
    const raiz=await pasta();
    const arquivos=await readdir(raiz);
    if(!arquivos.includes('.rdarter-inicializado')){
      for(const e of ELEMENTOS_DO_APP){
        await writeFile(await destino(e.nome),JSON.stringify(e,null,2),{flag:'wx'}).catch(erro=>{
          if(!erroDe(erro,'EEXIST'))throw erro;
        });
      }
      await gravar(await caminhoSeguro(raiz,'.rdarter-inicializado'),'');
    }
    const elementos:Elemento[]=[];
    for(const nome of await readdir(raiz)){
      if(!nome.endsWith('.json'))continue;
      try{
        const arquivo=await caminhoSeguro(raiz,nome);
        const r=validarElemento(JSON.parse(await readFile(arquivo,'utf8')));
        if(r.ok && r.elemento.nome+'.json'===nome)elementos.push(r.elemento);
      }catch{continue}
    }
    return elementos;
  }
  async function salvar(dado:unknown,novo=false){
    const r=validarElemento(dado);
    if(!r.ok)throw new Falha(r.mensagem);
    const e=structuredClone(r.elemento);
    const conteudo=e.tipo==='html'?e:e.tipo==='funcao'?null:e.bloco.tipo==='texto'?e.bloco:usoDoElemento(e.bloco)?.copia;
    if(conteudo){
      if('css' in conteudo){
        // limparCss devolve vazio quando não consegue ler: gravar assim apagaria o estilo da pessoa.
        const problema=problemaDoCss(conteudo.css);
        if(problema?.startsWith('CSS:'))throw new Falha('O elemento não foi salvo. '+problema+'.');
        conteudo.css=limparCss(conteudo.css);
      }
      conteudo.html=(await d.limpar([conteudo.html]))[0]!;
      if(e.tipo==='html')e.campos=camposDoHtml(e.html);
    }
    const arquivo=await destino(e.nome);
    if(novo)await writeFile(arquivo,JSON.stringify(e,null,2),{flag:'wx',flush:true});
    else await gravar(arquivo,JSON.stringify(e,null,2));
    return e;
  }
  async function importar(lote:ArquivoSolto[]){
    const resposta:ResultadoDeImportacao={importados:[],falhas:[]};
    const usados=(await listar()).map(e=>e.nome);
    const falha=(f:ArquivoSolto,erro:unknown)=>resposta.falhas.push({arquivo:f.nome,motivo:erro instanceof Error?erro.message:String(erro)});
    async function adicionar(f:ArquivoSolto,dado:unknown){
      if(!objeto(dado)||typeof dado.html!=='string')throw Error('Falta o HTML do elemento.');
      const rotulo=typeof dado.rotulo==='string'?dado.rotulo:typeof dado.nome==='string'?dado.nome:base(f);
      const nome=nomeDoElemento(rotulo,usados);
      const e=await salvar({formato:'rdarter/elemento',versao:2,nome,rotulo,tipo:'html',html:dado.html,
        css:dado.css??'',campos:camposDoHtml(dado.html),exemplo:dado.exemplo??{},...(dado.fontes!==undefined&&{fontes:dado.fontes})},true);
      usados.push(e.nome);
      resposta.importados.push(e);
    }
    const htmls=lote.filter(f=>/\.html?$/i.test(f.nome));
    const folhas=new Map<ArquivoSolto,string[]>();
    for(const f of lote.filter(f=>/\.css$/i.test(f.nome))){
      const par=htmls.length===1?htmls[0]:htmls.find(h=>base(h)===base(f));
      if(!par){falha(f,'Falta o HTML');continue}
      try{folhas.set(par,[...folhas.get(par)??[],texto(f)])}catch(e){falha(f,e)}
    }
    for(const f of lote){
      try{
        if(/\.css$/i.test(f.nome))continue;
        if(/\.r$/i.test(f.nome)){
          const item=itemDoArquivo(texto(f),usados);
          if(!item)throw Error('Não encontrei uma função neste arquivo.');
          // Só roda depois que a pessoa vir o código.
          const e=await salvar({...item,conferir:true},true);
          usados.push(e.nome);
          resposta.importados.push(e);
        }else if(htmls.includes(f)){
          const separado=await d.separar(texto(f));
          await adicionar(f,{rotulo:separado.titulo??base(f),html:separado.html,css:[separado.css,...folhas.get(f)??[]].join('\n')});
        }else if(/\.json$/i.test(f.nome)){
          const lido:unknown=JSON.parse(texto(f));
          for(const item of Array.isArray(lido)?lido:[lido]){
            try{await adicionar(f,item)}catch(e){falha(f,e)}
          }
        }else{
          const tipo=tipoImagem(f.dados);
          const src='data:image/'+tipo+';base64,'+Buffer.from(f.dados).toString('base64');
          await adicionar(f,{html:'<img src="'+src+'" alt="">',css:'img { display: block; width: 100%; }'});
        }
      }catch(e){falha(f,e)}
    }
    return resposta;
  }
  const elemento:PonteRDarter['elemento']={
    listar:()=>responder(listar),
    salvar:e=>responder(()=>salvar(e)),
    excluir:nome=>responder(async()=>{
      const arquivo=await destino(nome);
      try{await d.lixeira(arquivo)}
      catch(e){throw new Falha('Não consegui mandar o elemento para a lixeira.',undefined,String(e))}
      return null;
    }),
    exportar:nome=>responder(async()=>{
      const r=validarElemento(JSON.parse(await readFile(await destino(nome),'utf8')));
      if(!r.ok||r.elemento.tipo!=='funcao')throw new Falha('Só itens feitos com uma função em R podem ser exportados.');
      const arquivo=await d.escolherSaida?.(nomeSeguro(r.elemento.rotulo)+'.R');
      if(!arquivo)return null;
      await gravar(arquivo,arquivoDoItem(r.elemento));
      return {arquivo};
    }),
    abrirPasta:()=>responder(async()=>{await d.abrirPasta(await pasta());return null}),
    importar:lote=>responder(async()=>{
      if(lote)return importar(lote);
      const arquivos:ArquivoSolto[]=[];
      const falhas:ResultadoDeImportacao['falhas']=[];
      for(const arquivo of await d.escolher('elementos')){
        try{arquivos.push(await lerSolto(arquivo))}catch(e){falhas.push({arquivo,motivo:String(e)})}
      }
      const r=await importar(arquivos);
      r.falhas.push(...falhas);
      return r;
    })
  };
  return {elemento,listar};
}
