import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, protocol, session, shell, type OpenDialogOptions } from 'electron';
import { join } from 'node:path';
import { criarVerificador, programas } from './ambiente';
import { canais, eventos, type Canal, type Servicos } from './canais';
import { conexao, pastaDeDados } from './conexao';
import { criarControle } from './controle';
import { foraDoPacote } from './disco';
import { criarFechamento } from './fechamento';
import { arquivoDaFonte, criarPdf } from './gerar-pdf';
import { desenhar, imprimir, limpar, separar, servirImpressao } from './impressao';
import { criarMenu } from './menu';
import { criarDisco, pastaCurta, type Escolha } from './projetos';
import { ENDERECO_DO_EDITOR, servirEditor } from './protocolo';
import { fecharSessao, prenderNavegacao } from './seguranca';
import { origemPermitida, validar } from './validacao';

const MINIMO = { largura: 1024, altura: 640 };
const IMAGENS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];
const ESCOLHAS: Record<Escolha | 'r', OpenDialogOptions> = {
  projeto: { title: 'Abrir arquivo', properties: ['openFile'], filters: [{ name: 'Projeto ou documento com R', extensions: ['json', 'R', 'r', 'Rmd', 'rmd', 'qmd'] }] },
  elementos: { title: 'Importar elementos', properties: ['openFile', 'multiSelections'], filters: [{ name: 'HTML, CSS, JSON, R e imagens', extensions: ['html', 'htm', 'css', 'json', 'R', 'r', ...IMAGENS] }] },
  imagem: { title: 'Escolher imagem', properties: ['openFile'], filters: [{ name: 'Imagens', extensions: IMAGENS }] },
  pasta: { title: 'Escolher pasta', properties: ['openDirectory', 'createDirectory'] },
  fonte: { title: 'Importar fonte', properties: ['openFile'], filters: [{ name: 'Fontes', extensions: ['ttf', 'otf', 'woff', 'woff2'] }] },
  salvar: { title: 'Onde salvar', buttonLabel: 'Salvar aqui', properties: ['openDirectory', 'createDirectory'] },
  r: { title: 'Mostre onde está o Rscript', properties: ['openFile'], ...(process.platform === 'win32' && { filters: [{ name: 'Rscript', extensions: ['exe'] }] }) },
};

export async function abrirApp() {
  const raiz = join(__dirname, '..');
  // Só no desenvolvimento: o app instalado ignora a variável.
  const desenvolvimento = app.isPackaged ? undefined : process.env.RDARTER_DEV;
  const endereco = desenvolvimento || ENDERECO_DO_EDITOR;
  let janela: BrowserWindow | null = null;

  const enviar = (canal: string, valor?: unknown) => { if (janela && !janela.isDestroyed()) janela.webContents.send(canal, valor); };
  async function escolher(qual: Escolha | 'r', em?: string) {
    if (!janela) return [];
    const r = await dialog.showOpenDialog(janela, { ...ESCOLHAS[qual], ...(em && { defaultPath: em }) });
    return r.canceled ? [] : r.filePaths;
  }

  const curta = (pasta: string) => pastaCurta(pasta, app.getPath('home'));
  const disco = await criarDisco({
    pastaCurta: curta, arquivoDaFonte: (f, peso, italico) => arquivoDaFonte(raiz, f, peso, italico),
    dados: app.getPath('userData'), documentos: app.getPath('documents'), imagensDoApp: join(raiz, 'modelos'), estilo: join(raiz, 'estilos/documento.css'), ajudantes: foraDoPacote(join(raiz, 'r/ajudantes.R')),
    escolherSaida: async nome => { if (!janela) return null; const r = await dialog.showSaveDialog(janela, { title: 'Exportar item', defaultPath: join(app.getPath('documents'), nome), filters: [{ name: 'Função em R', extensions: ['R'] }] }); return r.canceled ? null : r.filePath; },
    lixeira: caminho => shell.trashItem(caminho), escolher, limpar, separar,
    abrirPasta: async caminho => { const erro = await shell.openPath(caminho); if (erro) throw Error(erro); },
  });
  // A moldura da janela e as caixas do sistema seguem o tema do app, que já nasce na cor certa.
  const FUNDO = { claro: '#f4f5f7', escuro: '#131417' };
  const aplicarTema = () => { const { tema = 'sistema' } = disco.obter(); nativeTheme.themeSource = tema === 'claro' ? 'light' : tema === 'escuro' ? 'dark' : 'system'; };
  const fundo = () => FUNDO[nativeTheme.shouldUseDarkColors ? 'escuro' : 'claro'];
  aplicarTema();
  const controle = criarControle({
    verificar: criarVerificador(join(app.getPath('userData'), 'ambiente.json')), servidor: foraDoPacote(join(raiz, 'r/servidor.R')), versao: app.getVersion(),
    salvo: async () => disco.obter().r.caminho, definirR: disco.definirR, escolher: async () => (await escolher('r'))[0] ?? null,
    autorizar: pasta => disco.exigir(pasta, true), ler: disco.lerResultados, guardar: disco.guardarResultados,
    tempo: async () => disco.obter().execucao.tempoLimitePadrao, lugarDeExperimentar: disco.lugarDeExperimentar,
    emitir: e => enviar(eventos.resultado, e), situacao: s => enviar(eventos.situacao, s), instalar: e => enviar(eventos.instalacao, e),
  });
  const { cancelarTudo, executar: _executar, ...pdf } = criarPdf({
    raiz, limpar, imprimir, desenhar, resolverDestino: disco.resolverDestino, sugerirDestino: disco.sugerirDestino, escolherPasta: disco.escolherPasta, exportarQmd: disco.exportarQmd, autorizar: disco.exigir, emitir: e => enviar(eventos.pdf, e),
    programas: () => programas(disco.obter().r.caminho), elementos: disco.listarElementos,
    tempoLimite: async () => disco.obter().execucao.tempoLimitePadrao, destinoPdf: disco.destinoPdf, registrarPdf: disco.registrarPdf,
    abrir: arquivo => shell.openPath(arquivo), mostrar: arquivo => shell.showItemInFolder(arquivo),
    conhecido: disco.exportado, pastaCurta: curta,
  });
  const { RDARTER_DADOS: _, ...semDados } = process.env;
  const ligacao = conexao({ plataforma: process.platform, instalado: app.isPackaged, executavel: process.execPath, appimage: process.env.APPIMAGE, raiz, dados: app.getPath('userData'), padrao: pastaDeDados(semDados) });
  const servicos: Servicos = {
    elemento: disco.elemento, modelo: disco.modelo, configuracoes: { ...disco.configuracoes, salvar: async c => { const r = await disco.configuracoes.salvar(c); if (r.ok) aplicarTema(); return r; }, conexao: async () => ligacao }, r: controle.r, ambiente: controle.ambiente, pdf,
    projeto: { ...disco.projeto, excluir: async pasta => { await controle.largar(pasta); return disco.projeto.excluir(pasta); } },
  };

  fecharSessao(session.defaultSession, desenvolvimento);
  protocol.handle('rdarter', pedido => {
    const { host } = new URL(pedido.url);
    if (host === 'editor') return servirEditor(pedido.url, join(raiz, 'editor'));
    return host === 'impressao' ? servirImpressao(pedido.url) : disco.servir(pedido.url);
  });

  const nova = janela = new BrowserWindow({
    width: 1440, height: 930, useContentSize: true, show: false, title: 'RDarter', backgroundColor: fundo(),
    webPreferences: { preload: join(__dirname, 'ponte.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false, spellcheck: false },
  });
  const pintarFundo = () => { if (!nova.isDestroyed()) nova.setBackgroundColor(fundo()); };
  nativeTheme.on('updated', pintarFundo);
  Menu.setApplicationMenu(criarMenu(() => janela));
  // O app tem a própria barra. O menu do sistema fica só pelos atalhos; trocar o menu mostra a barra de novo, então esta linha vem depois.
  nova.setMenuBarVisibility(false);
  // A medida mínima vale para o conteúdo: a moldura fica por fora.
  const [l = 0, a = 0] = nova.getSize(), [lc = l, ac = a] = nova.getContentSize();
  nova.setMinimumSize(MINIMO.largura + l - lc, MINIMO.altura + a - ac);
  prenderNavegacao(nova.webContents, url => void shell.openExternal(url), desenvolvimento);

  const fechamento = criarFechamento({
    pedir: () => enviar(eventos.fechar),
    responde: () => Promise.race([
      nova.webContents.executeJavaScriptInIsolatedWorld(1003, [{ code: 'true' }]).then(() => true, () => false),
      new Promise<boolean>(f => setTimeout(f, 3000, false)),
    ]),
    async perguntar() {
      const { response } = await dialog.showMessageBox(nova, {
        type: 'warning', title: 'RDarter', message: 'O RDarter parou de responder', noLink: true, defaultId: 0, cancelId: 0,
        detail: 'As últimas alterações podem não ter sido gravadas.', buttons: ['Esperar', 'Fechar mesmo assim'],
      });
      return response === 1;
    },
    destruir: () => { if (!nova.isDestroyed()) nova.destroy(); },
  });
  nova.on('close', e => { if (!fechamento.aoFechar()) e.preventDefault(); });
  // Sem este ouvinte o Electron encerraria o app antes de as gravações e a limpeza de uma cópia terminarem.
  app.on('window-all-closed', () => {});
  nova.on('closed', () => {
    janela = null;
    nativeTheme.off('updated', pintarFundo);
    cancelarTudo();
    void Promise.allSettled([controle.encerrar(), disco.terminar()]).then(() => app.exit(0));
  });
  nova.webContents.on('render-process-gone', () => {
    fechamento.desligar();
    void dialog.showMessageBox(nova, {
      type: 'error', title: 'RDarter', message: 'A janela parou de funcionar', noLink: true, defaultId: 0, cancelId: 1,
      detail: 'O que já estava gravado continua no computador.', buttons: ['Abrir de novo', 'Fechar'],
    }).then(({ response }) => { if (nova.isDestroyed()) return; if (response === 0) nova.webContents.reload(); else nova.destroy(); });
  });
  app.on('second-instance', () => { if (nova.isDestroyed()) return; if (nova.isMinimized()) nova.restore(); nova.show(); nova.focus(); });

  const semResposta = new Set<Canal>(['r:situacao', 'ambiente:verificar', 'configuracoes:ler', 'configuracoes:conexao']);
  for (const canal of canais) {
    ipcMain.handle(canal, async (e, ...args: unknown[]) => {
      if (nova.isDestroyed() || !origemPermitida(e.senderFrame, nova.webContents.mainFrame, nova.webContents.getURL())
        || !nova.webContents.getURL().startsWith(endereco)) throw Error('Pedido recusado.');
      if (!validar(canal, args)) {
        if (semResposta.has(canal)) throw Error('Pedido inválido.');
        return { ok: false, mensagem: 'O app não reconheceu este pedido.', detalhes: canal };
      }
      // O primeiro pedido chega depois de a página passar a ouvir o fechamento.
      fechamento.ligar();
      if (canal === 'janela:pronto') return fechamento.pronto();
      const [grupo, nome] = canal.split(':') as [keyof Servicos, string];
      return (servicos[grupo] as Record<string, (...a: unknown[]) => unknown>)[nome]!(...args);
    });
  }

  nova.once('ready-to-show', () => nova.show());
  await nova.loadURL(endereco);
}
