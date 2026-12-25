import type { Projeto, Bloco, BlocoCodigo, BlocoItem, Elemento, ResultadoDeBloco, Pagina, Estilo, UsoDoElemento } from './tipos';
import { escapar, estiloDoIsolamento, montarSombra, preencher } from './elemento';
import { dimensoes, temRodape } from './geometria';
import { TEMAS } from './cor';
import { linhasDaPagina, todosOsBlocos } from './blocos';
import { familiaCss } from './fontes';
import { codigoDoItem, codigoParaLevar, htmlDoItem, medidaDoItem } from './item';
import { tabelaEmHtml } from './tabela-html';
import { vagaDoCodigo } from './quadro';
import { barraDoCartao, marcasDoCartao, montarCartoes } from './cartao';
import { classeDoFundo } from './pagina-css';
export { paginaCss } from './pagina-css';
const cerca = (tipo: string, corpo: string) => {
  let n = 3;
  while (corpo.includes('`'.repeat(n))) n++;
  const c = '`'.repeat(n);
  return `${c}${tipo}\n${corpo}\n${c}`;
};
const css = (o: Record<string, unknown>) =>
  Object.entries(o)
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
const num = (n: number) => +n.toFixed(3);
export function estiloCss(e: Estilo = {}) {
  const { fundo, texto: cor } = TEMAS[e.tema ?? 'branco'],
    borda = e.borda === true ? 1.5 : e.borda;
  return css({
    '--letra-codigo': e.tamanhoCodigo ? e.tamanhoCodigo + 'px' : null,
    background: e.fundo ?? (e.tema && e.tema !== 'branco' ? fundo : null),
    color: e.cor ?? (e.tema ? cor : null),
    padding: e.recuo ? `${e.recuo}px` : null,
    'font-family': e.fonte && familiaCss(e.fonte),
    'font-size': e.tamanho && `${e.tamanho}px`,
    'line-height': e.entrelinha,
    'text-align': e.alinhamento,
    'font-weight': e.negrito ? Math.max(700, e.peso ?? 0) : e.peso,
    'letter-spacing': e.espacamento ? `${e.espacamento}em` : null,
    'font-style': e.italico ? 'italic' : null,
    border: borda ? `${borda}px solid currentColor` : null,
    'text-decoration':
      [e.sublinhado && 'underline', e.riscado && 'line-through'].filter(Boolean).join(' ') || null,
  });
}
/** Título: negrito, de 20 a 27 px, sem fundo. Ganha 14 px de respiro acima (seção 4.4). */
export const temRespiro = ({ tipo, estilo: e }: Bloco) =>
  tipo === 'texto' && !!e?.negrito && (e.tamanho ?? 17) > 19 && (e.tamanho ?? 17) < 28 && !e.recuo;
const larguraEmMm = (b: Bloco, pagina: Pagina) => {
  const util = dimensoes(pagina).largura - 2 * pagina.margemLateral;
  return b.moldura?.largura ?? (b.largura === 'meia' ? util / 2 - 1.6 : util);
};
/** Largura do código dentro da caixa, em px. Um quadro cresce e encolhe inteiro, e o que vale é a medida do desenho. */
function larguraNaCaixa(b: BlocoCodigo, pagina: Pagina) {
  if (!b.caixa) return null;
  const { largura, recuo, letra } = vagaDoCodigo(b.caixa.copia.html, b.caixa.copia.css);
  return { largura: Math.max(1, (largura ?? (larguraEmMm(b, pagina) * 96) / 25.4 / (b.escala ?? 1) - 2 * (b.estilo?.recuo ?? 0)) - recuo), letra: b.estilo?.tamanhoCodigo ?? letra ?? 14 };
}
const colunasQueCabem = (n: number) => Math.min(80, Math.max(20, Math.floor(n)));
/** Colunas que cabem em uma linha do cartão ou da caixa. O teto é o padrão do R. Sem isto, uma saída larga quebraria duas vezes. */
export function colunasDaSaida(b: BlocoCodigo, pagina: Pagina): number | null {
  const caixa = larguraNaCaixa(b, pagina);
  if (caixa) return colunasQueCabem(caixa.largura / (caixa.letra * 0.6));
  if (!ehCartao(b)) return null;
  const mm = larguraEmMm(b, pagina);
  const largura = (mm * 96) / 25.4 / (b.escala ?? 1) - 2 * (b.estilo?.recuo ?? 0) - 37;
  return colunasQueCabem(largura / ((b.estilo?.tamanhoCodigo ?? 14) * 0.6) - 3);
}
export function medidaDoGrafico(b: BlocoCodigo, pagina: Pagina): [number, number] {
  const caixa = larguraNaCaixa(b, pagina);
  if (caixa) return [num(caixa.largura / 96), num((caixa.largura / 96) * 0.62)];
  const m = b.moldura,
    k = b.escala ?? 1,
    p = (2 * (b.estilo?.recuo ?? 0)) / 96,
    letra = b.estilo?.tamanhoCodigo ?? 14;
  const mm = larguraEmMm(b, pagina);
  const codigo = ((b.mostrarCodigo === false ? 0 : b.r.split('\n').length * (letra + 8) + 28) + (b.aparencia ? 56 : 0)) / 96,
    w = Math.max(0.01, mm / 25.4 / k - p);
  return [num(w), num(m && !m.alturaAutomatica ? Math.max(0.6, m.altura / 25.4 / k - p - codigo) : w * 0.62)];
}
type Biblioteca = Record<string, Elemento>;
type Endereco = (relativo: string) => string;
// O knitr procura código inline inclusive nas cercas de HTML cru.
const protegerCss = (valor: string) => valor.replace(/\\[^`]|\\?`/g, (t) => (t.endsWith('`') ? '\\000060' : t));
// O YAML leria estes nomes como sim, não ou vazio, e o erro do knitr chegaria sem o id do bloco.
const PALAVRA_DO_YAML = /^(?:y|n|yes|no|on|off|true|false|null)$/;
function conteudo(b: Exclude<Bloco, BlocoCodigo | BlocoItem>, elementos: Biblioteca, endereco: Endereco, qmd: boolean) {
  switch (b.tipo) {
    case 'texto': {
      const tamanho = b.estilo?.tamanho ?? 17;
      if (!b.estilo?.negrito || tamanho < 20 || !/^<p>(?:(?!<\/p>)[\s\S])*<\/p>$/.test(b.html)) return b.html;
      const nivel = tamanho >= 28 ? 'h1' : 'h2';
      return '<' + nivel + '>' + b.html.slice(3, -4) + '</' + nivel + '>';
    }
    case 'forma':
      return '';
    case 'imagem': {
      if (!b.arquivo) return '';
      const canto = b.cantos === undefined ? '' : '; border-radius: ' + b.cantos + 'px';
      const inicio =
        '<img src="' + escapar(endereco(b.arquivo)) + '" alt="' + escapar(b.descricao ?? '') + '"';
      if (b.moldura)
        return inicio + ' style="object-fit: ' + (b.enquadramento === 'inteira' ? 'contain' : 'cover') + canto + '">';
      return (
        '<figure>' +
        inicio +
        ' style="width: ' +
        (b.larguraPorcento ?? 100) +
        '%' +
        canto +
        '">' +
        (b.legenda ? '<figcaption>' + escapar(b.legenda) + '</figcaption>' : '') +
        '</figure>'
      );
    }
    case 'tabela':
      return tabelaEmHtml(b.linhas, b.alinhamentos);
    case 'elemento':
      return cascaDoElemento(b, b, elementos, qmd).join('');
  }
}
/** Abertura e fim do elemento. Entre as duas entra o que a pessoa vê na vaga do código, quando há uma. */
function cascaDoElemento(b: Bloco, uso: UsoDoElemento, elementos: Biblioteca, qmd: boolean): [string, string] {
  const e = elementos[uso.modelo],
    modelo = uso.copia ?? (e?.tipo === 'html' ? e : null);
  if (!modelo) throw Error('Não encontrei o elemento ' + uso.modelo + ' do bloco ' + b.id + '.');
  const cheio = b.moldura && !b.moldura.alturaAutomatica;
  const html = preencher(modelo.html, uso.campos, modelo.exemplo, { ...modelo.fontes, ...uso.fontes }, b.tipo === 'codigo');
  return [
    '<div style="' + estiloDoIsolamento(!!cheio) + '"' + (cheio ? ' data-cheio' : '') +
      '><div data-modelo="' + escapar(uso.modelo) + '"' + (cheio ? ' data-cheio' : '') + '><template shadowrootmode="open">' +
      montarSombra(html, qmd ? protegerCss(modelo.css) : modelo.css) + '</template>',
    '</div></div>',
  ];
}
function trechoR(b: BlocoCodigo, pagina: Pagina) {
  const [largura, altura] = medidaDoGrafico(b, pagina);
  const opcoes = [
    'label: ' + (PALAVRA_DO_YAML.test(b.id) ? '"' + b.id + '"' : b.id),
    'echo: ' + (b.mostrarCodigo !== false),
    'eval: ' + (b.executar !== false),
  ];
  // 'hold' junta o código e depois a saída, como no editor. Avisos e mensagens também são resultado.
  if (b.mostrarResultado === false) opcoes.push('results: hide', 'fig.show: hide', 'warning: false', 'message: false');
  else opcoes.push('results: hold', 'fig.show: hold');
  const colunas = colunasDaSaida(b, pagina);
  if (colunas) opcoes.push((b.caixa ? 'colunas: ' : 'cartao: ') + colunas);
  opcoes.push('fig.width: ' + largura, 'fig.height: ' + altura);
  // O knitr leria um "#|" da pessoa como opção e descarta a primeira linha se ela for vazia.
  const separador = /^#\||^[ \t]*(?:\n|$)/.test(b.r) ? [''] : [];
  return cerca('{r}', [...opcoes.map((o) => '#| ' + o), ...separador, b.r].join('\n'));
}
/** `ajudantes`: o código sai pronto para rodar sem o app. */
function trechoDoItem(b: BlocoItem, pagina: Pagina, ajudantes: boolean) {
  const [largura, altura] = medidaDoItem(b, pagina);
  const opcoes = ['label: ' + (PALAVRA_DO_YAML.test(b.id) ? '"' + b.id + '"' : b.id), 'echo: false', ...(ajudantes ? ['dev.args: !expr list(bg = "transparent")'] : ['item: ' + JSON.stringify(b.rotulo)]), 'fig.width: ' + largura, 'fig.height: ' + altura];
  return cerca('{r}', [...opcoes.map((o) => '#| ' + o), '', ajudantes ? codigoParaLevar(b, pagina) : codigoDoItem(b, pagina)].join('\n'));
}
/** A caixa da pessoa vale mais que o cartão pronto. */
const ehCartao = (b: BlocoCodigo) => !!b.aparencia && !b.caixa;
function problemasEmHtml(b: BlocoItem, r?: ResultadoDeBloco) {
  return (r?.status !== 'ok' ? r?.erros ?? [] : []).map((a) => '<pre class="aviso">' + escapar(b.rotulo + ': ' + a.mensagem) + '</pre>').join('');
}
function previa(b: BlocoCodigo, r?: ResultadoDeBloco) {
  const problemas = (r?: ResultadoDeBloco) => (!r || b.executar === false || b.mostrarResultado === false ? '' :
    [...r.avisos, ...r.erros].map((a) => pre('aviso', a.mensagem)).concat(r.graficos.map(grafico)).join('\n'));
  // O HTML descarta a primeira quebra de linha de um <pre>.
  const pre = (classe: string, t: string) =>
    '<pre class="' + classe + '">' + (t.startsWith('\n') ? '\n' : '') + escapar(t) + '</pre>';
  const grafico = (src: string) => '<div class="grafico"><img src="' + escapar(src) + '" alt="Gráfico gerado pelo código R"></div>';
  if (ehCartao(b)) return barraDoCartao(b) + montarCartoes(marcasDoCartao(b, r)) + problemas(r);
  const fonte = b.mostrarCodigo === false || !b.r.trim() ? '' : pre('fonte', b.r);
  if (!r || b.executar === false || b.mostrarResultado === false) return fonte;
  return [
    fonte,
    r.saida.length ? pre('resultado', r.saida.join('\n')) : '',
    problemas(r),
  ].join('\n');
}
function documento(
  p: Projeto,
  elementos: Biblioteca,
  endereco: Endereco,
  resultados?: Record<string, ResultadoDeBloco>,
  ajudantes = false,
) {
  function envolver(n: number, classes: string, corpo: string, estilo = '', id = '') {
    if (resultados)
      return (
        '<div' +
        (id ? ' id="' + id + '"' : '') +
        ' class="' +
        classes +
        '"' +
        (estilo ? ' style="' + escapar(estilo) + '"' : '') +
        '>' +
        corpo +
        '</div>'
      );
    const marca = ':'.repeat(n),
      quebra = n === 5 ? '\n\n' : '\n';
    const atributos =
      (id ? '#' + id + ' ' : '') +
      '.' +
      classes.replaceAll(' ', ' .') +
      (estilo ? ' style="' + protegerCss(estilo).replaceAll('"', "'") + '"' : '');
    return marca + ' {' + atributos + '}' + quebra + corpo + quebra + marca;
  }
  function renderizar(b: Bloco) {
    const m = b.moldura,
      partes = [estiloCss(b.estilo)];
    let corpo: string;
    if (b.tipo === 'codigo') {
      corpo = resultados
        ? previa(b, Object.hasOwn(resultados, b.id) ? resultados[b.id] : undefined)
        : (ehCartao(b) ? cerca('{=html}', barraDoCartao(b)) + '\n\n' : '') + trechoR(b, p.pagina);
      if (b.caixa) {
        const [abre, fecha] = cascaDoElemento(b, b.caixa, elementos, !resultados), antes = abre + '<div slot="codigo">', depois = '</div>' + fecha;
        // No .qmd, o trecho de R fica solto entre dois pedaços de HTML: é o knitr que põe o resultado ali.
        const cru = (t: string) => cerca('{=html}', t.replaceAll('`', '&#96;'));
        corpo = resultados ? antes + corpo + depois : [cru(antes), corpo, cru(depois)].join('\n\n');
      }
    }
    else if (b.tipo === 'item') {
      const r = resultados && Object.hasOwn(resultados, b.id) ? resultados[b.id] : undefined;
      corpo = resultados ? htmlDoItem(b.rotulo, r?.partes ?? [], r?.graficos ?? []) + problemasEmHtml(b, r) : trechoDoItem(b, p.pagina, ajudantes);
    } else {
      corpo = conteudo(b, elementos, endereco, !resultados);
      if (!resultados && corpo) corpo = cerca('{=html}', corpo.replaceAll('`', '&#96;'));
    }
    const canto =
      b.tipo === 'imagem' && m && b.cantos !== undefined
        ? b.cantos + 'px'
        : b.tipo !== 'forma'
        ? null
        : b.forma === 'oval'
          ? '50%'
          : b.forma === 'linha'
            ? '0'
            : (b.cantos ?? 10) + 'px';
    if (temRespiro(b)) partes.push('padding-top: 14px');
    if (canto) partes.unshift('border-radius: ' + canto);
    if (b.escala && b.escala < 1) partes.unshift('zoom: ' + b.escala);
    const bloco = envolver(3, 'bloco ' + b.tipo + (b.tipo !== 'codigo' ? '' : b.caixa ? ' com-caixa' : b.aparencia ? ' cartao' : ''), corpo, partes.filter(Boolean).join('; '), b.id);
    if (!m) return bloco;
    const fora = css({
      left: m.x + 'mm',
      top: m.y + 'mm',
      width: m.largura + 'mm',
      height: m.alturaAutomatica ? null : m.altura + 'mm',
      'z-index': b.camada ?? 0,
      opacity: b.tipo === 'forma' && b.opacidade != null && b.opacidade < 100 ? b.opacidade / 100 : null,
      'border-radius': canto,
    });
    return envolver(4, m.alturaAutomatica ? 'moldura' : 'moldura fixa', bloco, fora);
  }
  return p.secoes
    .map((s) => {
      const linhas = s.modo === 'fluxo' ? linhasDaPagina(s.blocos) : s.blocos.map((b) => [b]);
      const partes = linhas.map((linha) => {
        const parte = linha.map(renderizar).join('\n\n');
        return s.modo === 'fluxo' && linha[0]!.largura === 'meia' ? envolver(4, 'linha', parte) : parte;
      });
      return envolver(
        5,
        'pagina ' + s.modo + (s.modo === 'livre' && !temRodape(p.pagina, s) ? ' inteira' : '') + classeDoFundo(p, s),
        partes.join('\n\n'),
      );
    })
    .join('\n\n');
}
/** `ajudantes`: conteúdo de r/ajudantes.R, para o arquivo que vai rodar fora do app. */
export function projetoParaQmd(p: Projeto, elementos: Biblioteca, ajudantes?: string) {
  const comItem = ajudantes !== undefined && todosOsBlocos(p).some((b) => b.tipo === 'item');
  return (
    '---\ntitle: ' + JSON.stringify(p.titulo).replaceAll('`', '\\u0060') + '\n---\n\n' +
    (comItem ? cerca('{r}', '#| label: ajudantes-do-rdarter\n#| include: false\n\n' + ajudantes.trimEnd()) + '\n\n' : '') +
    documento(p, elementos, (t) => t, undefined, ajudantes !== undefined) + '\n'
  );
}
/**
 * Prévia, sem rodar o R. **Não limpa o HTML**: o de texto e o de elemento saem como estão no projeto.
 * Quem chama passa antes pelo `criarLimpador`, porque a limpeza precisa de um DOM, que o núcleo não tem.
 * `projetoParaQmd` tem a mesma condição.
 */
export function projetoParaHtml(
  p: Projeto,
  elementos: Biblioteca,
  resultados: Record<string, ResultadoDeBloco>,
  enderecoDaImagem: Endereco,
) {
  return documento(p, elementos, enderecoDaImagem, resultados);
}
