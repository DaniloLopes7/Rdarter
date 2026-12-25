import type { Bloco, Projeto, Secao } from './tipos';
import { cheia, COR, comLuz, luz, paraLch, razao, volta } from './tom';

/** As quatro cores que dão a cara de um documento. */
export interface Paleta { papel: string; tinta: string; destaque: string; cartao: string }

// ----- Quem está em cima de quem -----
/** A cor que fica atrás do começo de um texto em página livre. `null`: é uma foto. */
export function fundoDoTexto(b: Bloco, pagina: readonly Bloco[]): string | null {
  if (!b.moldura) return '#ffffff';
  const x = b.moldura.x + 2, y = b.moldura.y + 3;
  const atras = pagina.slice(0, pagina.indexOf(b)).findLast((a) => {
    const f = a.moldura;
    return f && ['forma', 'codigo', 'imagem'].includes(a.tipo) && f.largura > 2 && f.altura > 2 && a.estilo?.fundo !== 'transparent' && f.x <= x && f.y <= y && f.x + f.largura >= x && f.y + f.altura >= y;
  });
  if (atras?.tipo === 'imagem') return null;
  return (atras?.tipo === 'codigo' ? /bg="(#\w{6})"/.exec(atras.r)?.[1] : atras?.estilo?.fundo) ?? '#ffffff';
}
/** Só o que tem cor: estilo, CSS de peça e código R. O texto da pessoa pode citar uma cor e fica como está. */
function trocarNoBloco(b: Bloco, troca: (t: string) => string): Bloco {
  let novo = b;
  if (b.estilo) { const estilo = { ...b.estilo }; if (estilo.cor) estilo.cor = troca(estilo.cor); if (estilo.fundo) estilo.fundo = troca(estilo.fundo); novo = { ...novo, estilo }; }
  if (novo.tipo === 'codigo') return { ...novo, r: troca(novo.r), ...(novo.caixa?.copia && { caixa: { ...novo.caixa, copia: { ...novo.caixa.copia, css: troca(novo.caixa.copia.css) } } }) };
  if (novo.tipo === 'elemento' && novo.copia) return { ...novo, copia: { ...novo.copia, css: troca(novo.copia.css) } };
  return novo;
}
function coresDoBloco(b: Bloco): string[] {
  const lista: string[] = [];
  trocarNoBloco(b, (t) => { for (const c of t.match(COR) ?? []) lista.push(cheia(c)); return t; });
  return lista;
}
/** As cores que aparecem junto de uma cor, no mesmo texto, gráfico ou peça. O valor diz se uma delas é o fundo da outra. */
function vizinhas(secoes: readonly Secao[], cor: string): Map<string, boolean> {
  const achadas = new Map<string, boolean>();
  for (const s of secoes) for (const b of s.blocos) {
    if (b.tipo === 'forma') continue;
    const atras = b.tipo === 'codigo' ? /bg="(#\w{6})"/.exec(b.r)?.[1] : fundoDoTexto(b, s.blocos), fundo = atras?.startsWith('#') ? cheia(atras) : undefined, juntas = new Set([...coresDoBloco(b), ...(fundo ? [fundo] : [])]);
    if (juntas.has(cor)) for (const c of juntas) if (c !== cor) achadas.set(c, achadas.get(c) || c === fundo || cor === fundo);
  }
  return achadas;
}

/** A tabela de cores velhas e novas. */
function tabelaDeCores(secoes: readonly Secao[], de: Paleta, para: Partial<Paleta>): Map<string, string> {
  const todas = [...new Set(secoes.flatMap((s) => [...s.blocos.flatMap(coresDoBloco), ...(s.fundo?.match(COR) ?? []).map(cheia)]))], mapa = new Map<string, string>();
  const velho = cheia(de.destaque), [, forcaVelha, hVelho] = paraLch(velho);
  // Papel e tinta mudam de matiz, e continuam claros ou escuros como eram: o desenho foi feito para isso.
  for (const nome of ['papel', 'tinta'] as const) if (para[nome] && cheia(para[nome]) !== cheia(de[nome])) {
    const alvo = paraLch(para[nome]), papelClaro = luz(de.papel) > luz(de.tinta), claras = nome === 'papel' ? papelClaro : !papelClaro;
    for (const c of todas) if (paraLch(c)[1] < 0.045 && luz(c) > 0.2 === claras) mapa.set(c, comLuz(luz(c), Math.min(alvo[1], 0.05), alvo[2]));
    if (razao(luz(para[nome]), luz(de[nome])) < 1.12) mapa.set(cheia(de[nome]), cheia(para[nome]));
  }
  if (!para.destaque || cheia(para.destaque) === velho) return mapa;
  const pedido = cheia(para.destaque), [, forca, h] = paraLch(pedido), giro = h - hVelho, neutro = forcaVelha < 0.03;
  // Anda da cor pedida na direção da luminância antiga só até todo par voltar a se separar como antes.
  const pares = [...vizinhas(secoes, velho)].map(([c, fundo]) => { const antes = razao(luz(velho), luz(c)); return { luz: luz(c), pede: antes >= 4.5 ? 4.52 : antes >= 3 ? 3.02 : fundo && antes >= 1.5 ? 1.5 : 1 }; });
  let novo = pedido;
  for (let t = 0; t <= 1.0001; t += 0.04) {
    novo = t === 0 ? pedido : comLuz(Math.exp(Math.log(luz(pedido) + 0.05) * (1 - t) + Math.log(luz(velho) + 0.05) * t) - 0.05, forca, h);
    if (pares.every((p) => razao(luz(novo), p.luz) >= Math.min(p.pede, razao(luz(velho), p.luz)))) break;
  }
  const segundas = todas.filter((c) => c !== velho && paraLch(c)[1] > 0.08 && volta(paraLch(c)[2], hVelho) > 30), brigam = segundas.some((c) => volta(paraLch(c)[2], h) < 30) && forca > 0.03;
  if (!neutro) for (const c of todas) {
    if (c === velho || mapa.has(c)) continue;
    const [, f, hc] = paraLch(c), daFamilia = f > 0.004 && volta(hc, hVelho) <= 34;
    if (daFamilia) mapa.set(c, comLuz(luz(c), f > 0.045 ? f * Math.min(1.3, forca / forcaVelha) : forca < 0.03 ? f * 0.3 : f, (hc + giro + 360) % 360));
    else if (brigam && f > 0.08) mapa.set(c, comLuz(luz(c), f, (hc + giro + 360) % 360));
  }
  return mapa.set(velho, novo);
}
/**
 * Troca as cores de um documento sem estragar a leitura: cada tom guarda a luminância que tinha, e o contraste só depende dela.
 * O destaque chega à cor pedida, ou ao tom mais perto dela que ainda deixa ler o que está em cima.
 */
export function recolorirSecoes(secoes: readonly Secao[], de: Paleta, para: Partial<Paleta>): Secao[] {
  const mapa = tabelaDeCores(secoes, de, para);
  if (!mapa.size) return [...secoes];
  const troca = (t: string) => t.replace(COR, (c) => { const novo = mapa.get(cheia(c)); return novo ? novo + (c.length === 9 ? c.slice(7) : '') : c; });
  return secoes.map((s) => ({ ...s, ...(s.fundo && { fundo: troca(s.fundo) }), blocos: s.blocos.map((b) => trocarNoBloco(b, troca)) }));
}
/** Como fica cada cor da paleta depois da troca. */
export function paletaRecolorida(secoes: readonly Secao[], de: Paleta, para: Partial<Paleta>): Paleta {
  const mapa = tabelaDeCores(secoes, de, para), nova = (c: string) => mapa.get(cheia(c)) ?? c;
  return { papel: nova(de.papel), tinta: nova(de.tinta), destaque: nova(de.destaque), cartao: nova(de.cartao) };
}
export const recolorir = (p: Projeto, de: Paleta, para: Partial<Paleta>): Projeto => ({ ...p, secoes: recolorirSecoes(p.secoes, de, para) });

/** As cores de um documento, pela área que ocupam e pelo número de textos. Uma folha de cor viva costuma ser a exceção, e pesa menos. Serve para trocar as cores do que já existe. */
export function paletaDoDocumento(p: Projeto): Paleta {
  const areas = new Map<string, number>(), tintas = new Map<string, number>(), vivas = new Map<string, number>(), cartoes = new Map<string, number>();
  const somar = (m: Map<string, number>, c: string | undefined, n: number) => { const k = c?.startsWith('#') ? cheia(c) : undefined; if (k) m.set(k, (m.get(k) ?? 0) + n); }, maior = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1])[0]?.[0];
  for (const s of p.secoes) {
    if (!s.blocos.some((b) => b.tipo === 'forma' && b.moldura && b.moldura.largura * b.moldura.altura > 50000)) somar(areas, s.fundo ?? '#ffffff', 60000);
    for (const b of s.blocos) {
      const area = b.moldura ? b.moldura.largura * b.moldura.altura : 0;
      if (b.tipo === 'forma' && b.estilo?.fundo?.startsWith('#')) somar(area > 50000 ? areas : cartoes, b.estilo.fundo, paraLch(b.estilo.fundo)[1] > 0.07 ? area * 0.6 : area);
      if (b.tipo === 'texto') somar(tintas, b.estilo?.cor, 1);
      for (const c of coresDoBloco(b)) { const forca = paraLch(c)[1]; if (forca > 0.07) somar(vivas, c, forca * (b.tipo === 'forma' ? 6 + area / 400 : b.tipo === 'codigo' ? 10 : 6)); }
    }
  }
  const papel = maior(areas) ?? '#ffffff', tinta = maior(tintas) ?? '#17181a';
  vivas.delete(papel); vivas.delete(tinta); cartoes.delete(papel);
  return { papel, tinta, destaque: maior(vivas) ?? maior(cartoes) ?? tinta, cartao: maior(cartoes) ?? papel };
}
