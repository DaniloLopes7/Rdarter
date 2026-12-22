import { lstat, mkdir, readdir, rename, unlink, writeFile, realpath } from 'node:fs/promises';
import { dirname, join, isAbsolute, relative, sep } from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import type { Resposta } from '../nucleo/contrato';

export function nomeSeguro(titulo:string){
  // Pasta com ponto na frente é oculta no Linux, e a lista de projetos não a mostra.
  const base=Array.from(titulo.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').replace(/\.{2,}/g,'').trim().replace(/^[. ]+/,''))
    .slice(0,60).join('').replace(/[. ]+$/,'') || 'Documento';
  return /^(con|aux|prn|nul|com[0-9¹²³]|lpt[0-9¹²³]|conin\$|conout\$) *(\.|$)/i.test(base)?'_'+base:base;
}
/** O R é outro programa e não lê de dentro do pacote do app instalado. O instalador deixa `dist/r` fora dele. */
export const foraDoPacote=(caminho:string)=>caminho.replace(/app\.asar(?=[/\\])/,'app.asar.unpacked');
export function dentro(pasta:string,arquivo:string){
  const parte=relative(pasta,arquivo);
  return !isAbsolute(parte)&&parte!=='..'&&!parte.startsWith('..'+sep);
}
export function erroDe(e:unknown,codigo:string){return e instanceof Error && 'code' in e && e.code===codigo}
export async function caminhoSeguro(pasta:string,relativo:string){
  const partes=relativo.split(/[/\\]/);
  if(!isAbsolute(pasta)||partes.some(p=>!p||/[. ]$|[:\0]/.test(p)))throw Error('Caminho inválido.');
  let atual=pasta;
  if(await realpath(pasta)!==pasta)throw Error('A pasta mudou.');
  for(const parte of partes){
    atual=join(atual,parte);
    const estado=await lstat(atual).catch(e=>{if(!erroDe(e,'ENOENT'))throw e});
    if(estado && (estado.isSymbolicLink() || (!estado.isDirectory() && (!estado.isFile()||estado.nlink>1))))
      throw Error('O caminho contém um atalho ou arquivo inválido.');
  }
  return atual;
}
/** O R grava os gráficos aqui. Um atalho plantado na pasta faria ele escrever em outro lugar. */
export async function garantirFiguras(pasta:string){
  const figuras=await caminhoSeguro(pasta,'.rdarter/figuras');
  await mkdir(figuras,{recursive:true});
  for(const nome of await readdir(figuras))await caminhoSeguro(pasta,'.rdarter/figuras/'+nome);
}
/** No Windows, antivírus, OneDrive e indexador seguram um arquivo por instantes. Trocar o nome falha até eles soltarem. */
async function trocarNome(de:string,para:string,sinal:AbortSignal|undefined,{trocar=rename,windows=process.platform==='win32'}:Troca){
  const fim=Date.now()+1000;
  for(let espera=20;;espera=Math.min(espera*2,200)){
    sinal?.throwIfAborted();
    try{return await trocar(de,para)}
    catch(e){if(!windows||Date.now()>=fim||!['EPERM','EBUSY','EACCES'].some(c=>erroDe(e,c)))throw e}
    await esperar(espera);
  }
}
interface Troca{trocar?:(de:string,para:string)=>Promise<void>;windows?:boolean}
export async function gravar(arquivo:string,dados:string|Uint8Array,sinal?:AbortSignal,troca:Troca={}){
  const temp=join(dirname(arquivo),randomUUID()+'.tmp');
  try{
    await writeFile(temp,dados,{flag:'wx',flush:true});
    await trocarNome(temp,arquivo,sinal,troca);
  }catch(e){await unlink(temp).catch(()=>{});throw e}
}
export class Falha extends Error{
  constructor(mensagem:string,readonly codigo?:Extract<Resposta<never>,{ok:false}>['codigo'],readonly detalhes?:string){super(mensagem)}
}
export async function responder<T>(acao:()=>Promise<T>):Promise<Resposta<T>>{
  try{return {ok:true,valor:await acao()}}
  catch(e){
    if(e instanceof Falha)return {ok:false,mensagem:e.message,codigo:e.codigo,detalhes:e.detalhes};
    return {ok:false,mensagem:'Não foi possível concluir a operação. Confira a pasta e as permissões.',detalhes:String(e)};
  }
}
