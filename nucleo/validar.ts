import type { Projeto, Elemento, Bloco, Estilo, FonteDoProjeto, ModeloDePagina, Pagina, PreviaDaFuncao, Secao } from './tipos';
import { soLivre } from './blocos';
import { temCodigo } from './elemento';
import { nomeDeFonteValido } from './fontes';
import { acomodar } from './secoes';
import { partesValidas } from './item';
type Dados = Record<string, unknown>;
export const objeto = (x: unknown): x is Dados => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (v: unknown): v is string => typeof v === 'string';
const textos = (v: unknown) => objeto(v) && Object.values(v).every(texto);
const fontesDosCampos = (v: unknown) => objeto(v) && Object.values(v).every(nomeDeFonteValido);
const simNao = (v: unknown) => typeof v === 'boolean';
const entre = (v: unknown, min: number, max = Infinity) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const umDe = (v: unknown, ...opcoes: unknown[]) => opcoes.includes(v);
const alinhado = (v: unknown) => umDe(v, 'left', 'right', 'center');
const opcional = (v: unknown, teste: (x: unknown) => boolean) => v === undefined || teste(v);
const cor = (v: unknown) => texto(v) && !/[;{}<>\\"]|url\s*\(|\/\*|[\r\n]/i.test(v);
/** Caminho relativo, sem sair da pasta do projeto. */
const caminho = (v: unknown): v is string => texto(v) && !/^[/\\]|[:\0]|(^|[/\\])\.\.([/\\]|$)/.test(v);
function estilo(e: unknown): e is Estilo {
  return (
    objeto(e) &&
    opcional(e.tema, (v) => umDe(v, 'branco', 'azul', 'verde', 'amarelo')) &&
    opcional(e.fonte, nomeDeFonteValido) &&
    opcional(e.fundo, cor) &&
    opcional(e.cor, cor) &&
    opcional(e.tamanho, (v) => entre(v, 6, 160)) &&
    opcional(e.tamanhoCodigo, (v) => entre(v, 8, 24)) &&
    opcional(e.peso, (v) => entre(v, 100, 900)) &&
    opcional(e.espacamento, (v) => entre(v, -0.1, 1)) &&
    opcional(e.entrelinha, (v) => entre(v, 0.8, 2.4)) &&
    opcional(e.alinhamento, (v) => v === 'justify' || alinhado(v)) &&
    opcional(e.recuo, (v) => entre(v, 0, 40)) &&
    opcional(e.borda, (v) => simNao(v) || entre(v, 0, 40)) &&
    ['negrito', 'italico', 'riscado', 'sublinhado'].every((k) => opcional(e[k], simNao))
  );
}
function pagina(p: unknown): p is Pagina {
  return (
    objeto(p) &&
    umDe(p.tamanho, 'A4', 'A5', 'A3', 'Carta', 'Ofício') &&
    umDe(p.orientacao, 'retrato', 'paisagem') &&
    entre(p.margemLateral, 5, 50) &&
    entre(p.margemVertical, 5, 50) &&
    objeto(p.rodape) &&
    [p.rodape.numero, p.rodape.titulo, p.rodape.data].every(simNao) &&
    opcional(p.fundo, cor) &&
    opcional(p.primeiraPagina, (v) => Number.isInteger(v) && entre(v, 1, 9999)) &&
    opcional(
      p.cabecalho,
      (c) => objeto(c) && texto(c.texto) && simNao(c.numero) && opcional(c.fonte, nomeDeFonteValido) && opcional(c.cor, cor),
    )
  );
}
const uso = (b: Dados) =>
  texto(b.modelo) &&
  textos(b.campos) &&
  opcional(b.copia, (v) => objeto(v) && texto(v.html) && texto(v.css) && opcional(v.exemplo, textos) && opcional(v.fontes, fontesDosCampos)) &&
  opcional(b.fontes, fontesDosCampos);
function dadosDoBloco(b: Dados) {
  switch (b.tipo) {
    case 'texto':
      return texto(b.html);
    case 'codigo':
      return (
        texto(b.r) &&
        [b.mostrarCodigo, b.mostrarResultado, b.executar].every((v) => opcional(v, simNao)) &&
        opcional(b.tempoLimite, (v) => umDe(v, 10, 30, 60)) &&
        opcional(b.aparencia, (v) => v === 'cartao') &&
        opcional(b.titulo, texto) &&
        opcional(b.caixa, (v) => objeto(v) && uso(v) && v.copia !== undefined)
      );
    case 'tabela':
      return (
        Array.isArray(b.linhas) &&
        b.linhas.every((l) => Array.isArray(l) && l.every(texto)) &&
        opcional(b.alinhamentos, (v) => Array.isArray(v) && v.every(alinhado))
      );
    case 'imagem':
      return (
        caminho(b.arquivo) &&
        opcional(b.descricao, texto) &&
        opcional(b.legenda, texto) &&
        opcional(b.larguraPorcento, (v) => entre(v, 10, 100)) &&
        opcional(b.enquadramento, (v) => umDe(v, 'preencher', 'inteira')) &&
        opcional(b.cantos, (v) => entre(v, 0, 60))
      );
    case 'elemento':
      return uso(b);
    case 'forma':
      return (
        umDe(b.forma, 'retangulo', 'oval', 'linha') &&
        opcional(b.cantos, (v) => entre(v, 0, 60)) &&
        opcional(b.opacidade, (v) => entre(v, 10, 100))
      );
    case 'item':
      return (
        texto(b.modelo) &&
        texto(b.rotulo) &&
        texto(b.r) &&
        objeto(b.valores) &&
        Object.values(b.valores).every((v) => texto(v) || simNao(v) || entre(v, -Infinity)) &&
        opcional(b.alturaDoDesenho, (v) => entre(v, 5, 400))
      );
    default:
      return false;
  }
}
function bloco(b: unknown, livre: boolean): b is Bloco {
  if (
    !objeto(b) ||
    !texto(b.id) ||
    !/^[a-z][a-z0-9-]*$/.test(b.id) ||
    !opcional(b.estilo, estilo) ||
    !dadosDoBloco(b)
  )
    return false;
  if (!livre) return opcional(b.largura, (v) => umDe(v, 'inteira', 'meia'));
  const min = b.tipo === 'forma' ? 0.3 : 5;
  return (
    opcional(
      b.moldura,
      (m) =>
        objeto(m) &&
        [m.x, m.y, m.largura, m.altura].every((n) => typeof n === 'number' && Number.isInteger(n * 10)) &&
        entre(m.largura, min) &&
        entre(m.altura, min) &&
        simNao(m.alturaAutomatica) &&
        (!umDe(b.tipo, 'imagem', 'forma') || !m.alturaAutomatica),
    ) &&
    opcional(b.escala, (v) => entre(v, 0.5, 1)) &&
    opcional(b.camada, Number.isInteger) &&
    opcional(b.travado, simNao) &&
    opcional(b.grupo, texto)
  );
}
function fonteDoProjeto(f: unknown): f is FonteDoProjeto {
  return (
    objeto(f) &&
    nomeDeFonteValido(f.nome) &&
    caminho(f.arquivo) &&
    /\.(ttf|otf|woff2?)$/i.test(f.arquivo) &&
    entre(f.peso, 1, 1000) &&
    opcional(f.pesoMaximo, (v) => entre(v, 1, 1000)) &&
    simNao(f.italico)
  );
}
const listaDeFontes = (v: unknown): v is FonteDoProjeto[] => Array.isArray(v) && v.every(fonteDoProjeto);
type Falha = { ok: false; mensagem: string; bloco?: string };
export function validarProjeto(x: unknown): { ok: true; projeto: Projeto; avisos: string[] } | Falha {
  if (
    !objeto(x) ||
    x.formato !== 'rdarter/projeto' ||
    x.versao !== 2 ||
    !texto(x.titulo) ||
    !Array.isArray(x.secoes) ||
    !x.secoes.length
  )
    return { ok: false, mensagem: 'O arquivo não é um projeto RDarter válido.' };
  if (!opcional(x.fontes, listaDeFontes)) return { ok: false, mensagem: 'Confira as fontes importadas do projeto.' };
  if (!pagina(x.pagina)) return { ok: false, mensagem: 'Confira o papel, as margens e o rodapé do projeto.' };
  const secoes: Secao[] = [],
    avisos: string[] = [],
    ids = new Set<string>();
  for (const s of x.secoes) {
    if (
      !objeto(s) ||
      !texto(s.id) ||
      !s.id ||
      secoes.some((q) => q.id === s.id) ||
      (s.modo !== 'fluxo' && s.modo !== 'livre') ||
      !opcional(s.rodape, simNao) ||
      !opcional(s.fundo, cor) ||
      !Array.isArray(s.blocos)
    )
      return { ok: false, mensagem: 'Uma seção é inválida ou tem identificação repetida.' };
    const secao: Secao = { id: s.id, modo: s.modo, blocos: [] };
    if (s.modo === 'livre' && simNao(s.rodape)) secao.rodape = Boolean(s.rodape);
    if (texto(s.fundo)) secao.fundo = s.fundo;
    const lista: Bloco[] = [];
    for (const b of s.blocos) {
      if (objeto(b) && soLivre(b.tipo) && s.modo === 'fluxo') {
        avisos.push('Uma forma foi descartada porque a página está em fluxo.');
        continue;
      }
      if (!bloco(b, s.modo === 'livre')) {
        const id = objeto(b) && texto(b.id) ? b.id : undefined;
        return {
          ok: false,
          mensagem: 'Confira os dados do bloco ' + (id ?? lista.length + 1) + '.',
          bloco: id,
        };
      }
      if (ids.has(b.id))
        return { ok: false, mensagem: 'Identificação de bloco repetida: ' + b.id, bloco: b.id };
      ids.add(b.id);
      if (b.tipo === 'codigo' && b.caixa && !temCodigo(b.caixa.copia.html)) {
        // Sem lugar para o código, a caixa o esconderia na página.
        const { caixa: _, ...simples } = b;
        avisos.push('O código ' + b.id + ' perdeu a caixa, porque ela não tem lugar para ele.');
        lista.push(simples);
      } else lista.push(b);
    }
    const posicionados = lista.filter((b) => b.moldura);
    for (const b of lista) {
      const novo = acomodar(b, { ...secao, blocos: posicionados }, x.pagina);
      if (novo.moldura && !b.moldura) posicionados.push(novo);
      secao.blocos.push(novo);
    }
    secoes.push(secao);
  }
  return {
    ok: true,
    avisos,
    projeto: { formato: x.formato, versao: x.versao, titulo: x.titulo, pagina: x.pagina, ...(listaDeFontes(x.fontes) && x.fontes.length && { fontes: x.fontes }), secoes },
  };
}
/** Uma prévia estragada não estraga o item: ela é refeita. */
const previaDaFuncao = (v: unknown): v is PreviaDaFuncao =>
  objeto(v) && partesValidas(v.partes) && Array.isArray(v.graficos) && v.graficos.every((g) => texto(g) && /^data:image\/(?:png|svg\+xml)[;,]/.test(g));
export function validarElemento(
  x: unknown,
): { ok: true; elemento: Elemento } | { ok: false; mensagem: string } {
  if (
    objeto(x) &&
    x.formato === 'rdarter/elemento' &&
    x.versao === 2 &&
    texto(x.nome) &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.nome) &&
    texto(x.rotulo)
  ) {
    const base = { formato: x.formato, versao: x.versao, nome: x.nome, rotulo: x.rotulo } as const;
    if (x.tipo === 'bloco' && bloco(x.bloco, true))
      return { ok: true, elemento: { ...base, tipo: x.tipo, bloco: x.bloco } };
    if (x.tipo === 'funcao' && texto(x.r) && texto(x.icone) && /^[a-z][a-z0-9-]*$/i.test(x.icone) && opcional(x.conferir, simNao))
      return { ok: true, elemento: { ...base, tipo: x.tipo, r: x.r, icone: x.icone, ...(x.conferir === true && { conferir: true }), ...(previaDaFuncao(x.previa) && { previa: { partes: x.previa.partes, graficos: x.previa.graficos } }) } };
    if (
      x.tipo === 'html' &&
      texto(x.html) &&
      texto(x.css) &&
      Array.isArray(x.campos) &&
      x.campos.every(texto) &&
      textos(x.exemplo) &&
      opcional(x.fontes, fontesDosCampos)
    )
      return {
        ok: true,
        elemento: {
          ...base,
          tipo: x.tipo,
          html: x.html,
          css: x.css,
          campos: x.campos,
          exemplo: x.exemplo as Record<string, string>,
          ...(objeto(x.fontes) && { fontes: x.fontes as Record<string, string> }),
        },
      };
  }
  return { ok: false, mensagem: 'O arquivo não é um elemento RDarter válido.' };
}

const NOME_DE_MODELO = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const nomeDeModeloValido = (v: unknown): v is string => texto(v) && NOME_DE_MODELO.test(v);
export function validarModeloDePagina(x: unknown): { ok: true; modelo: ModeloDePagina } | { ok: false; mensagem: string } {
  const falha = { ok: false as const, mensagem: 'O arquivo não é um modelo de página RDarter válido.' };
  if (!objeto(x) || x.formato !== 'rdarter/modelo-de-pagina' || x.versao !== 1 || !nomeDeModeloValido(x.nome) || !texto(x.rotulo) || !objeto(x.papel))
    return falha;
  // A página passa pelas mesmas regras de um documento de uma folha só.
  const { tamanho, orientacao } = x.papel;
  const r = validarProjeto({
    formato: 'rdarter/projeto', versao: 2, titulo: x.rotulo, fontes: x.fontes, secoes: [x.secao],
    pagina: { tamanho, orientacao, margemVertical: 20, margemLateral: 18, rodape: { numero: false, titulo: false, data: false } },
  });
  if (!r.ok || !opcional(x.arquivos, (a) => textos(a) && Object.keys(a as Dados).every(caminho))) return falha;
  const { projeto } = r;
  return {
    ok: true,
    modelo: {
      formato: x.formato, versao: x.versao, nome: x.nome, rotulo: x.rotulo,
      papel: { tamanho: projeto.pagina.tamanho, orientacao: projeto.pagina.orientacao }, secao: projeto.secoes[0]!,
      ...(projeto.fontes && { fontes: projeto.fontes }), ...(objeto(x.arquivos) && { arquivos: x.arquivos as Record<string, string> }),
    },
  };
}
