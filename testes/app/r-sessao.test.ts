import { expect, it, afterEach, vi } from 'vitest';
import { resolve } from 'node:path';
import type { EventoDeResultado } from '../../nucleo/contrato';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { SessaoR } from '../../app/r-sessao';
import { executar } from '../../app/processos';
import { localizarR, localizarPandoc } from '../../app/ambiente';

const eventos: EventoDeResultado[] = [];
const sessao = new SessaoR({r:process.execPath,servidor:resolve('testes/app/supervisor.cjs'), argumentos:[], emitir:e=>eventos.push(e), folgaMs:500});
afterEach(()=>{sessao.encerrar();eventos.length=0; vi.restoreAllMocks(); vi.unstubAllEnvs()});
function testar(pedido:number,r='x',desde?:string) {
  sessao.testar({pedido,pasta:process.cwd(),desde,projeto:{titulo:'A',versao:2,formato:'rdarter/projeto',pagina:PAGINA_PADRAO,
    secoes:[{id:'s',modo:'fluxo',blocos:[{tipo:'codigo',id:'a',r,tempoLimite:0.1},{tipo:'codigo',id:'b',r:'y'}]}]}});
}
const esperar = (pedido:number)=>vi.waitFor(()=>expect(eventos.at(-1)).toMatchObject({tipo:'fim',pedido}),{timeout:3000});
function ultimo() {
  const e=eventos.at(-2);
  if(e?.tipo!=='bloco') throw Error('Sem resultado');
  return e.resultado;
}
it('ignora respostas antigas, troca a URL, reaproveita só o prefixo inalterado e expira após 10 minutos',async()=>{
  const relogio=vi.spyOn(globalThis,'setTimeout');
  testar(1);await esperar(1);
  expect(eventos).toHaveLength(3);
  const primeiro=ultimo();
  expect(primeiro.saida).toMatchObject(['inicio',expect.any(String),'pt_BR',expect.stringMatching(/utf-?8/i),'[6.85,4.247]']);
  expect(primeiro.graficos[0]).toMatch(/^rdarter:.*b-1.png\?/);
  testar(2,'x','b');await esperar(2);
  expect(eventos).toHaveLength(5);
  expect(ultimo().saida[0]).toBe('a');
  expect(ultimo().graficos).not.toEqual(primeiro.graficos);
  testar(3,'z','b');await esperar(3);
  expect(ultimo().saida[0]).toBe('inicio');
  const expirar=relogio.mock.calls.findLast(c=>c[1]===600000)![0];
  expirar();
  testar(4,'z','b');await esperar(4);
  expect(ultimo().saida[0]).toBe('inicio');
});
it('encerra supervisor travado no segundo limite e volta do início',async()=>{
  testar(1,'travar');await esperar(1);
  expect(ultimo().status).toBe('tempo');
  testar(2,'x','b');await esperar(2);expect(ultimo().saida[0]).toBe('inicio');
});
it('o prazo do bloco não conta o tempo de abrir o R',async()=>{
  vi.stubEnv('SUPERVISOR_DEMORA','1200');
  testar(1);await esperar(1);
  expect(eventos.map(e=>e.tipo)).toEqual(['bloco','bloco','fim']);
  expect(ultimo().status).toBe('ok');
});
it('bloco que encerra o R deixa os seguintes sem teste, avisa que reabre e volta do início',async()=>{
  const situacoes:string[]=[];
  const outra=new SessaoR({r:process.execPath,servidor:resolve('testes/app/supervisor.cjs'),argumentos:[],
    emitir:e=>eventos.push(e),situacao:s=>situacoes.push(s.estado)});
  const pedir=(pedido:number,r:string)=>outra.testar({pedido,pasta:process.cwd(),desde:'b',projeto:{titulo:'A',versao:2,
    formato:'rdarter/projeto',pagina:PAGINA_PADRAO,secoes:[{id:'s',modo:'fluxo',blocos:[{tipo:'codigo',id:'a',r},{tipo:'codigo',id:'b',r:'y'}]}]}});
  try {
    pedir(1,'quit');await esperar(1);
    expect(eventos).toHaveLength(2);
    expect(eventos.at(-1)).not.toHaveProperty('falha');
    await vi.waitFor(()=>expect(situacoes.slice(-2)).toEqual(['reiniciando','pronto']));
    pedir(2,'x');await esperar(2);
    expect(eventos.slice(2).map(e=>e.tipo==='bloco'&&e.id)).toEqual(['a','b',false]);
  } finally { outra.encerrar(); }
});
it('cancela explicitamente ou ao substituir pedido',async()=>{
  testar(1,'travar');sessao.cancelar();
  testar(2,'travar');testar(3);await esperar(3);
  expect(eventos.slice(0,2)).toEqual([1,2].map(pedido=>({tipo:'fim',pedido,cancelado:true})));
});
it('informa queda do supervisor e reabre a sessão',async()=>{
  testar(1,'parar');await esperar(1);
  expect(eventos.at(-1)).toHaveProperty('falha');
  testar(2);await esperar(2);expect(ultimo().status).toBe('ok');
});
it('recebe linhas e troca o limite com o processo em andamento',async()=>{
  let linha='';
  await expect(executar(process.execPath,['-e','require("node:fs").writeSync(1,"oi"+String.fromCharCode(10)); setInterval(()=>{},1000)'],{linha:(s,limitar)=>{linha=s;limitar(20)}})).rejects.toThrow(/tempo/i);
  expect(linha).toBe('oi');
});
it('detecta executáveis explícitos',async()=>{
  vi.stubEnv('RDARTER_R',process.execPath);vi.stubEnv('RDARTER_PANDOC',process.execPath);
  expect(await localizarR()).toBe(process.execPath);
  expect(await localizarPandoc()).toBe(process.execPath);
});
