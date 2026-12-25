import type { Bloco, Projeto, Secao } from './tipos';
import { acharBloco, rodaR, soLivre } from './blocos';
import { type Caixa, type Medidas, arredondar, dimensoes, areaLivre, medir } from './geometria';
export * from './geometria';
export function alterarSecao(p: Projeto, id: string, f: (s: Secao) => Secao): Projeto {
  return { ...p, secoes: p.secoes.map((s) => (s.id === id ? f(s) : s)) };
}
function uniao(lista: Caixa[]): Caixa {
  const x = Math.min(...lista.map((c) => c.x)),
    y = Math.min(...lista.map((c) => c.y));
  return {
    x,
    y,
    largura: Math.max(...lista.map((c) => c.x + c.largura)) - x,
    altura: Math.max(...lista.map((c) => c.y + c.altura)) - y,
  };
}
function unidades(s: Secao, ids: string[], medidas: Medidas) {
  const grupos = new Map<string | Bloco, Bloco[]>();
  for (const b of s.blocos) {
    if (b.travado || !b.moldura || !ids.includes(b.id)) continue;
    const chave = b.grupo ?? b;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave)!.push(b);
  }
  return [...grupos.values()].map((blocos) => ({ ...uniao(blocos.map((b) => medir(b, medidas))), blocos }));
}
type Unidade = ReturnType<typeof unidades>[number];
function deslocar(s: Secao, lista: Unidade[], eixo: 'x' | 'y', delta: (u: Unidade) => number): Secao {
  const mudancas = new Map<Bloco, Bloco>();
  for (const u of lista) {
    const d = delta(u);
    for (const b of u.blocos) {
      const m = b.moldura!;
      mudancas.set(b, { ...b, moldura: { ...m, [eixo]: arredondar(m[eixo] + d) } });
    }
  }
  return { ...s, blocos: s.blocos.map((b) => mudancas.get(b) ?? b) };
}
export function alinhar(
  p: Projeto,
  secao: string,
  ids: string[],
  como: 'esquerda' | 'centro' | 'direita' | 'topo' | 'meio' | 'base',
  medidas: Medidas,
) {
  return alterarSecao(p, secao, (s) => {
    const lista = unidades(s, ids, medidas),
      { largura, altura } = dimensoes(p.pagina);
    const { margemLateral: x, margemVertical: y } = p.pagina;
    const alvo = lista.length > 1 ? uniao(lista) : { x, y, largura: largura - 2 * x, altura: altura - 2 * y };
    const eixo = ['esquerda', 'centro', 'direita'].includes(como) ? 'x' : 'y',
      tamanho = eixo === 'x' ? 'largura' : 'altura';
    const k = { esquerda: 0, centro: 0.5, direita: 1, topo: 0, meio: 0.5, base: 1 }[como];
    return deslocar(s, lista, eixo, (u) => alvo[eixo] - u[eixo] + (alvo[tamanho] - u[tamanho]) * k);
  });
}
export function distribuir(p: Projeto, secao: string, ids: string[], eixo: 'x' | 'y', medidas: Medidas) {
  return alterarSecao(p, secao, (s) => {
    const lista = unidades(s, ids, medidas).sort((a, b) => a[eixo] - b[eixo]);
    if (lista.length < 3) return s;
    const total = uniao(lista),
      tamanho = eixo === 'x' ? 'largura' : 'altura';
    const espaco = (total[tamanho] - lista.reduce((n, u) => n + u[tamanho], 0)) / (lista.length - 1);
    let pos = total[eixo];
    return deslocar(s, lista, eixo, (u) => {
      const d = pos - u[eixo];
      pos += u[tamanho] + espaco;
      return d;
    });
  });
}
function selecionados(p: Projeto, ids: string[], f: (b: Bloco) => Bloco): Projeto {
  return {
    ...p,
    secoes: p.secoes.map((s) =>
      s.modo === 'livre' ? { ...s, blocos: s.blocos.map((b) => (ids.includes(b.id) ? f(b) : b)) } : s,
    ),
  };
}
export const agrupar = (p: Projeto, ids: string[], grupo: string) =>
  selecionados(p, ids, (b) => ({ ...b, grupo }));
export const desagrupar = (p: Projeto, ids: string[]) => selecionados(p, ids, ({ grupo, ...b }) => b);
export function mudarCamada(p: Projeto, ids: string[], para: 'frente' | 'tras') {
  const blocos = acharBloco(p, ids[0] ?? '')?.secao.blocos ?? [];
  const niveis = blocos.map((b) => b.camada ?? 0);
  const lista = blocos.filter((b) => ids.includes(b.id)).sort((a, b) => (a.camada ?? 0) - (b.camada ?? 0));
  const inicio = para === 'frente' ? Math.max(...niveis) + 1 : Math.min(...niveis) - lista.length;
  return selecionados(
    p,
    lista.map((b) => b.id),
    (b) => ({ ...b, camada: inicio + lista.indexOf(b) }),
  );
}
function rodar(p: Projeto, id: string, d: number) {
  const alvo = acharBloco(p, id);
  if (!alvo || !rodaR(alvo.bloco)) return { ...p };
  return alterarSecao(p, alvo.secao.id, (s) => {
    const blocos = s.blocos.slice(),
      i = alvo.indice;
    let j = i + d;
    while (blocos[j] && !rodaR(blocos[j]!)) j += d;
    if (blocos[j]) [blocos[i], blocos[j]] = [blocos[j]!, blocos[i]!];
    return { ...s, blocos };
  });
}
export const rodarAntes = (p: Projeto, id: string) => rodar(p, id, -1);
export const rodarDepois = (p: Projeto, id: string) => rodar(p, id, 1);
export function linhasDeLeitura(blocos: Bloco[]) {
  const linhas: { y: number; altura: number; blocos: Bloco[] }[] = [];
  for (const b of [...blocos].sort((a, b) => a.moldura!.y - b.moldura!.y)) {
    const m = b.moldura!,
      linha = linhas.at(-1);
    if (linha && m.y < linha.y + linha.altura / 2) {
      linha.blocos.push(b);
      linha.altura = Math.max(linha.altura, m.y + m.altura - linha.y);
    } else linhas.push({ y: m.y, altura: m.altura, blocos: [b] });
  }
  return linhas.map((l) => l.blocos.sort((a, b) => a.moldura!.x - b.moldura!.x));
}
export function ordenarPelaLeitura(p: Projeto, secao: string) {
  return alterarSecao(p, secao, (s) =>
    s.modo === 'livre' ? { ...s, blocos: linhasDeLeitura(s.blocos).flat() } : s,
  );
}
export type AvisoDeCorte = { bloco: string; secao: string; pagina: number; tipo: 'nao-cabe' | 'fora' };
export function avisosDeCorte(p: Projeto, alturasNaturais: Record<string, number>) {
  const avisos: AvisoDeCorte[] = [];
  for (const [i, s] of p.secoes.entries()) {
    if (s.modo !== 'livre') continue;
    const { largura, altura } = areaLivre(p.pagina, s);
    for (const b of s.blocos) {
      const m = b.moldura!,
        natural = alturasNaturais[b.id] ?? m.altura,
        h = m.alturaAutomatica ? natural : m.altura;
      const solido = soLivre(b.tipo) || b.tipo === 'imagem';
      const aviso = { bloco: b.id, secao: s.id, pagina: i + 1 };
      if (!solido && !m.alturaAutomatica && natural > h + 0.4) avisos.push({ ...aviso, tipo: 'nao-cabe' });
      else if (
        solido
          ? m.x >= largura || m.y >= altura || m.x + m.largura <= 0 || m.y + h <= 0
          : m.x < -0.5 || m.y < -0.5 || m.x + m.largura > largura + 0.5 || m.y + h > altura + 0.5
      )
        avisos.push({ ...aviso, tipo: 'fora' });
    }
  }
  return avisos;
}
export function trazerParaDentro(p: Projeto, id: string, medidas: Medidas) {
  const alvo = acharBloco(p, id);
  if (!alvo || alvo.bloco.travado) return { ...p };
  const area = areaLivre(p.pagina, alvo.secao);
  return selecionados(p, [id], (b) => {
    const m = medir(b, medidas),
      largura = Math.min(area.largura, m.largura);
    const limitar = (n: number, max: number) => arredondar(Math.max(0, Math.min(n, max)));
    return {
      ...b,
      moldura: {
        ...b.moldura!,
        largura,
        x: limitar(m.x, area.largura - largura),
        y: limitar(m.y, area.altura - m.altura),
      },
    };
  });
}

/** O cartão em que o bloco está: a última forma grande que fica atrás do começo dele. Vazio: direto na folha. */
export const cartaoDe = (s: Secao, b: Bloco) => s.blocos.slice(0, s.blocos.indexOf(b)).findLast((f) => { const m = f.moldura, t = b.moldura; return f.tipo === 'forma' && !!m && !!t && m.altura > 8 && m.x <= t.x && m.y <= t.y && m.x + m.largura > t.x && m.y + m.altura > t.y; })?.id ?? '';
