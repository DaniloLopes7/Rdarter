import postcss from 'postcss';
import type { Bloco, Projeto, Secao } from './tipos';
import { fonteTemPeso, FONTES_DO_APP } from './fontes';
import { lerCor, TEMAS } from './cor';
import { todosOsBlocos, usoDoElemento } from './blocos';
import { avisosDeCorte, cartaoDe } from './livre';
import { ELEMENTOS_DO_APP } from './prontos';

/** Um trecho de texto do PDF pronto. Medidas em milímetros a partir do canto da folha. */
export interface TextoNaPagina {
  texto: string; x: number; y: number; largura: number; altura: number;
  /** Tamanho da letra no papel, em pontos. */
  corpo: number; familia: string;
  /** Razão entre a letra e o que está atrás dela. `null`: não deu para medir. */
  contraste: number | null; girado?: boolean;
  /** Um traço ou uma forma toca a letra. */
  encostado?: boolean;
}
export interface FolhaMedida {
  numero: number; largura: number; altura: number; textos: TextoNaPagina[];
  /** A maior faixa da folha, de cima a baixo, sem nada desenhado. */
  vazio: { de: number; ate: number };
}
/** O bloco antes da impressão. */
export interface BlocoMedido {
  /** Altura natural, em milímetros. */
  altura: number;
  /** Começo de um texto que uma caixa ou a moldura corta. */
  escondido?: string;
  /** Começo de um texto que sai do bloco. */
  passa?: string;
}
export interface Revisao { /** Quem lê perde alguma coisa. */ corrigir: string[]; /** O documento funciona, mas ficaria melhor. */ melhorar: string[] }

const MENOR_LETRA = 7, LETRA_GRANDE = 18, MARCA_DAGUA = 1.6, MAIOR_VAZIO = 0.4;
const entreAspas = (t: string) => `"${t.trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
const lista = (t: readonly string[], maximo = 4) => t.slice(0, maximo).join(', ') + (t.length > maximo ? ` e mais ${t.length - maximo}` : '');
const numero = (n: number, casas = 1) => n.toFixed(casas).replace('.', ',');

// ----- Fontes -----
const GENERICAS = /^(?:serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[\w-]+|inherit|initial|unset|revert|var\(.*)$/i;
interface Letra { familia: string; peso?: number }
/** A primeira fonte de cada regra, com o peso pedido junto. */
export function letrasDoCss(css: string): Letra[] {
  const letras: Letra[] = [];
  let raiz;
  try { raiz = postcss.parse(css); } catch { return []; }
  raiz.walkRules((r) => {
    let familia: string | undefined, peso: number | undefined;
    const pesoDe = (v: string) => { const m = /(?:^|\s)(bold|[1-9]00)(?=\s|$)/i.exec(v); return m ? (m[1]!.toLowerCase() === 'bold' ? 700 : Number(m[1])) : undefined; };
    r.each((d) => {
      if (d.type !== 'decl') return;
      const prop = d.prop.toLowerCase();
      if (prop === 'font-family') familia = d.value;
      else if (prop === 'font-weight') peso = pesoDe(d.value);
      else if (prop === 'font') {
        const m = /(?:^|\s)[\d.]+(?:px|pt|r?em|mm|cm|%|cq\w+|v\w+)(?:\s*\/\s*[\d.]+\w*%?)?\s+([^\d].*)$/i.exec(d.value);
        if (m) { familia = m[1]; peso = pesoDe(d.value.slice(0, m.index + 1)); }
      }
    });
    const primeira = familia?.split(',')[0]!.trim().replace(/^['"]|['"]$/g, '');
    if (primeira) letras.push({ familia: primeira, ...(peso !== undefined && { peso }) });
  });
  return letras;
}
/** O que há de errado com as fontes de um CSS. Uma fonte que o app não tem vira outra no PDF, sem aviso. */
export function problemasDeFonte(css: string, doProjeto: Projeto['fontes'] = []): string[] {
  const letras = letrasDoCss(css).filter((l) => !GENERICAS.test(l.familia));
  const existe = (f: string) => FONTES_DO_APP.some((x) => x.nome === f) || f === 'Tinos' || doProjeto.some((x) => x.nome === f);
  const faltam = [...new Set(letras.map((l) => l.familia).filter((f) => !existe(f)))];
  const falsos = [...new Set(letras.filter((l) => existe(l.familia) && l.peso !== undefined && !fonteTemPeso(l.familia, l.peso, doProjeto)).map((l) => `${l.familia} ${l.peso}`))];
  return [
    ...(faltam.length ? [`O RDarter não tem a fonte ${lista(faltam)}, e o PDF sai com outra. Use uma da lista do guia.`] : []),
    ...(falsos.length ? [`Este negrito não existe na fonte, e o PDF engrossa a letra: ${lista(falsos)}. Use um peso da lista do guia.`] : []),
  ];
}
const cssDoBloco = (b: Bloco) => (b.tipo === 'item' ? '' : usoDoElemento(b)?.copia?.css ?? '');
/** Texto ou tabela que ninguém vestiu sai em Times. */
function semFonte(b: Bloco) {
  if (b.estilo?.fonte) return false;
  if (b.tipo === 'texto' || b.tipo === 'tabela') return true;
  // Um ícone ou um recorte não tem letra nenhuma.
  if (b.tipo === 'elemento' && !semMarcacao(b.copia?.html ?? 'x').trim()) return false;
  return b.tipo === 'elemento' && !letrasDoCss(cssDoBloco(b)).length;
}

// ----- Gráficos do R -----
const DESENHA = /\b(?:barplot|plot|hist|boxplot|pie|curve|matplot|ggplot|dotchart|mosaicplot|pairs|image)\s*\(/;
const VESTIDO = /#[\da-f]{3,8}\b|\bcol\s*=|\bfill\s*=|\bcolou?r\s*=|scale_(?:fill|colou?r)|theme_(?!gr[ae]y)\w+/i;
const COM_FUNDO = /\bbg\s*=(?!\s*(?:NA\b|["']transparent))|plot\.background/;
const desenha = (b: Bloco): b is Extract<Bloco, { tipo: 'codigo' }> => b.tipo === 'codigo' && b.executar !== false && b.mostrarResultado !== false && DESENHA.test(b.r);
/** A cor que está atrás de um bloco: a dele, a da forma embaixo dele ou a da folha. */
function fundoDe(p: Projeto, s: Secao, b: Bloco): string | undefined {
  if (b.estilo?.fundo) return b.estilo.fundo;
  if (b.estilo?.tema) return TEMAS[b.estilo.tema].fundo;
  const m = b.moldura;
  const formas = !m ? [] : s.blocos.filter((f) => f.tipo === 'forma' && f.forma === 'retangulo' && (f.camada ?? 0) < (b.camada ?? 0) && (f.opacidade ?? 100) > 50 && f.moldura!.x <= m.x + 1 && f.moldura!.y <= m.y + 1
    && f.moldura!.x + f.moldura!.largura >= m.x + m.largura - 1 && f.moldura!.y + f.moldura!.altura >= m.y + 10);
  return formas.sort((x, y) => (y.camada ?? 0) - (x.camada ?? 0))[0]?.estilo?.fundo ?? s.fundo ?? p.pagina.fundo;
}
function ehBranco(fundo: string | undefined) {
  if (!fundo) return true;
  const c = lerCor(fundo);
  return !!c && ((c.s < 0.02 && c.v > 0.985) || c.a < 0.02);
}

/** Só os textos corridos se comparam: um título grande sai meio milímetro para a esquerda para parecer alinhado. */
const miudo = (b: Bloco) => ((b.tipo === 'texto' && !!semMarcacao(b.html).trim()) || b.tipo === 'tabela') && (b.estilo?.tamanho ?? 16) <= 20 && (b.estilo?.alinhamento ?? 'left') === 'left';
/** A partir deste corpo, um título que atravessa um círculo é desenho, e não descuido. */
const TITULO_ENORME = 48;
/** O texto foi posto em cima de uma imagem, de uma arte na folha inteira ou, se for enorme, de um círculo. */
const sobreArte = (s: Secao, b: Bloco, folha: FolhaMedida, corpo: number) => !!b.moldura && s.blocos.slice(0, s.blocos.indexOf(b)).some((f) => {
  const m = f.moldura, t = b.moldura!;
  if (!m) return false;
  if (f.tipo === 'forma') return f.forma === 'oval' && corpo >= TITULO_ENORME && m.x < t.x + t.largura && t.x < m.x + m.largura && m.y <= t.y && t.y < m.y + m.altura;
  if (f.tipo === 'codigo') return m.largura >= folha.largura - 2 && m.altura >= folha.altura - 2;
  return f.tipo === 'imagem' && m.x <= t.x + 2 && m.y <= t.y + 2 && m.x + m.largura > t.x + 2 && m.y + m.altura > t.y + 2;
});

// ----- O documento, sem precisar da página pronta -----
function revisarProjeto(p: Projeto): Revisao {
  const corrigir: string[] = [], melhorar: string[] = [], blocos = todosOsBlocos(p);
  for (const b of blocos) {
    for (const t of problemasDeFonte(cssDoBloco(b), p.fontes)) corrigir.push(`Bloco ${b.id}: ${t}`);
    const { fonte, negrito, peso } = b.estilo ?? {}, pedido = negrito ? 700 : peso;
    if (fonte && pedido && !fonteTemPeso(fonte, pedido, p.fontes)) corrigir.push(`Bloco ${b.id}: a fonte ${fonte} não tem negrito, e o PDF engrossa a letra. Tire o negrito ou troque a fonte.`);
  }
  for (const s of p.secoes) for (const b of s.blocos) if (desenha(b) && !b.caixa && !COM_FUNDO.test(b.r) && !ehBranco(fundoDe(p, s, b)))
    corrigir.push(`Bloco ${b.id}: o gráfico tem fundo branco sobre um fundo colorido. Ponha a mesma cor em par(bg = "…") ou em plot.background.`);

  const padrao = blocos.filter((b) => desenha(b) && !VESTIDO.test(b.r)).map((b) => b.id);
  if (padrao.length) melhorar.push(`Gráfico com a aparência padrão do R em ${lista(padrao)}. Use as cores do documento, tire a grade e a moldura e escreva os valores no lugar do eixo.`);
  const nus = blocos.filter(semFonte).map((b) => b.id);
  if (nus.length) melhorar.push(`Sem fonte escolhida em ${lista(nus)}: saem em Times New Roman. Escolha a fonte em estilo.fonte ou no CSS.`);
  if (nus.length < blocos.length && p.secoes.some((s) => s.modo === 'fluxo' || s.rodape !== false) && Object.values(p.pagina.rodape).some(Boolean))
    melhorar.push('O rodapé automático sai sempre em Times New Roman. Desligue e use o cabecalho, que aceita fonte e cor, ou um elemento seu no pé da página.');
  const prontos = new Set(ELEMENTOS_DO_APP.map((e) => e.nome));
  // Uma folha com muitas peças na posição exata já foi desenhada para este documento.
  if (blocos.length > 3 && !p.secoes.some((s) => s.modo === 'livre' && s.blocos.length > 7) && !blocos.some((b) => b.tipo === 'item' || (usoDoElemento(b) && !prontos.has(usoDoElemento(b)!.modelo))))
    melhorar.push('Nenhum elemento foi feito para este documento. Crie os seus com salvar_elemento: abertura, número de destaque e conclusão são bons começos.');
  for (const s of p.secoes) {
    if (s.modo !== 'livre') continue;
    const grupos = new Map<string, number[]>();
    for (const b of s.blocos.filter(miudo)) { const k = cartaoDe(s, b); grupos.set(k, [...(grupos.get(k) ?? []), b.moldura!.x]); }
    const tortos = [...grupos.values()].flatMap((g) => { const lados = [...new Set(g)].sort((a, b) => a - b); return lados.slice(1).flatMap((x, i) => (x - lados[i]! > 0.2 && x - lados[i]! < 2.5 ? [`${numero(lados[i]!)} e ${numero(x)} mm`] : [])); });
    if (tortos.length) melhorar.push(`Seção ${s.id}: há blocos quase alinhados, com a borda esquerda em ${lista(tortos)}. Use o mesmo x.`);
  }
  return { corrigir, melhorar };
}

// ----- As páginas prontas -----
const semMarcacao = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n))).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function textoDoBloco(b: Bloco): string {
  const uso = usoDoElemento(b), doUso = uso ? [semMarcacao(uso.copia?.html ?? ''), ...Object.values(uso.copia?.exemplo ?? {}), ...Object.values(uso.campos)] : [];
  return [...doUso, ...(b.tipo === 'texto' ? [semMarcacao(b.html)] : b.tipo === 'tabela' ? b.linhas.flat() : b.tipo === 'codigo' ? [b.r] : b.tipo === 'item' ? [b.r, ...Object.values(b.valores).map(String)] : [])].join('\n').replace(/\s+/g, ' ');
}
const cruzam = (a: TextoNaPagina, b: TextoNaPagina) => {
  const l = Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x), h = Math.min(a.y + a.altura, b.y + b.altura) - Math.max(a.y, b.y);
  return l > 1 && h > 0.3 * Math.min(a.altura, b.altura);
};

/** Junta o que dá para ver no documento e o que só aparece na folha pronta. `paginas`: as que foram desenhadas. */
export function revisar(p: Projeto, paginas: readonly FolhaMedida[], medidas: Readonly<Record<string, BlocoMedido>>): Revisao {
  const { corrigir, melhorar } = revisarProjeto(p), textos = todosOsBlocos(p).map((b) => ({ id: b.id, texto: textoDoBloco(b) }));
  /** O trecho e, se só um bloco tem esse texto, o id dele. */
  const citar = (t: TextoNaPagina) => { const procurado = t.texto.trim().replace(/\s+/g, ' '), donos = textos.filter((x) => x.texto.includes(procurado)); return entreAspas(t.texto) + (donos.length === 1 ? ` (${donos[0]!.id})` : ''); };

  for (const a of avisosDeCorte(p, Object.fromEntries(Object.entries(medidas).map(([id, m]) => [id, m.altura]))))
    if (a.tipo === 'fora' || !medidas[a.bloco]?.escondido) corrigir.push(a.tipo === 'nao-cabe' ? `Bloco ${a.bloco}: o conteúdo é mais alto que a moldura e sai cortado. Aumente a altura ou ligue alturaAutomatica.` : `Bloco ${a.bloco}: uma parte está fora da folha.`);
  for (const [id, m] of Object.entries(medidas)) {
    if (m.escondido) corrigir.push(`Bloco ${id}: ${entreAspas(m.escondido)} sai cortado. Aumente a caixa ou a moldura, diminua a letra ou, em letra grande, use entrelinha de 1 ou mais.`);
    else if (m.passa) corrigir.push(`Bloco ${id}: ${entreAspas(m.passa)} sai do bloco. Aumente o bloco ou diminua a letra.`);
  }
  const familias = new Set<string>();
  for (const f of paginas) {
    const onde = `Página ${f.numero}: `, visiveis = f.textos.filter((t) => t.contraste === null || t.contraste >= MARCA_DAGUA || t.corpo < 40);
    for (const t of f.textos) if (!/mono|code/i.test(t.familia)) familias.add(t.familia);
    const pequenos = visiveis.filter((t) => t.corpo < MENOR_LETRA);
    if (pequenos.length) corrigir.push(`${onde}letra menor que ${MENOR_LETRA} pontos em ${lista(pequenos.map((t) => `${citar(t)}, com ${numero(t.corpo)}`))}. Use 11 px ou mais.`);
    const apagados = visiveis.filter((t) => t.contraste !== null && t.contraste < (t.corpo >= LETRA_GRANDE ? 3 : 4.5));
    if (apagados.length) corrigir.push(`${onde}pouco contraste em ${lista(apagados.map((t) => `${citar(t)}, com ${numero(t.contraste!)}`))}. O mínimo é 4,5, ou 3 em letra de ${LETRA_GRANDE} pontos.`);
    const retos = visiveis.filter((t) => !t.girado), sobre: string[] = [];
    for (const [i, a] of retos.entries()) for (const b of retos.slice(i + 1)) if (a.texto !== b.texto && cruzam(a, b)) sobre.push(`${citar(a)} e ${citar(b)}`);
    if (sobre.length) corrigir.push(`${onde}um texto em cima do outro: ${lista(sobre, 3)}.`);
    const deProposito = (t: TextoNaPagina) => p.secoes.some((s) => s.blocos.some((b) => textoDoBloco(b).includes(t.texto.trim().replace(/\s+/g, ' ')) && sobreArte(s, b, f, t.corpo)));
    const tocados = visiveis.filter((t) => t.encostado && !deProposito(t));
    if (tocados.length) melhorar.push(`${onde}um desenho encosta na letra em ${lista(tocados.map(citar))}. Afaste o texto ou o desenho, se não for de propósito.`);
    const vazio = (f.vazio.ate - f.vazio.de) / f.altura;
    if (vazio > MAIOR_VAZIO && (f.numero > 1 || paginas.length === 1)) melhorar.push(`${onde}${Math.round(vazio * 100)}% da altura está vazia, de ${Math.round(f.vazio.de)} a ${Math.round(f.vazio.ate)} mm. Junte com outra página, aumente o que importa ou redistribua.`);
  }
  if (familias.size > 3) melhorar.push(`As páginas usam ${familias.size} fontes: ${lista([...familias], 6)}. Duas bastam: uma para títulos e números, outra para o texto.`);
  return { corrigir: [...new Set(corrigir)], melhorar: [...new Set(melhorar)] };
}
