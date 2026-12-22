import type { Projeto, Bloco, ModoDePagina, Pagina, Secao } from './tipos';
import { acharBloco, soLivre } from './blocos';
import { contraste } from './cor';
import { alterarSecao, linhasDeLeitura, dimensoes, lugarParaNovo, arredondar, type Medidas } from './livre';
export type { Medidas };
type Destino = { secao: string; indice: number };
export function semMoldura({ moldura, travado, grupo, camada, escala, ...b }: Bloco): Bloco {
  return b;
}
export function acomodar(b: Bloco, s: Secao, pagina: Pagina): Bloco {
  if (s.modo === 'fluxo') return semMoldura(b);
  const { largura, ...livre } = b;
  if (livre.moldura) return livre;
  return {
    ...livre,
    moldura: lugarParaNovo(s, pagina, b, {}),
    camada: Math.max(0, ...s.blocos.map((q) => q.camada ?? 0)) + 1,
  };
}
export function inserirBloco(p: Projeto, b: Bloco, destino: Destino) {
  if (acharBloco(p, b.id)) return { ...p };
  return alterarSecao(p, destino.secao, (s) => {
    if (s.modo === 'fluxo' && soLivre(b.tipo)) return s;
    const blocos = s.blocos.slice();
    blocos.splice(Math.max(0, destino.indice), 0, acomodar(b, s, p.pagina));
    return { ...s, blocos };
  });
}
export function removerBlocos(p: Projeto, ids: string[]): Projeto {
  return {
    ...p,
    secoes: p.secoes.map((s) => ({ ...s, blocos: s.blocos.filter((b) => !ids.includes(b.id)) })),
  };
}
export function moverBloco(p: Projeto, id: string, destino: Destino) {
  const alvo = acharBloco(p, id),
    s = p.secoes.find((s) => s.id === destino.secao);
  if (!alvo || !s || (s.modo === 'fluxo' && soLivre(alvo.bloco.tipo))) return { ...p };
  return inserirBloco(removerBlocos(p, [id]), alvo.bloco, destino);
}
export function duplicarBloco(p: Projeto, id: string, novo: string) {
  const alvo = acharBloco(p, id);
  if (!alvo) return { ...p };
  const { grupo, travado, ...b } = structuredClone(alvo.bloco);
  const m = b.moldura;
  if (m) {
    m.x = arredondar(m.x + 5);
    m.y = arredondar(m.y + 5);
    b.camada = Math.max(...alvo.secao.blocos.map((q) => q.camada ?? 0)) + 1;
  }
  return inserirBloco(p, { ...b, id: novo }, { secao: alvo.secao.id, indice: alvo.indice + 1 });
}
export function trocarBloco(p: Projeto, id: string, f: (b: Bloco) => Bloco) {
  const alvo = acharBloco(p, id);
  return alvo
    ? alterarSecao(p, alvo.secao.id, (s) => ({ ...s, blocos: s.blocos.map((b) => (b.id === id ? f(b) : b)) }))
    : { ...p };
}
export function quebrarPagina(p: Projeto, depoisDe: string | null, secao: string, idNova: string): Projeto {
  if (p.secoes.some((s) => s.id === idNova)) return { ...p };
  return {
    ...p,
    secoes: p.secoes.flatMap((s): Secao[] => {
      if (s.id !== secao) return [s];
      const i = depoisDe === null ? s.blocos.length : s.blocos.findIndex((b) => b.id === depoisDe) + 1;
      if (s.modo === 'livre') return [s, { id: idNova, modo: 'fluxo', blocos: [] }];
      return [
        { ...s, blocos: s.blocos.slice(0, i) },
        { id: idNova, modo: 'fluxo', ...(s.fundo && { fundo: s.fundo }), blocos: s.blocos.slice(i) },
      ];
    }),
  };
}
export function juntarComAnterior(p: Projeto, secao: string): Projeto {
  const secoes = p.secoes.slice(),
    i = secoes.findIndex((s) => s.id === secao),
    a = secoes[i - 1],
    b = secoes[i];
  if (a?.modo === 'fluxo' && b?.modo === 'fluxo')
    secoes.splice(i - 1, 2, { ...a, blocos: [...a.blocos, ...b.blocos] });
  return { ...p, secoes };
}
export const excluirSecao = (p: Projeto, secao: string): Projeto => ({
  ...p,
  secoes: p.secoes.length > 1 ? p.secoes.filter((s) => s.id !== secao) : p.secoes.slice(),
});
export const adicionarSecao = (p: Projeto, modo: ModoDePagina, id: string): Projeto => ({
  ...p,
  secoes: p.secoes.some((s) => s.id === id) ? p.secoes.slice() : [...p.secoes, { modo, id, blocos: [] }],
});
export function paraLivre(p: Projeto, secao: string, medidas: Medidas): Projeto {
  const { altura } = dimensoes(p.pagina),
    v = p.pagina.margemVertical;
  return {
    ...p,
    secoes: p.secoes.flatMap((s) => {
      if (s.id !== secao || s.modo === 'livre') return [s];
      const fundo = s.fundo ? { fundo: s.fundo } : {};
      let atual: Secao = { id: secao, modo: 'livre', ...fundo, blocos: [] },
        topo = 0,
        anterior = -Infinity,
        n = 1;
      const paginas = [atual];
      for (const { largura, ...b } of s.blocos) {
        const m = Object.hasOwn(medidas, b.id) ? medidas[b.id] : undefined;
        if (!m) {
          atual.blocos.push(acomodar(b, atual, p.pagina));
          continue;
        }
        if (
          atual.blocos.length &&
          Math.abs(anterior - m.y) >= 1 &&
          m.y - topo + m.altura > altura - v + 0.5
        ) {
          topo = m.y - v;
          let id: string;
          do {
            id = secao + '-' + ++n;
          } while (p.secoes.some((s) => s.id === id));
          atual = { id, modo: 'livre', ...fundo, blocos: [] };
          paginas.push(atual);
        }
        anterior = m.y;
        atual.blocos.push({
          ...b,
          camada: atual.blocos.length + 1,
          moldura: {
            x: arredondar(m.x),
            y: arredondar(m.y - topo),
            largura: Math.max(5, Math.ceil(m.largura * 10) / 10),
            altura: arredondar(b.tipo === 'imagem' && m.altura < 5 ? 60 : Math.max(5, m.altura)),
            alturaAutomatica: b.tipo !== 'imagem',
          },
        });
      }
      return paginas;
    }),
  };
}
export function paraFluxo(p: Projeto, secao: string) {
  let formasRemovidas = 0;
  const projeto = alterarSecao(p, secao, (s) => {
    if (s.modo === 'fluxo') return s;
    const lista = s.blocos.filter((b) => !soLivre(b.tipo));
    formasRemovidas = s.blocos.length - lista.length;
    const codigos = lista.filter((b) => b.tipo === 'codigo');
    let i = 0;
    const blocos = linhasDeLeitura(lista).flatMap((linha) => {
      const meia =
        linha.length > 1 && linha.every((b) => b.moldura!.largura < dimensoes(p.pagina).largura * 0.6);
      return linha.map((b) => {
        const q = semMoldura(b.tipo === 'codigo' ? codigos[i++]! : b);
        if (meia) q.largura = 'meia';
        const e = q.estilo;
        if (e?.cor && !e.fundo && (!e.tema || e.tema === 'branco') && contraste(e.cor, '#fff') < 2.5) {
          q.estilo = { ...e };
          delete q.estilo.cor;
        }
        return q;
      });
    });
    return { id: s.id, modo: 'fluxo', ...(s.fundo && { fundo: s.fundo }), blocos };
  });
  return { projeto, formasRemovidas };
}
export function levarParaFluxo(p: Projeto, bloco: string, idNova: string) {
  const alvo = acharBloco(p, bloco);
  if (!alvo || soLivre(alvo.bloco.tipo) || alvo.secao.modo !== 'livre') return { ...p };
  const secoes = p.secoes.slice();
  let i = secoes.findIndex((s, j) => j > alvo.indiceDaSecao && s.modo === 'fluxo');
  if (i < 0) {
    i = alvo.indiceDaSecao + 1;
    if (secoes.some((s) => s.id === idNova)) return { ...p };
    secoes.splice(i, 0, { id: idNova, modo: 'fluxo', blocos: [] });
  }
  return moverBloco({ ...p, secoes }, bloco, { secao: secoes[i]!.id, indice: 0 });
}
export function trocarPapel(p: Projeto, pagina: Pagina): Projeto {
  const a = dimensoes(p.pagina),
    b = dimensoes(pagina);
  const x = (n: number) => arredondar((n * b.largura) / a.largura),
    y = (n: number) => arredondar((n * b.altura) / a.altura);
  return {
    ...p,
    pagina,
    secoes: p.secoes.map((s) =>
      s.modo === 'fluxo'
        ? s
        : {
            ...s,
            blocos: s.blocos.map((q) => {
              const m = q.moldura!,
                min = q.tipo === 'forma' ? 0.3 : 5;
              return {
                ...q,
                moldura: {
                  ...m,
                  x: x(m.x),
                  y: y(m.y),
                  largura: Math.max(min, x(m.largura)),
                  altura: Math.max(min, y(m.altura)),
                },
              };
            }),
          },
    ),
  };
}
