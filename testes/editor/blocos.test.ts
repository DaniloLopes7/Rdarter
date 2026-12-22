// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { doEditor, lerEndereco, limparColagem, limparTexto, paraEditor } from '../../editor/blocos/html-do-texto';
import { notaDoCodigo, pacoteQueFalta } from '../../editor/blocos/mensagens-do-r';
import { alinharColuna, colarCelulas, excluirColuna, excluirLinha, inserirColuna, lerColagem, moverColuna, moverLinha } from '../../editor/blocos/tabela';
import { ehTeclaDoApp } from '../../editor/blocos/teclas-do-app';
import { mudarDocumento, usarDocumento } from '../../editor/estado/documento';
import { porResultados, usarResultados } from '../../editor/estado/resultados';
import { Folhas } from '../../editor/pagina/Folhas';
import { FaixaSemRodar } from '../../editor/pagina/FaixaSemRodar';
import { acharBloco } from '../../nucleo/blocos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, BlocoCodigo, BlocoTabela, ResultadoDeBloco } from '../../nucleo/tipos';
import { preparar, projeto } from './base';

describe('texto do projeto', () => {
  it('perde script, evento, estilo e link perigoso antes de entrar na janela', () => {
    const limpo = limparTexto('<p onclick="x()" style="color:red">oi<script>x()</script><img src=x onerror="x()"> <a href="javascript:x()">a</a> <a href="https://b.c">b</a></p>');
    expect(limpo).not.toMatch(/script|onerror|onclick|style|<img/i);
    expect(limpo).toContain('href="https://b.c"');
  });
  it('ida e volta pelo editor guarda listas, quebras e linhas vazias', () => {
    for (const html of ['<p>um</p>', '<p>um<br>dois</p>', '<ul><li>a</li><li>b</li></ul>', '<p>H<sub>2</sub>O</p>']) expect(doEditor(paraEditor(html))).toBe(html);
  });
  it('a colagem do Google Docs não vira negrito', () => {
    expect(limparColagem('<b style="font-weight:normal" id="docs-internal-guid-1"><p>oi</p></b>')).not.toMatch(/<(b|strong)\b/);
  });
  it('endereço de link: completa o https, aceita e-mail e recusa o que é perigoso', () => {
    expect(lerEndereco('exemplo.com/a')).toBe('https://exemplo.com/a');
    expect(lerEndereco('ana@exemplo.com')).toBe('mailto:ana@exemplo.com');
    expect(lerEndereco('javascript:alert(1)')).toBeNull();
  });
  it('Esc, desfazer, Testar e Alt+setas passam para o app; digitar não', () => {
    const t = (key: string, m = {}) => ehTeclaDoApp({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...m });
    expect([t('Escape'), t('z', { ctrlKey: true }), t('Z', { ctrlKey: true, shiftKey: true }), t('y', { ctrlKey: true }), t('Enter', { ctrlKey: true }), t('ArrowUp', { altKey: true })]).not.toContain(false);
    expect([t('z'), t('Enter'), t('ArrowUp'), t('b', { ctrlKey: true })]).not.toContain(true);
  });
});

describe('tabela', () => {
  const b = { linhas: [['a', 'b'], ['1', '2']], alinhamentos: ['left', 'right'] as ('left' | 'center' | 'right')[] };
  it('o alinhamento acompanha a coluna movida, inserida e excluída', () => {
    expect(moverColuna(b, 1, 0)).toEqual({ linhas: [['b', 'a'], ['2', '1']], alinhamentos: ['right', 'left'] });
    expect(inserirColuna(b, 1)).toEqual({ linhas: [['a', '', 'b'], ['1', '', '2']], alinhamentos: ['left', 'left', 'right'] });
    expect(excluirColuna(b, 0)).toEqual({ linhas: [['b'], ['2']], alinhamentos: ['right'] });
    expect(alinharColuna<Pick<BlocoTabela, 'linhas' | 'alinhamentos'>>({ linhas: [['a', 'b']] }, 1, 'center').alinhamentos).toEqual(['left', 'center']);
  });
  it('não apaga a última linha nem a última coluna, nem move para fora', () => {
    const uma = { linhas: [['x']] };
    expect([excluirLinha(uma, 0), excluirColuna(uma, 0), moverLinha(uma, 0, 1), moverColuna(uma, 0, -1)]).toEqual([uma, uma, uma, uma]);
  });
  it('lê o que vem do Excel e de CSV, e deixa texto comum na célula', () => {
    expect(lerColagem('a\tb\r\n"linha 1\nlinha 2"\t3\r\n')).toEqual([['a', 'b'], ['linha 1\nlinha 2', '3']]);
    expect(lerColagem('mês;valor\njan;1,5')).toEqual([['mês', 'valor'], ['jan', '1,5']]);
    expect(lerColagem('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(lerColagem('1,5\n2,5')).toEqual([['1,5'], ['2,5']]);
    expect(lerColagem('uma frase, só')).toBeNull();
  });
  it('colar perto da borda cria as linhas e colunas que faltam', () => {
    expect(colarCelulas(b, 1, 1, [['x', 'y'], ['z', 'w']]).linhas).toEqual([['a', 'b', ''], ['1', 'x', 'y'], ['', 'z', 'w']]);
  });
});

describe('mensagens do R', () => {
  it('acha o pacote que falta em português e em inglês', () => {
    expect(pacoteQueFalta("não há nenhum pacote chamado ‘ggplot2’")).toBe('ggplot2');
    expect(pacoteQueFalta("there is no package called 'data.table'")).toBe('data.table');
    expect(pacoteQueFalta("objeto 'media' não encontrado")).toBeNull();
  });
  it('a nota diz a verdade quando o teste automático está desligado ou sem permissão', () => {
    const b: BlocoCodigo = { id: 'x', tipo: 'codigo', r: '1' }, s = { alterado: true, testando: false, automatico: true, antigo: false, semTeste: false, ativo: true };
    expect(notaDoCodigo(b, s)).toBe('Será testado quando você parar de digitar');
    expect(notaDoCodigo(b, { ...s, automatico: false })).toBe('Alterado. Clique em Testar');
    const parado = { ...s, alterado: false, automatico: false, ativo: false };
    expect(notaDoCodigo(b, parado)).toBe('');
    expect(notaDoCodigo(b, { ...parado, antigo: true })).toBe('Resultado antigo. Clique em Testar');
    expect(notaDoCodigo(b, { ...parado, semTeste: true })).toBe('Ainda não testado. Clique em Testar');
    expect(notaDoCodigo(b, { ...parado, antigo: true, testando: true })).toBe('Testando…');
    // O teste automático refaz o resultado em instantes: marcar só faria a folha pular.
    expect(notaDoCodigo(b, { ...parado, antigo: true, automatico: true })).toBe('');
  });
});

describe('página', () => {
  let raiz: Root, caixa: HTMLElement;
  const bloco = (id: string) => acharBloco(projeto(), id)!.bloco, noDom = (id: string) => caixa.querySelector<HTMLElement>(`#bloco-${id}`)!;
  const resultado = (r: Partial<ResultadoDeBloco>) => act(() => porResultados({ ...usarResultados.getState().porBloco, b8: { status: 'erro', saida: [], erros: [], avisos: [], graficos: [], ...r } as ResultadoDeBloco }));
  const botao = (id: string, nome: string) => [...noDom(id).querySelectorAll('button')].find(b => b.textContent === nome);
  beforeEach(async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    await preparar();
    caixa = document.body.appendChild(document.createElement('div'));
    raiz = createRoot(caixa);
    act(() => raiz.render([createElement(FaixaSemRodar, { key: 1 }), createElement(Folhas, { key: 2 })]));
  });
  afterEach(() => { act(() => raiz.unmount()); caixa.remove(); });

  it('tempo esgotado oferece o limite seguinte e, no maior, só orienta', () => {
    resultado({ status: 'tempo' });
    act(() => botao('b8', 'Aumentar para 30 segundos')!.click());
    expect(bloco('b8')).toMatchObject({ tempoLimite: 30 });
    act(() => mudarDocumento(p => trocarBloco(p, 'b8', b => ({ ...b, tempoLimite: 60 } as Bloco))));
    resultado({ status: 'tempo' });
    expect(noDom('b8').textContent).toContain('maior limite');
    expect(noDom('b8').querySelector('.rd-erro-do-r button')).toBeNull();
  });
  it('pacote que falta mostra a mensagem do R e o comando de instalação', () => {
    resultado({ erros: [{ mensagem: "não há nenhum pacote chamado ‘ggplot2’", linha: 1 }] });
    expect(noDom('b8').textContent).toContain('não há nenhum pacote chamado ‘ggplot2’ (linha 1)');
    expect(noDom('b8').textContent).toContain('install.packages("ggplot2")');
  });
  it('aviso do R aparece em âmbar, fora do vermelho dos erros', () => {
    resultado({ status: 'ok', avisos: [{ mensagem: 'NAs introduzidos por coerção', linha: 1 }] });
    expect(noDom('b8').querySelector('.rd-erro-do-r--aviso')?.textContent).toContain('NAs introduzidos');
    expect(noDom('b8').querySelector('.rd-erro-do-r--erro')).toBeNull();
  });
  it('mudar um bloco não toca no DOM dos outros', async () => {
    const mexidos = new Set<string>(), o = new MutationObserver(l => { for (const m of l) { const e = m.target instanceof Element ? m.target : m.target.parentElement; mexidos.add(e?.closest('.rd-bloco')?.id ?? 'fora'); } });
    o.observe(caixa, { subtree: true, childList: true, characterData: true, attributes: true });
    act(() => mudarDocumento(p => trocarBloco(p, 'b2', b => ({ ...b, html: '<p>novo</p>' } as Bloco))));
    await Promise.resolve();
    o.disconnect();
    expect([...mexidos]).toEqual(['bloco-b2']);
  });
  it('projeto aberto sem rodar avisa acima da primeira página', () => {
    expect(caixa.textContent).not.toContain('Confiar e rodar');
    act(() => usarDocumento.setState({ semRodar: true }));
    expect(caixa.textContent).toContain('Confiar e rodar');
  });
});
