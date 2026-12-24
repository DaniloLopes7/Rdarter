import { contextBridge, ipcRenderer } from 'electron';
import type { PonteRDarter } from '../nucleo/contrato';
import { eventos, type Canal } from './canais';

function chamar<T>(canal: Canal): (...args:unknown[])=>Promise<T> {
  return (...args) => ipcRenderer.invoke(canal,...args);
}
function ouvir<T>(canal:string, receber:(valor:T)=>void) {
  const notificar = (_:unknown, valor:T) => receber(valor);
  ipcRenderer.on(canal,notificar);
  return () => { ipcRenderer.removeListener(canal,notificar); };
}
const ponte:PonteRDarter = {
  projeto:{
    listar:chamar('projeto:listar'), abrir:chamar('projeto:abrir'), marca:chamar('projeto:marca'), criar:chamar('projeto:criar'),
    escolherArquivo:chamar('projeto:escolherArquivo'), abrirArquivo:chamar('projeto:abrirArquivo'),
    salvar:chamar('projeto:salvar'), duplicar:chamar('projeto:duplicar'), excluir:chamar('projeto:excluir'),
    importarImagem:chamar('projeto:importarImagem'), importarFonte:chamar('projeto:importarFonte'),
  },
  modelo:{
    listar:chamar('modelo:listar'), salvar:chamar('modelo:salvar'), usar:chamar('modelo:usar'), excluir:chamar('modelo:excluir'),
  },
  elemento:{
    listar:chamar('elemento:listar'), salvar:chamar('elemento:salvar'), excluir:chamar('elemento:excluir'),
    importar:chamar('elemento:importar'), abrirPasta:chamar('elemento:abrirPasta'), exportar:chamar('elemento:exportar'),
  },
  r:{
    situacao:chamar('r:situacao'), testar:chamar('r:testar'), cancelar:chamar('r:cancelar'), experimentar:chamar('r:experimentar'),
    aoMudarSituacao:f=>ouvir(eventos.situacao,f), aoReceberResultado:f=>ouvir(eventos.resultado,f),
  },
  pdf:{
    gerar:chamar('pdf:gerar'), destino:chamar('pdf:destino'), escolherPasta:chamar('pdf:escolherPasta'), previa:chamar('pdf:previa'), cancelar:chamar('pdf:cancelar'),
    abrir:chamar('pdf:abrir'), mostrarNaPasta:chamar('pdf:mostrarNaPasta'),
    aoAvancar:f=>ouvir(eventos.pdf,f),
  },
  ambiente:{
    verificar:chamar('ambiente:verificar'), instalar:chamar('ambiente:instalar'),
    escolherR:chamar('ambiente:escolherR'), aoInstalar:f=>ouvir(eventos.instalacao,f),
  },
  configuracoes:{
    ler:chamar('configuracoes:ler'), salvar:chamar('configuracoes:salvar'),
    escolherPasta:chamar('configuracoes:escolherPasta'), conexao:chamar('configuracoes:conexao'),
  },
  aoFechar:f=>ouvir(eventos.fechar,()=>f(()=>{ void ipcRenderer.invoke('janela:pronto'); })),
};
contextBridge.exposeInMainWorld('rdarter',ponte);
