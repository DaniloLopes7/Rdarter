import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync, readdirSync } from 'node:fs';

const windows = process.platform === 'win32';
let idioma: string | undefined;
function idiomaInstalado() {
  if (windows) return '.UTF-8';
  try {
    const idiomas = execFileSync('/usr/bin/locale', ['-a'], {encoding:'utf8'}).split('\n').filter(i=>/utf-?8$/i.test(i));
    return idiomas.find(i=>i.startsWith('pt_BR')) ?? idiomas.find(i=>!i.startsWith('C.')) ?? idiomas[0] ?? 'C.UTF-8';
  } catch { return 'C.UTF-8'; }
}

export function iniciar(comando:string, argumentos:string[], pasta?:string) {
  idioma ??= idiomaInstalado();
  return spawn(comando, argumentos, {
    cwd:pasta, windowsHide:true, detached:!windows,
    env:{...process.env,LANGUAGE:'pt_BR', LC_ALL:idioma},
  });
}

function sinalizar(pid:number, sinal:NodeJS.Signals) {
  try { process.kill(pid,sinal); } catch { /* O processo já pode ter terminado. */ }
}

/** O processo e todos os que ele abriu, parados para que nenhum abra outro enquanto a lista é montada. */
function pararArvore(pid:number):number[] {
  sinalizar(pid,'SIGSTOP');
  const lista=[pid];
  try {
    for(const tarefa of readdirSync(`/proc/${pid}/task`)) {
      const filhos=readFileSync(`/proc/${pid}/task/${tarefa}/children`,'utf8').trim();
      if(filhos) for(const filho of filhos.split(' ')) lista.push(...pararArvore(Number(filho)));
    }
  } catch { /* Sem /proc, ainda encerramos o grupo. */ }
  return lista;
}

export function encerrarArvore(filho:ChildProcess) {
  const pid=filho.pid;
  if(!pid || filho.exitCode!==null || filho.signalCode!==null) return;
  if(windows) {
    const resultado=spawnSync('taskkill.exe',['/PID',String(pid),'/T','/F'],{windowsHide:true});
    if(resultado.status!==0) filho.kill();
  } else {
    // O processx abre um grupo por processo. O grupo também alcança o que ficou órfão, como system("... &").
    for(const alvo of pararArvore(pid)) {
      sinalizar(-alvo,'SIGKILL');
      sinalizar(alvo,'SIGKILL');
    }
  }
}

interface Opcoes {
  entrada?:string;
  pasta?:string;
  sinal?:AbortSignal;
  linha?:(texto:string, limitar:(ms:number)=>void)=>void;
  limiteMs?:number;
}

export function executar(comando:string,argumentos:string[],opcoes:Opcoes={}):Promise<string> {
  return new Promise((resolver,rejeitar)=>{
    const {sinal}=opcoes;
    sinal?.throwIfAborted();
    const filho=iniciar(comando,argumentos,opcoes.pasta);
    let saida='', erros='';
    let limite:NodeJS.Timeout;
    let encerrado=false;
    const cancelar=()=>fim(sinal?.reason);
    function fim(erro?:unknown) {
      if(encerrado) return;
      encerrado=true;
      clearTimeout(limite);
      sinal?.removeEventListener('abort',cancelar);
      if(erro!==undefined) {
        encerrarArvore(filho);
        rejeitar(erro);
      } else resolver(saida || erros);
    }
    function limitar(ms:number) {
      clearTimeout(limite);
      limite=setTimeout(()=>fim(Error('O processo passou do tempo limite.')),ms);
    }
    limitar(opcoes.limiteMs??30000);
    sinal?.addEventListener('abort',cancelar);
    filho.stdin.on('error',fim);
    filho.stdin.end(opcoes.entrada);
    filho.stderr.setEncoding('utf8').on('data',(texto:string)=>{erros=(erros+texto).slice(-65536)});
    // Quem lê linha a linha não usa a saída inteira, e system() pode escrever sem parar.
    filho.stdout.setEncoding('utf8').on('data',(texto:string)=>{saida=opcoes.linha?(saida+texto).slice(-4096):saida+texto});
    if(opcoes.linha) {
      createInterface({input:filho.stdout,crlfDelay:Infinity}).on('line',texto=>{
        if(!encerrado) try { opcoes.linha?.(texto,limitar); } catch(erro) { fim(erro); }
      });
    }
    filho.once('error',fim);
    filho.once('close',codigo=>fim(codigo===0?undefined:Error([erros,saida].map(t=>t.trim()).filter(Boolean).join('\n')||'O processo foi interrompido.')));
  });
}
