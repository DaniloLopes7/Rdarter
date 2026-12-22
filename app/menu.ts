import { app, dialog, Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron';

/** Os atalhos aparecem, mas quem os trata é a página: copiar e colar também valem para blocos inteiros. */
const daPagina = (label: string, role: MenuItemConstructorOptions['role'], accelerator: string): MenuItemConstructorOptions =>
  ({ label, role, accelerator, registerAccelerator: false });

export function criarMenu(janela: () => BrowserWindow | null) {
  const sobre = () => {
    const opcoes = { type: 'info' as const, title: 'Sobre o RDarter', message: 'RDarter ' + app.getVersion(), detail: 'Monte documentos com R de forma visual e gere PDF.', buttons: ['Fechar'] };
    const atual = janela();
    void (atual ? dialog.showMessageBox(atual, opcoes) : dialog.showMessageBox(opcoes));
  };
  return Menu.buildFromTemplate([
    { label: 'Arquivo', submenu: [{ label: 'Sair', accelerator: 'Ctrl+Q', click: () => janela()?.close() }] },
    { label: 'Editar', submenu: [
      daPagina('Recortar', 'cut', 'Ctrl+X'), daPagina('Copiar', 'copy', 'Ctrl+C'), daPagina('Colar', 'paste', 'Ctrl+V'),
      { type: 'separator' }, daPagina('Selecionar tudo', 'selectAll', 'Ctrl+A'),
    ] },
    { label: 'Exibir', submenu: [
      { label: 'Tela cheia', role: 'togglefullscreen', accelerator: 'F11' },
      ...(app.isPackaged ? [] : [{ label: 'Ferramentas de desenvolvimento', role: 'toggleDevTools' } as const]),
    ] },
    { label: 'Ajuda', submenu: [{ label: 'Sobre o RDarter', click: sobre }] },
  ]);
}
