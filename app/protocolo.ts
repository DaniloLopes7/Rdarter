import { readFile, realpath } from 'node:fs/promises';
import { extname,join,relative } from 'node:path';
import { caminhoSeguro,dentro } from './disco';
import { formatoDaFonte } from './fonte';

/** Registre antes do evento ready. Sem `standard`, os endereços relativos à base do projeto não resolvem. */
export const ESQUEMA={scheme:'rdarter',privileges:{standard:true,secure:true,supportFetchAPI:true,codeCache:true}};
export const ENDERECO_DO_EDITOR='rdarter://editor/index.html';
const TIPOS:Record<string,string>={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff',
  '.json':'application/json','.wasm':'application/wasm',
};
/** A interface vem daqui, e não de file:, que daria à janela o alcance de qualquer arquivo do disco. */
export async function servirEditor(endereco:string,raiz:string){
  try{
    const arquivo=join(raiz,decodeURIComponent(new URL(endereco).pathname));
    const tipo=TIPOS[extname(arquivo)];
    if(!dentro(raiz,arquivo)||!tipo)throw Error();
    return new Response(new Uint8Array(await readFile(arquivo)),{headers:{'Content-Type':tipo,'X-Content-Type-Options':'nosniff'}});
  }catch{return new Response(null,{status:404})}
}
/** Programas de desenho põem comentários e um DOCTYPE antes da etiqueta. Anda por partes: uma expressão só ficaria lenta em arquivo estragado. */
function eSvg(dados:Uint8Array){
  if(!/^\s*</.test(Buffer.from(dados.subarray(0,64)).toString().replace(/^\ufeff/,'')))return false;
  const texto=Buffer.from(dados).toString().replace(/^\ufeff/,'');
  for(let i=0;;){
    while(/\s/.test(texto.charAt(i)))i++;
    if(/^<svg[\s>/]/i.test(texto.slice(i,i+5)))return true;
    let fim:number;
    if(texto.startsWith('<!--',i))fim=texto.indexOf('-->',i+4)+3;
    else if(texto.startsWith('<?',i))fim=texto.indexOf('?>',i+2)+2;
    else if(/^<!doctype\s+svg[\s>[]/i.test(texto.slice(i,i+40))){
      const fecha=texto.indexOf('>',i),lista=texto.indexOf('[',i);
      fim=lista>=0&&lista<fecha?texto.indexOf('>',texto.indexOf(']',lista)+1||texto.length)+1:fecha+1;
    }else return false;
    if(fim<=i)return false;
    i=fim;
  }
}
export function tipoImagem(dados:Uint8Array){
  const inicio=Buffer.from(dados.subarray(0,1024));
  const texto=inicio.toString().trimStart();
  if(inicio.subarray(0,8).toString('hex')==='89504e470d0a1a0a')return 'png';
  if(inicio.subarray(0,3).toString('hex')==='ffd8ff')return 'jpeg';
  if(/^GIF8[79]a/.test(texto))return 'gif';
  if(/^RIFF[\s\S]{4}WEBP/.test(inicio.toString('latin1')))return 'webp';
  if(eSvg(dados))return 'svg+xml';
  throw Error('O arquivo não é uma imagem compatível.');
}
export async function servirImagem(endereco:string,autorizadas:ReadonlySet<string>){
  try{
    const url=new URL(endereco);
    if(url.protocol!=='rdarter:'||url.host!=='projeto'||url.username||url.password)throw Error();
    const [,pasta,...partes]=url.pathname.split('/').map(decodeURIComponent);
    if(!pasta||!autorizadas.has(pasta)||partes.some(p=>/[/\\]/.test(p)))throw Error();
    if(partes.some(p=>!p||/[. ]$|[:\0]/.test(p))) throw Error();
    const destino=await realpath(join(pasta,...partes));
    if(!dentro(pasta,destino))throw Error();
    const arquivo=await caminhoSeguro(pasta,relative(pasta,destino));
    if(/\.(ttf|otf|woff2?)$/i.test(arquivo)){
      const dados=await readFile(arquivo);
      // Fonte de outra origem só carrega com esta permissão, e o editor tem origem própria.
      return new Response(new Uint8Array(dados),{headers:{'Content-Type':'font/'+formatoDaFonte(dados),'X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}});
    }
    if(!/\.(png|jpe?g|gif|webp|svg)$/i.test(arquivo))throw Error();
    const dados=await readFile(arquivo);
    return new Response(dados,{headers:{
      'Content-Type':'image/'+tipoImagem(dados),'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"sandbox; default-src 'none'; style-src 'unsafe-inline'",
      'Cache-Control':'no-store'
    }});
  }catch{return new Response(null,{status:404})}
}
