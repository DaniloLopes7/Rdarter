import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { argumentos } from './argumentos';
import { lerDocumento } from './documento';
import { localizarR } from '../app/ambiente';
import { SessaoR } from '../app/r-sessao';

/** O PDF sai do Chromium do Electron, em um processo sem janela visível. */
async function gerarPdf(arquivo:string,saida?:string){
  const electron:string=createRequire(import.meta.url)('electron');
  const perfil=await mkdtemp(join(tmpdir(),'rdarter-linha-'));
  const semTela=process.platform==='linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY;
  try {
    return await new Promise<number>(terminar=>{
      const filho=spawn(electron,[...(semTela?['--ozone-platform=headless']:[]),
        resolve(import.meta.dirname,'../app/main.cjs'),'--rdarter-pdf',arquivo,...(saida?[saida]:[])],
        {stdio:['ignore','inherit','pipe','ipc'],env:{...process.env,RDARTER_DADOS:perfil}});
      let ligado=false, erros='';
      filho.once('message',()=>{ligado=true});
      // O Chromium escreve avisos próprios. Só interessam se ele não chegar a ligar.
      filho.stderr!.setEncoding('utf8').on('data',(t:string)=>{erros+=t});
      for(const sinal of ['SIGINT','SIGTERM'] as const) process.on(sinal,()=>filho.kill(sinal));
      filho.once('error',erro=>{console.error('O Electron não iniciou: '+erro.message);terminar(1)});
      filho.once('close',codigo=>{
        if(ligado) process.stderr.write(erros.split('\n').filter(l=>!/^ERR: |^\[\d+:[\d/.:]+(ERROR|WARNING|INFO):/.test(l)).join('\n'));
        else console.error('O Electron não conseguiu iniciar, e o PDF não foi gerado. '
          +(/sandbox/i.test(erros)?'O sistema bloqueou o isolamento do Chromium (sandbox): confira a permissão do arquivo chrome-sandbox.':'Detalhes:')+'\n'+erros.trim());
        terminar(codigo??1);
      });
    });
  } finally { await rm(perfil,{recursive:true,force:true,maxRetries:5,retryDelay:100}); }
}
async function executar(){
  // O servidor lê e escreve pela entrada e pela saída deste processo, e fica aberto até o agente fechar.
  if(process.argv[2]==='mcp' && process.argv.length===3) { createRequire(import.meta.url)('../agentes/servidor.cjs'); return; }
  const {comando,arquivo,saida}=argumentos(process.argv.slice(2));
  if(comando==='pdf') {
    process.exitCode=await gerarPdf(arquivo,saida);
    return;
  }
  const documento=await lerDocumento(arquivo);
  const r=await localizarR();
  if(!r) throw Error('Não encontrei Rscript. Informe o caminho em RDARTER_R.');
  const sessao=new SessaoR({
    r,servidor:resolve(import.meta.dirname,'../r/servidor.R'),
    emitir(e){
      if(e.tipo==='bloco') {
        console.log(JSON.stringify({id:e.id,resultado:e.resultado}));
        if(e.resultado.status!=='ok') process.exitCode=1;
      } else {
        if(e.falha){console.error(e.falha);process.exitCode=1;}
        sessao.encerrar();
      }
    },
  });
  process.once('SIGINT',()=>{sessao.encerrar();process.exitCode=130;});
  process.once('SIGTERM',()=>{sessao.encerrar();process.exitCode=143;});
  sessao.testar({...documento,pedido:1});
}
executar().catch(erro=>{console.error(erro instanceof Error?erro.message:String(erro));process.exitCode=1;});
