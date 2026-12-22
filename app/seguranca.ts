import type { Session, WebContents } from 'electron';

const DO_APP = /^(rdarter|data|blob|devtools|chrome-extension):/;
/** Nada sai para a internet, venha de um documento, de um elemento ou da própria janela. `desenvolvimento` é o endereço do Vite. */
export function fecharSessao(sessao: Session, desenvolvimento?: string) {
  const origem = desenvolvimento && new URL(desenvolvimento).host;
  sessao.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (pedido, responder) => {
    const livre = DO_APP.test(pedido.url) || (!!origem && new URL(pedido.url).host === origem);
    responder({ cancel: !livre });
  });
  // "Copiar o comando" escreve na área de transferência. É a única permissão que a interface usa.
  const permitida = (nome: string) => nome === 'clipboard-sanitized-write';
  sessao.setPermissionRequestHandler((_, nome, responder) => responder(permitida(nome)));
  sessao.setPermissionCheckHandler((_, nome) => permitida(nome));
  sessao.setDevicePermissionHandler(() => false);
  sessao.on('will-download', e => e.preventDefault());
}

/** A janela nunca sai da própria página. Link de documento abre no navegador do sistema. */
export function prenderNavegacao(conteudo: WebContents, abrirNoSistema: (endereco: string) => void, desenvolvimento?: string) {
  const fora = (endereco: string) => { if (/^(https?|mailto):/i.test(endereco)) abrirNoSistema(endereco); };
  conteudo.setWindowOpenHandler(({ url }) => { fora(url); return { action: 'deny' }; });
  conteudo.on('will-frame-navigate', e => {
    // Só o Vite recarrega a página por dentro. No app pronto, um link para o próprio endereço jogaria fora o trabalho aberto.
    if (desenvolvimento && e.isMainFrame && e.url === conteudo.getURL()) return;
    e.preventDefault();
    if (e.isMainFrame) fora(e.url);
  });
  conteudo.on('will-redirect', e => e.preventDefault());
  conteudo.on('will-attach-webview', e => e.preventDefault());
}
