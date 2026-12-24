import { escapar } from './elemento';
import { lerArvore, lerAtributo, porAtributo, todosOsNos, type No } from './html';

/*
 * Marcas que deixam um campo valer mais que um texto. O valor continua sendo um texto só, que se edita ou se cola do Excel:
 *   data-tabela="{{x}}"   uma linha por linha, com as colunas separadas por tabulação
 *   data-lista="{{x}}"    um item por linha; "destaque | texto"; "[x] feito" e "[ ] por fazer"
 *   data-barras="{{x}}"   "nome | número" por linha
 *   data-largura="{{x}}"  porcentagem, que vira a largura da etiqueta
 *   data-sinal="{{x}}"    vira sobe, desce ou igual
 */
export type TipoDoCampo = 'texto' | 'tabela' | 'lista' | 'barras' | 'porcentagem' | 'imagem' | 'codigo';
/** O código R de um elemento. No documento, ele roda como um bloco de código comum. */
export const CAMPO_DO_CODIGO = 'codigo_r';
const MARCAS = { 'data-tabela': 'tabela', 'data-lista': 'lista', 'data-barras': 'barras', 'data-largura': 'porcentagem', 'data-sinal': 'texto', src: 'imagem' } as const;
type Marca = keyof typeof MARCAS;
const SO_UM_CAMPO = /^\s*\{\{\s*([\p{L}\d_]+)\s*\}\}\s*$/u;

function* marcados(html: string): Generator<{ no: No; marca: Marca; campo: string }> {
  for (const no of todosOsNos(lerArvore(html)))
    for (const marca of Object.keys(MARCAS) as Marca[]) {
      const campo = SO_UM_CAMPO.exec(lerAtributo(html, no, marca) ?? '')?.[1];
      if (campo && (marca !== 'src' || no.etiqueta === 'img')) yield { no, marca, campo };
    }
}
export function tiposDosCampos(html: string): Record<string, TipoDoCampo> {
  const tipos: Record<string, TipoDoCampo> = {};
  for (const { marca, campo } of marcados(html)) if (MARCAS[marca] !== 'texto') tipos[campo] ??= MARCAS[marca];
  for (const [, campo] of html.matchAll(/\{\{\s*([\p{L}\d_]+)\s*\}\}/gu)) tipos[campo!] ??= campo === CAMPO_DO_CODIGO ? 'codigo' : 'texto';
  return tipos;
}

/** Separa o texto em células, respeitando aspas, com quebra de linha dentro delas. */
export function separarCelulas(texto: string, separador: string): string[][] {
  const linhas: string[][] = [[]];
  let celula = '', aspas = false;
  const fechar = () => { linhas.at(-1)!.push(celula.trim()); celula = ''; };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (aspas) {
      if (c !== '"') celula += c;
      else if (texto[i + 1] === '"') { celula += '"'; i++; }
      else aspas = false;
    } else if (c === '"' && !celula.trim()) { aspas = true; celula = ''; }
    else if (c === separador) fechar();
    else if (c === '\n') { fechar(); linhas.push([]); }
    else celula += c;
  }
  fechar();
  return linhas;
}
export const lerTabela = (texto: string): string[][] =>
  separarCelulas(texto.replace(/\r\n?/g, '\n').replace(/\n+$/, ''), '\t').map((l) => l.map((c) => c.replace(/\s*\n\s*/g, ' ')));
export const escreverTabela = (linhas: readonly (readonly string[])[]) =>
  linhas.map((l) => l.map((c) => { const t = c.replace(/[\t\r\n]+/g, ' '); return t.trimStart().startsWith('"') ? '"' + t.replaceAll('"', '""') + '"' : t; }).join('\t')).join('\n');

const NUMERO = /^[-+−]?\s*(?:R\$|US\$|€|£|\$)?\s*[-+−]?\d[\d.,\s]*%?$/;
/** Lê "1.234,56", "R$ 10", "72%" e "1.5". Um ponto antes de três algarismos separa milhares. */
export function numeroDe(texto: string): number | null {
  const t = texto.trim();
  if (!NUMERO.test(t)) return null;
  const sinal = /[-−]/.test(t) ? -1 : 1, n = t.replace(/[^\d.,]/g, '');
  const lido = Number(n.includes(',') ? n.replaceAll('.', '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(n) ? n.replaceAll('.', '') : n);
  return Number.isFinite(lido) ? sinal * lido : null;
}

/** O texto de uma célula pode ter {{chaves}}: elas não são um campo do elemento. */
const seguro = (t: string) => escapar(t).replaceAll('{{', '{&#123;');
const linhasDe = (valor: string) => valor.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
function tabela(valor: string, comCabecalho: boolean, comTotal: boolean) {
  const linhas = lerTabela(valor), colunas = Math.max(...linhas.map((l) => l.length)), corpo = linhas.slice(comCabecalho ? 1 : 0);
  const numericas = Array.from({ length: colunas }, (_, j) => { const cheias = corpo.map((l) => l[j] ?? '').filter((c) => c.trim()); return cheias.length > 0 && cheias.every((c) => NUMERO.test(c.trim())); });
  const total = comTotal && corpo.length > 1 ? [corpo.pop()!] : [];
  const parte = (nome: string, celula: string, quais: string[][]) => quais.length
    ? `<${nome}>${quais.map((l) => '<tr>' + numericas.map((n, j) => `<${celula}${n ? ' data-numero' : ''}>${seguro(l[j] ?? '')}</${celula}>`).join('') + '</tr>').join('')}</${nome}>` : '';
  return parte('thead', 'th', comCabecalho ? linhas.slice(0, 1) : []) + parte('tbody', 'td', corpo) + parte('tfoot', 'td', total);
}
function lista(valor: string) {
  return linhasDe(valor).map((l) => {
    const marca = /^\[([ xX])\]\s*/.exec(l), texto = marca ? l.slice(marca[0].length) : l, corte = texto.search(/[|\t]/);
    return `<li${marca ? ` data-feito="${marca[1] === ' ' ? 'nao' : 'sim'}"` : ''}>${corte < 0 ? '' : `<strong>${seguro(texto.slice(0, corte).trim())}</strong>`}<span>${seguro(texto.slice(corte + 1).trim())}</span></li>`;
  }).join('');
}
function barras(valor: string) {
  const linhas = linhasDe(valor).map((l) => { const [nome = '', numero = ''] = l.split(/[|\t]/).map((t) => t.trim()); return { nome, numero, n: Math.max(0, numeroDe(numero) ?? 0) }; });
  const maior = Math.max(...linhas.map((l) => l.n), 0);
  return linhas.map((l) => `<div class="linha"><span class="nome">${seguro(l.nome)}</span><span class="trilho"><i style="width: ${maior ? +(l.n / maior * 100).toFixed(2) : 0}%"></i></span><b>${seguro(l.numero)}</b></div>`).join('');
}
const sinal = (valor: string) => /^\s*[▲↑]/.test(valor) ? 'sobe' : /^\s*[▼↓]/.test(valor) ? 'desce' : (([n]) => !n ? 'igual' : n > 0 ? 'sobe' : 'desce')([numeroDe(valor)]);

/** Troca cada marca pelo HTML que ela pede. `letra`: a fonte própria do campo, já em CSS. */
export function expandirDados(html: string, valor: (campo: string) => string, letra: (campo: string) => string | null): string {
  if (!/data-(?:tabela|lista|barras|largura|sinal)/i.test(html)) return html;
  // De trás para a frente: o que muda fica sempre depois do começo das que faltam.
  for (const { no: { de }, marca, campo } of [...marcados(html)].filter((m) => m.marca !== 'src').reverse()) {
    const no = () => [...todosOsNos(lerArvore(html))].find((n) => n.de === de)!, por = (nome: string, v: string) => { html = porAtributo(html, no(), nome, v); };
    const v = valor(campo), tem = (nome: string) => lerAtributo(html, no(), nome) !== null;
    if (marca === 'data-sinal') { por(marca, sinal(v)); continue; }
    por(marca, '');
    if (marca !== 'data-largura') {
      const miolo = marca === 'data-tabela' ? tabela(v, !tem('data-sem-cabecalho'), tem('data-total')) : marca === 'data-lista' ? lista(v) : barras(v), n = no();
      html = html.slice(0, n.abre) + miolo + html.slice(n.fecha);
    }
    const estilo = marca === 'data-largura' ? `width: ${Math.min(100, Math.max(0, numeroDe(v) ?? 0))}%` : letra(campo);
    if (estilo) por('style', [lerAtributo(html, no(), 'style')?.replace(/;\s*$/, ''), estilo].filter(Boolean).join('; '));
  }
  return html;
}
