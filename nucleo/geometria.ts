import type { Bloco, Pagina, Secao, Moldura } from './tipos';
export type Caixa = Omit<Moldura, 'alturaAutomatica'>;
export type Medidas = Record<string, Caixa>;
export type Alvo = { em: number; de: number; ate: number };
export type Guia = Alvo & { eixo: 'x' | 'y' };
export const arredondar = (n: number) => Math.round(n * 10) / 10;
const papeis = {
  A4: [210, 297],
  A5: [148, 210],
  A3: [297, 420],
  Carta: [216, 279],
  Ofício: [216, 356],
} as const;
export function dimensoes(pagina: Pagina) {
  const [a, b] = papeis[pagina.tamanho];
  return pagina.orientacao === 'retrato' ? { largura: a, altura: b } : { largura: b, altura: a };
}
/** Um rodapé todo desligado não ocupa a faixa de baixo da folha. */
export const temRodape = ({ rodape: r }: Pick<Pagina, 'rodape'>, secao: Pick<Secao, 'rodape'>) => secao.rodape !== false && (r.numero || r.titulo || r.data);
export function areaLivre(pagina: Pagina, secao: Secao) {
  const { largura, altura } = dimensoes(pagina);
  return { largura, altura: altura - (temRodape(pagina, secao) ? pagina.margemVertical : 0) };
}
export function tamanhoInicial(b: Bloco): Moldura {
  const largura = {
    texto: b.estilo?.negrito ? 120 : 90,
    codigo: 90,
    tabela: 140,
    elemento: 80,
    imagem: 80,
    forma: 60,
    item: 90,
  }[b.tipo];
  const altura =
    b.tipo === 'forma'
      ? b.forma === 'linha'
        ? 0.7
        : 40
      : b.tipo === 'imagem'
        ? 60
        : b.tipo === 'texto'
          ? 12
          : 30;
  return { x: 0, y: 0, largura, altura, alturaAutomatica: b.tipo !== 'forma' && b.tipo !== 'imagem' };
}
export const medir = (b: Bloco, medidas: Medidas): Caixa =>
  Object.hasOwn(medidas, b.id) ? medidas[b.id]! : (b.moldura ?? tamanhoInicial(b));
export function lugarParaNovo(secao: Secao, pagina: Pagina, b: Bloco, medidas: Medidas): Moldura {
  const m = tamanhoInicial(b),
    { largura, altura } = dimensoes(pagina);
  let x = pagina.margemLateral,
    y = pagina.margemVertical;
  if (m.alturaAutomatica) m.largura = Math.min(m.largura, largura - 2 * x);
  for (const outro of secao.blocos) {
    if (outro.travado || outro.id === b.id) continue;
    const c = medir(outro, medidas);
    y = Math.max(y, c.y + c.altura + 6);
  }
  if (y + m.altura > altura - pagina.margemVertical) {
    const passo = (secao.blocos.length % 8) * 6;
    x += passo;
    y = pagina.margemVertical + passo;
  }
  return { ...m, x: arredondar(x), y: arredondar(y) };
}
export function alvos(secao: Secao, pagina: Pagina, fora: string[], medidas: Medidas) {
  const { largura, altura } = dimensoes(pagina);
  const folha = (total: number, margem: number, ate: number) =>
    [0, margem, total / 2, total - margem, total].map((em) => ({ em, de: 0, ate }));
  const x = folha(largura, pagina.margemLateral, altura),
    y = folha(altura, pagina.margemVertical, largura);
  for (const b of secao.blocos) {
    if (fora.includes(b.id)) continue;
    const c = medir(b, medidas);
    for (const k of [0, 0.5, 1]) {
      x.push({ em: c.x + c.largura * k, de: c.y, ate: c.y + c.altura });
      y.push({ em: c.y + c.altura * k, de: c.x, ate: c.x + c.largura });
    }
  }
  return { x, y };
}
export function encaixar(
  caixa: Caixa,
  dx: number,
  dy: number,
  lista: { x: Alvo[]; y: Alvo[] },
  tolerancia: number,
  grade: boolean,
) {
  const guias: Guia[] = [];
  function deslocar(eixo: 'x' | 'y', delta: number, tamanho: number) {
    const inicio = caixa[eixo],
      pontos = [inicio, inicio + tamanho / 2, inicio + tamanho];
    let ajuste = Infinity;
    for (const ponto of pontos)
      for (const alvo of lista[eixo]) {
        const d = alvo.em - ponto - delta;
        if (Math.abs(d) <= tolerancia && Math.abs(d) < Math.abs(ajuste)) ajuste = d;
      }
    if (!Number.isFinite(ajuste)) return grade ? Math.round((inicio + delta) / 5) * 5 - inicio : delta;
    for (const alvo of lista[eixo])
      if (pontos.some((p) => Math.abs(p + delta + ajuste - alvo.em) < 0.05)) guias.push({ ...alvo, eixo });
    return delta + ajuste;
  }
  dx = deslocar('x', dx, caixa.largura);
  dy = deslocar('y', dy, caixa.altura);
  for (const guia of guias) {
    const inicio = guia.eixo === 'x' ? caixa.y + dy : caixa.x + dx;
    guia.de = Math.min(guia.de, inicio);
    guia.ate = Math.max(guia.ate, inicio + (guia.eixo === 'x' ? caixa.altura : caixa.largura));
  }
  return { dx, dy, guias };
}
export function redimensionar(
  m: Moldura,
  alca: { x: -1 | 0 | 1; y: -1 | 0 | 1 },
  dx: number,
  dy: number,
  o: { proporcao: boolean; centro: boolean; minimo: number },
): Moldura {
  const fator = o.centro ? 2 : 1;
  let largura = Math.max(o.minimo, m.largura + dx * alca.x * fator),
    altura = Math.max(o.minimo, m.altura + dy * alca.y * fator);
  if (o.proporcao && alca.x && alca.y) {
    const escala = Math.max(largura / m.largura, altura / m.altura);
    largura = m.largura * escala;
    altura = m.altura * escala;
  }
  const ancora = (sentido: number) => (o.centro ? 0.5 : sentido < 0 ? 1 : 0);
  return {
    x: arredondar(m.x + (m.largura - largura) * ancora(alca.x)),
    y: arredondar(m.y + (m.altura - altura) * ancora(alca.y)),
    largura: arredondar(largura),
    altura: arredondar(altura),
    alturaAutomatica: !alca.y && m.alturaAutomatica,
  };
}
