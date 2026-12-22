import { access, constants, readFile, readdir, stat } from 'node:fs/promises';
import { delimiter, isAbsolute, join } from 'node:path';
import type { Ambiente, EventoDeInstalacao } from '../nucleo/contrato';
import { objeto } from '../nucleo/validar';
import { gravar } from './disco';
import { executar } from './processos';

const windows=process.platform==='win32';
const nomeR=windows?'Rscript.exe':'Rscript';
const nomePandoc=windows?'pandoc.exe':'pandoc';
const noCaminho=(nome:string)=>(process.env.PATH??'').split(delimiter).filter(isAbsolute).map(p=>join(p,nome));

async function procurar(candidatos:(string|undefined|null)[]) {
  for(const caminho of candidatos) {
    if(!caminho || !isAbsolute(caminho)) continue;
    try {
      await access(caminho,constants.X_OK);
      await executar(caminho,['--version'],{limiteMs:5000});
      return caminho;
    } catch { /* A instalação foi removida ou está incompleta. */ }
  }
  return null;
}

export async function localizarR(salvo?:string|null) {
  // Quem define a variável quer este executável. Cair em outro esconderia o engano.
  if(process.env.RDARTER_R) return procurar([process.env.RDARTER_R]);
  const direto=await procurar([salvo,...noCaminho(nomeR)]);
  if(direto) return direto;
  if(windows) {
    const registro=await executar('reg.exe',['query','HKLM\\SOFTWARE\\R-core\\R','/v','InstallPath']).catch(()=>'');
    const raiz=registro.match(/REG_SZ\s+(.+)/)?.[1]?.trim();
    if(raiz) {
      const encontrado=await procurar([join(raiz,'bin',nomeR)]);
      if(encontrado) return encontrado;
    }
  }
  const base=windows?join(process.env.ProgramFiles??'C:\\Program Files','R'):'/opt/R';
  const versoes=await readdir(base).catch(()=>[]);
  return procurar([...(windows?[]:['/usr/bin/Rscript','/usr/local/bin/Rscript']),
    ...versoes.sort((a,b)=>b.localeCompare(a,'pt',{numeric:true})).map(v=>join(base,v,'bin',nomeR))]);
}

export function localizarPandoc() {
  if(process.env.RDARTER_PANDOC) return procurar([process.env.RDARTER_PANDOC]);
  return procurar([process.resourcesPath&&join(process.resourcesPath,'pandoc',nomePandoc),...noCaminho(nomePandoc)]);
}

export async function programas(salvo?:string|null) {
  const [r,pandoc]=await Promise.all([localizarR(salvo),localizarPandoc()]);
  return {r,pandoc};
}

const funcoes={
  knitr:'Gera o documento com os resultados do R',
  evaluate:'Executa os blocos e identifica erros e avisos',
  callr:'Controla a sessão do R',
  jsonlite:'Permite a comunicação com o R',
};
const nomes=Object.keys(funcoes);
const vetor='c('+nomes.map(n=>JSON.stringify(n)).join(',')+')';
const diagnostico=`
for (nome in ${vetor}) {
  if (requireNamespace(nome, quietly = TRUE))
    cat(nome, as.character(packageVersion(nome)), system.file("DESCRIPTION", package = nome), "\\n")
}
if (requireNamespace("callr", quietly = TRUE) &&
    isTRUE(callr::r(function() TRUE, env = Sys.getenv(c("LANGUAGE","LC_ALL"))))) cat("sessao-ok")
`;

async function versao(caminho:string|null) {
  if(!caminho) return null;
  try {
    const texto=await executar(caminho,['--version']);
    return {caminho,versao:texto.match(/\d+\.\d+(?:\.\d+)*/)?.[0]??texto.trim()};
  } catch { return null; }
}

async function diagnosticar(salvo:string|null,versaoDoApp:string) {
  const [r,pandoc]=await Promise.all([localizarR(salvo).then(versao),localizarPandoc().then(versao)]);
  const texto=r?await executar(r.caminho,['--vanilla','-e',diagnostico]).catch(()=>''):'';
  const linhas=Object.entries(funcoes).map(([nome,funcao])=>({nome,funcao,achado:texto.match(new RegExp('^'+nome+' (\\S+) (.+?) *$','m'))}));
  const pacotes=linhas.map(({nome,funcao,achado})=>({nome,funcao,versao:achado?.[1]??null}));
  const sessaoOk=texto.includes('sessao-ok');
  const ambiente:Ambiente={r,pandoc,pacotes,sessaoOk,completo:!!r&&!!pandoc&&sessaoOk&&pacotes.every(p=>p.versao),versaoDoApp};
  return {ambiente,arquivos:[r?.caminho,pandoc?.caminho,...linhas.map(l=>l.achado?.[2])].filter(c=>c!==undefined)};
}
export const verificar=async(salvo:string|null,versaoDoApp:string)=>(await diagnosticar(salvo,versaoDoApp)).ambiente;

const marcaDe=async(arquivos:string[])=>JSON.stringify(await Promise.all(arquivos.map(async a=>{const e=await stat(a);return [a,e.size,e.mtimeMs]})));
/**
 * O diagnóstico abre o R e leva cerca de um segundo, e a primeira tela espera por ele.
 * Na abertura do app vale o último, se o R, o Pandoc e os pacotes continuam os mesmos no disco. Depois disso, sempre confere de novo.
 */
export function criarVerificador(guardado:string) {
  let primeira=true;
  async function lembrar(salvo:string|null,versaoDoApp:string):Promise<Ambiente|null> {
    try {
      const dados:unknown=JSON.parse(await readFile(guardado,'utf8'));
      if(!objeto(dados)||!Array.isArray(dados.arquivos)||!objeto(dados.ambiente)) return null;
      const ambiente=dados.ambiente as unknown as Ambiente;
      const {r,pandoc}=await programas(salvo);
      if(ambiente.completo!==true||ambiente.r?.caminho!==r||ambiente.pandoc?.caminho!==pandoc||await marcaDe(dados.arquivos)!==dados.marca) return null;
      return {...ambiente,versaoDoApp};
    } catch { return null; }
  }
  return async(salvo:string|null,versaoDoApp:string)=>{
    const lembrado=primeira?await lembrar(salvo,versaoDoApp):null;
    primeira=false;
    if(lembrado) return lembrado;
    const {ambiente,arquivos}=await diagnosticar(salvo,versaoDoApp);
    // Sem a cópia, a próxima abertura só demora mais.
    if(ambiente.completo) await marcaDe(arquivos).then(marca=>gravar(guardado,JSON.stringify({ambiente,arquivos,marca}))).catch(()=>{});
    return ambiente;
  };
}

const instalarPacotes=`
pasta <- path.expand(strsplit(Sys.getenv("R_LIBS_USER"), .Platform$path.sep, fixed = TRUE)[[1]][1])
stopifnot(nzchar(pasta), !is.na(pasta))
dir.create(pasta, recursive = TRUE, showWarnings = FALSE)
.libPaths(c(pasta, .libPaths()))
faltam <- Filter(function(p) !requireNamespace(p, quietly = TRUE), ${vetor})
if (length(faltam)) install.packages(faltam, lib = pasta, repos = "https://cloud.r-project.org")
stopifnot(all(vapply(${vetor}, requireNamespace, logical(1), quietly = TRUE)))
`;

export async function instalar(passo:'r'|'pacotes',salvo:string|null,emitir:(e:EventoDeInstalacao)=>void,sinal?:AbortSignal) {
  const programa=passo==='r'?'rig':await localizarR(salvo);
  const argumentos=passo==='r'?['add','release']:['--vanilla','-e',instalarPacotes];
  const comando=[programa??nomeR,...argumentos].join(' ');
  emitir({tipo:'andamento',passo,texto:passo==='r'?'Instalando o R…':'Instalando os pacotes…',fracao:null});
  try {
    if(!programa) throw Error('Rscript não encontrado.');
    await executar(programa,argumentos,{sinal,limiteMs:1800000,linha:texto=>emitir({tipo:'andamento',passo,texto,fracao:null})});
    emitir({tipo:'fim',passo,ok:true});
  } catch(erro) {
    const mensagem=passo==='r'
      ? 'Não foi possível instalar o R pelo rig. Confira as permissões ou instale o R manualmente e selecione Rscript em “Já tenho o R”.'
      : 'Não foi possível instalar os pacotes. Confira a conexão e a permissão de gravação na sua biblioteca do R.';
    emitir({tipo:'fim',passo,ok:false,mensagem,comando,detalhes:String(erro)});
  }
}
