import type { Bloco, Pagina, Projeto, Secao } from './tipos';
import { CLIMAS, climaDoAssunto, type Clima, type NomeDeClima } from './climas';
import { comporPagina, type PaginaPedida, type Parte } from './compor';
import { fonteDoApp } from './fontes';
import { dimensoes } from './geometria';
import { IMAGENS_DO_APP } from './imagens-do-app';
import { lacunasDaPagina, preencherLacunas } from './lacunas';
import { larguraDoTexto } from './medir-letra';
import { MODELOS_NOVOS, type ModeloNovo } from './modelos/novos';
import { paletaDoDocumento, paletaRecolorida, recolorirSecoes, type Paleta } from './recolorir';
import { cheia, COR, luz, matiz, volta } from './tom';

/** `proposta/2`: o modelo e o número da página. */
export function acharPagina(de: string): { modelo: ModeloNovo; indice: number; original: Projeto } {
  const [chave = '', n = '1'] = String(de).split('/'), modelo = MODELOS_NOVOS.find((m) => m.chave === chave.trim());
  if (!modelo) throw Error(`Não há o modelo ${chave}. Há: ${MODELOS_NOVOS.map((m) => m.chave).join(', ')}.`);
  const indice = Number(n) - 1;
  if (!modelo.paginas[indice]) throw Error(`O modelo ${chave} tem ${modelo.paginas.length} páginas, e não a ${n}. Elas são: ${modelo.paginas.map((p, i) => `${chave}/${i + 1} (${p})`).join(', ')}.`);
  return { modelo, indice, original: modelo.criar() };
}

/** As letras de um documento: a que mais aparece e a do maior título. */
export interface Letras { texto: string; titulo: string }
export function letrasDe(secoes: readonly Secao[]): Letras | undefined {
  const n = new Map<string, number>();
  let maior = 0, titulo = '';
  const ver = (fonte: string, tamanho: number) => { if (tamanho > maior) { maior = tamanho; titulo = fonte; } };
  for (const s of secoes) for (const b of s.blocos) {
    if (b.tipo === 'texto' && b.estilo?.fonte) { n.set(b.estilo.fonte, (n.get(b.estilo.fonte) ?? 0) + 1); ver(b.estilo.fonte, b.estilo.tamanho ?? 16); }
    if (b.tipo === 'elemento') for (const [, px, fonte] of b.copia?.css.matchAll(LETRA_DA_PECA) ?? []) ver(fonte!, Number(px));
  }
  const texto = [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
  return texto ? { texto, titulo } : undefined;
}
const LETRA_DA_PECA = /font: (?:\d+ )?([\d.]+)px\/[\d.]+ '([^']+)'/g;
const AMOSTRA = 'Resultado do projeto em 2026';
/** Troca as letras de uma página. Se a nova é mais larga, o tamanho diminui na mesma medida. */
function trocarLetras(s: Secao, de: Letras, para: Letras): Secao {
  // Se o título usa a letra do texto, as duas trocas seriam a mesma.
  const mapa = new Map([[de.titulo, para.titulo], [de.texto, de.titulo === de.texto && para.titulo !== para.texto ? para.titulo : para.texto]].filter(([a, b]) => a !== b) as [string, string][]);
  if (!mapa.size) return s;
  const trocar = (fonte: string, peso: number, tamanho: number) => {
    const nova = mapa.get(fonte);
    if (nova === undefined) return undefined;
    const fica = de.titulo === de.texto && tamanho < 28 ? para.texto : nova, pesos = fonteDoApp(fica)?.pesos ?? [400], pesoNovo = pesos.reduce((a, b) => (Math.abs(b - peso) < Math.abs(a - peso) ? b : a));
    const encolhe = Math.min(1, larguraDoTexto(AMOSTRA, { fonte, tamanho: 100, peso }) / larguraDoTexto(AMOSTRA, { fonte: fica, tamanho: 100, peso: pesoNovo }));
    return { fonte: fica, peso: pesoNovo, tamanho: Math.max(Math.min(tamanho, 11), Math.floor(tamanho * encolhe * 2) / 2) };
  };
  return { ...s, blocos: s.blocos.map((b): Bloco => {
    if (b.estilo?.fonte) {
      const n = trocar(b.estilo.fonte, b.estilo.peso ?? 400, b.estilo.tamanho ?? 16);
      return n ? { ...b, estilo: { ...b.estilo, fonte: n.fonte, ...(b.estilo.peso && { peso: n.peso }), ...(b.estilo.tamanho && { tamanho: n.tamanho }) } } : b;
    }
    if (b.tipo === 'elemento' && b.copia) return { ...b, copia: { ...b.copia, css: b.copia.css.replace(/font: (?:(\d+) )?([\d.]+)px\/([\d.]+) '([^']+)'/g, (t, p: string | undefined, px: string, e: string, f: string) => { const n = trocar(f, Number(p ?? 400), Number(px)); return n ? `font: ${n.peso} ${n.tamanho}px/${e} '${n.fonte}'` : t; }) } };
    return b;
  }) };
}
/** Outra imagem do mesmo tom, sem cor ou de um matiz parecido com o escolhido. */
function imagemQueCombina(nome: string, cor: string, vez: number): string {
  const atual = IMAGENS_DO_APP[nome];
  if (atual?.matiz === undefined || volta(atual.matiz, matiz(cor)) < 40) return nome;
  const lista = Object.entries(IMAGENS_DO_APP).filter(([n, i]) => i.tom === atual.tom && (i.matiz === undefined ? /^(aneis|esfera|discos)/.test(n) : volta(i.matiz, matiz(cor)) < 28)).sort((a, b) => Number(b[1].matiz !== undefined) - Number(a[1].matiz !== undefined));
  return lista[vez % lista.length]?.[0] ?? nome;
}

/** O que as páginas já postas ensinam às próximas: cor, letra, e o texto que se repete em todas. */
export interface Contexto {
  paleta?: Paleta; letras?: Letras; repetidos: Map<string, unknown>;
  /** Cores escritas no documento. Quando as do modelo já estão lá, a página nova entra sem mudar. */
  cores: ReadonlySet<string>;
  /** Cantos redondos nos cartões. */
  redondo?: boolean;
  clima?: NomeDeClima; cor?: string; cabecalho?: string[];
}
/** O nome e o assunto que uma página repete no alto, sem o número dela. */
function altoDaPagina(s: Secao): string[] | undefined {
  const textos = s.blocos.flatMap((b) => (b.tipo === 'texto' && b.moldura && b.moldura.y < 16 && (b.estilo?.tamanho ?? 16) <= 15 ? [{ x: b.moldura.x, y: b.moldura.y, t: limpa(b.html) }] : [])).filter(({ t }) => t && t.length < 40 && !/^\d+( ?\/ ?\d+)?$/.test(t)).sort((a, b) => a.y - b.y || a.x - b.x).slice(0, 3);
  return textos.length ? textos.map(({ t }) => t) : undefined;
}
export function lerContexto(p: Projeto): Contexto {
  const secoes = p.secoes.filter((s) => s.modo === 'livre' && s.blocos.length), cartoes = secoes.flatMap((s) => s.blocos).filter((b) => b.tipo === 'forma' && b.moldura && b.moldura.altura > 20 && b.moldura.largura < 200);
  if (!secoes.length) return { repetidos: new Map(), cores: new Set() };
  return {
    paleta: paletaDoDocumento({ ...p, secoes }), letras: letrasDe(secoes), cabecalho: altoDaPagina(secoes.at(-1)!), repetidos: new Map(), cores: new Set((JSON.stringify(secoes).match(COR) ?? []).map(cheia)),
    redondo: cartoes.filter((b) => ((b as { cantos?: number }).cantos ?? 0) > 8).length > cartoes.length / 2,
  };
}

/** Uma página de um modelo, preenchida e com a cara do documento em que vai entrar. */
export interface PaginaPronta { secao: Secao; pagina: Pagina; avisos: string[]; /** `t2: Proposta comercial`. */ faltam: string[]; contexto: Contexto }
export function paginaDoModelo(de: string, conteudo: Record<string, unknown>, cor: string | undefined, lugar: number, contexto: Contexto): PaginaPronta {
  if (cor !== undefined && !/^#[\da-f]{6}$/i.test(cor)) throw Error(`A cor ${String(cor)} não serve. Mande no formato #1f5eff.`);
  const { modelo, indice, original } = acharPagina(de), letras = letrasDe(original.secoes), jaTem = [modelo.cores.papel, modelo.cores.tinta, modelo.cores.destaque].every((c) => contexto.cores.has(cheia(c)));
  const alvo: Partial<Paleta> = { ...(jaTem ? modelo.cores : contexto.paleta), ...(cor && { destaque: cor }) };
  // A conta das cores vê o modelo inteiro: assim todas as páginas dele chegam ao mesmo tom.
  const paleta = paletaRecolorida(original.secoes, modelo.cores, alvo);
  let s = recolorirSecoes(original.secoes, modelo.cores, alvo)[indice]!;
  if (contexto.letras && letras) s = trocarLetras(s, letras, contexto.letras);
  const lacunas = lacunasDaPagina(s, indice), tudo = { ...conteudo }, chaveDo = (exemplo: string) => `${modelo.chave}\n${exemplo}`, mudouDeCor = alvo.destaque !== undefined && alvo.destaque.toLowerCase() !== modelo.cores.destaque;
  for (const [i, l] of lacunas.entries()) {
    if (Object.hasOwn(tudo, l.chave)) { if (l.tipo === 'texto') contexto.repetidos.set(chaveDo(l.exemplo), tudo[l.chave]); }
    else if (l.tipo === 'texto' && contexto.repetidos.has(chaveDo(l.exemplo))) tudo[l.chave] = contexto.repetidos.get(chaveDo(l.exemplo));
    else if (l.tipo === 'foto' && mudouDeCor && Object.hasOwn(IMAGENS_DO_APP, l.exemplo)) { const outra = imagemQueCombina(l.exemplo, alvo.destaque!, lugar + i); if (outra !== l.exemplo) tudo[l.chave] = outra; }
  }
  const { secao, avisos, doExemplo } = preencherLacunas(s, tudo, indice, lugar);
  return {
    secao, avisos, pagina: original.pagina, faltam: doExemplo.map((k) => `${k}: ${lacunas.find((l) => l.chave === k)!.exemplo.replace(/\n/g, ' / ').slice(0, 60)}`),
    contexto: { ...contexto, cabecalho: contexto.cabecalho ?? altoDaPagina(secao), paleta: contexto.paleta && !cor ? contexto.paleta : paleta, letras: contexto.letras ?? letras, redondo: contexto.redondo ?? s.blocos.some((b) => b.tipo === 'forma' && (b.cantos ?? 0) > 8) },
  };
}

/** O clima mais parecido com o que o documento já tem: papel claro ou escuro, letra e cantos. */
function climaParecido({ paleta, letras, redondo }: Contexto & { paleta: Paleta }): NomeDeClima {
 
  const noite = luz(paleta.papel) < 0.18, nota = (c: Clima) => (c.papel[0] < 0.18 === noite ? 4 : 0) + (c.texto === letras?.texto ? 2 : 0) + (c.titulo.fonte === letras?.titulo ? 1 : 0) + (c.cantos > 8 === redondo ? 1 : 0);
  return (Object.keys(CLIMAS) as NomeDeClima[]).reduce((a, b) => (nota(CLIMAS[b]) > nota(CLIMAS[a]) ? b : a));
}
/** Uma página que a IA descreveu em partes. Sem clima, cor ou cabeçalho, ela segue as páginas que já existem. */
export function paginaDesenhada(pedido: PaginaPedida, pagina: Pagina, lugar: number, contexto: Contexto): { secao: Secao; sobraram: Parte[]; contexto: Contexto } {
  const { paleta: jaTem } = contexto, assunto = () => climaDoAssunto([...(pedido.cabecalho ?? []), ...pedido.partes.flatMap((p) => (p?.tipo === 'titulo' ? [p.texto, p.apoio ?? ''] : []))].join(' '));
  const clima = pedido.clima ?? contexto.clima ?? (jaTem ? climaParecido({ ...contexto, paleta: jaTem }) : assunto()), cor = pedido.cor ?? contexto.cor ?? (contexto.paleta && contexto.paleta.destaque), cabecalho = pedido.cabecalho ?? contexto.cabecalho;
  const { blocos, sobraram } = comporPagina({ ...pedido, clima, ...(cor && { cor }), ...(cabecalho && { cabecalho }) }, dimensoes(pagina), { numero: lugar + 1, vez: lugar }), pedidas = pedido.partes.filter((p) => p.tipo !== 'titulo').length;
  if (sobraram.length && sobraram.length === pedidas) throw Error(`A parte ${sobraram[0]!.tipo} não cabe sozinha em uma página. Divida em duas.`);
  let secao: Secao = { id: 's0', modo: 'livre', rodape: false, blocos: blocos.map((b, i) => ({ ...b, camada: i + 1 })) };
  const seguiu = !pedido.clima && !contexto.clima && contexto.paleta, { texto, titulo } = CLIMAS[clima as NomeDeClima], letras: Letras = { texto, titulo: titulo.fonte };
  if (seguiu) {
    const { papel, tinta } = contexto.paleta!;
    if (!pedido.fundo || pedido.fundo === 'papel') [secao] = recolorirSecoes([secao], paletaDoDocumento({ secoes: [secao] } as Projeto), { papel, tinta }) as [Secao];
    if (contexto.letras) secao = trocarLetras(secao, letras, contexto.letras);
  }
  return { secao, sobraram, contexto: {
    ...contexto, cor, cabecalho, ...((pedido.clima || contexto.clima || !jaTem) && { clima: clima as NomeDeClima }),
    paleta: contexto.paleta ?? paletaDoDocumento({ secoes: [secao] } as Projeto), letras: contexto.letras ?? letras, redondo: contexto.redondo ?? CLIMAS[clima as NomeDeClima].cantos > 8,
  } };
}

/** Frases dos modelos, sem as que também servem em um documento de verdade. */
let frases: Set<string> | undefined;
const limpa = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
/** Texto de exemplo que ficou no documento: `s1: “Como entregar em seis dias…”`. */
export function sobrasDoModelo(p: Projeto): string[] {
  const textos = (s: Secao) => s.blocos.flatMap((b) => (b.tipo === 'texto' ? [limpa(b.html)] : b.tipo === 'elemento' ? Object.values(b.campos).map(limpa) : [])).filter((t) => t.length > 24 || /@exemplo\.com|fict[íi]ci/i.test(t));
  frases ??= new Set(MODELOS_NOVOS.flatMap((m) => m.criar().secoes.flatMap(textos)));
  return p.secoes.filter((s) => s.modo === 'livre').flatMap((s) => { const sobram = [...new Set(textos(s).filter((t) => frases!.has(t)))]; return sobram.length ? [`${s.id}: ${sobram.slice(0, 4).map((t) => `“${t.length > 50 ? t.slice(0, 50) + '…' : t}”`).join(', ')}${sobram.length > 4 ? ` e mais ${sobram.length - 4}` : ''}`] : []; });
}
