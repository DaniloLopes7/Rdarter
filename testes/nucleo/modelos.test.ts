import { it, expect } from 'vitest';
import { MODELOS, ELEMENTOS_DO_APP, EXEMPLO_PAINEL, EXEMPLO_RELATORIO } from '../../nucleo/modelos';
import { validarProjeto, validarElemento } from '../../nucleo/validar';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PNG } from 'pngjs';
import type { Bloco } from '../../nucleo/tipos';
import { dimensoes } from '../../nucleo/geometria';
import { medidaDoGrafico } from '../../nucleo/json-para-qmd';
import { contraste } from '../../nucleo/cor';
import indice from '../../editor/projetos/graficos/indice.json';
const arquivos: Record<string, string> = indice;
/** Cor mais comum do gráfico atrás do texto. Nos modelos com arte em R, é ela o fundo, e não a forma de baixo. */
function corDoGrafico(arquivo: string, grafico: Bloco, texto: Bloco) {
  const png = PNG.sync.read(readFileSync('editor/projetos/graficos/' + arquivo)), g = grafico.moldura!, m = texto.moldura!;
  const kx = png.width / g.largura, ky = png.height / g.altura, vezes = new Map<string, number>();
  for (let y = Math.floor((m.y - g.y) * ky); y < Math.min(png.height, (m.y + m.altura - g.y) * ky); y++)
    for (let x = Math.floor((m.x - g.x) * kx); x < Math.min(png.width, (m.x + m.largura - g.x) * kx); x++) {
      const cor = '#' + png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3).toString('hex');
      vezes.set(cor, (vezes.get(cor) ?? 0) + 1);
    }
  return [...vezes].sort((a, b) => b[1] - a[1])[0]![0];
}
it('modelos independentes e exemplos válidos', () => {
  expect(MODELOS).toHaveLength(18);
  expect(ELEMENTOS_DO_APP).toHaveLength(5);
  for (const e of ELEMENTOS_DO_APP) expect(validarElemento(e).ok).toBe(true);
  for (const p of [...MODELOS.map((m) => m.criar()), EXEMPLO_PAINEL, EXEMPLO_RELATORIO])
    expect(validarProjeto(p).ok).toBe(true);
  expect(EXEMPLO_PAINEL.secoes[0]?.blocos.find((b) => b.id === 'd9')?.moldura).toMatchObject({
    x: 18,
    y: 113,
    largura: 112,
    altura: 78,
  });
});
it('“Em branco” é uma folha vazia, sem título nem rodapé', () => {
  const p = MODELOS.find((m) => m.chave === 'branco')!.criar();
  expect(p.secoes).toEqual([{ id: 'q0', modo: 'fluxo', blocos: [] }]);
  expect(Object.values(p.pagina.rodape)).toEqual([false, false, false]);
});
it('cada criação isola página, estilos e cópias', () => {
  const modelo = MODELOS.find((m) => m.chave === 'relatorio')!;
  const a = modelo.criar(),
    b = modelo.criar();
  a.pagina.rodape.numero = false;
  const primeiro = a.secoes[0]!.blocos[0]!;
  if (primeiro.tipo === 'elemento') primeiro.copia!.html = 'alterado';
  expect(b).toEqual(modelo.criar());
  expect(a).not.toEqual(b);
});
it('nos exemplos, a coluna Vendas fica à direita, como na tela', () => {
  for (const p of [EXEMPLO_RELATORIO, EXEMPLO_PAINEL]) {
    const tabelas = p.secoes.flatMap((s) => s.blocos).filter((b) => b.tipo === 'tabela');
    expect(tabelas.map((b) => b.alinhamentos)).toEqual([['left', 'right', 'left']]);
  }
});

it.each(MODELOS)('$nome tem ids únicos e cabe no papel', (modelo) => {
  const p = modelo.criar();
  expect(validarProjeto(p)).toMatchObject({ ok: true, avisos: [] });
  const ids = new Set<string>();
  const { largura, altura } = dimensoes(p.pagina);
  for (const s of p.secoes) {
    let fundo = '#ffffff';
    for (const b of s.blocos) {
      expect(ids.has(b.id)).toBe(false);
      ids.add(b.id);
      if (s.modo === 'fluxo') continue;
      const m = b.moldura!;
      expect(Math.min(m.x, m.y)).toBeGreaterThanOrEqual(0);
      expect(m.x + m.largura).toBeLessThanOrEqual(largura);
      expect(m.y + m.altura).toBeLessThanOrEqual(altura - (s.rodape === false ? 0 : p.pagina.margemVertical));
      if (b.tipo === 'forma' && m.altura === altura) expect(s.rodape).toBe(false);
      if (b.tipo === 'forma' && m.x === 0 && m.y === 0 && m.altura === altura) fundo = b.estilo!.fundo!;
      if (b.tipo === 'texto' && b.estilo?.cor) {
        const base = s.blocos
          .slice(0, s.blocos.indexOf(b))
          .findLast(
            (a) =>
              (a.tipo === 'forma' || Object.hasOwn(arquivos, modelo.chave + '-' + a.id)) &&
              a.moldura!.x <= m.x &&
              a.moldura!.y <= m.y &&
              a.moldura!.x + a.moldura!.largura >= m.x + m.largura &&
              a.moldura!.y + a.moldura!.altura >= m.y + m.altura,
          );
        const atras = base?.tipo === 'codigo' ? corDoGrafico(arquivos[modelo.chave + '-' + base.id]!, base, b) : (base?.estilo?.fundo ?? fundo);
        expect(contraste(b.estilo.cor, atras), `contraste de ${b.html}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

it('os PNGs conferem com o código, as dependências e o tamanho do gráfico', () => {
  const pasta = 'editor/projetos/graficos/';
  const imagens: Record<string, string> = {};
  let total = 0;
  for (const m of MODELOS) {
    const p = m.criar(),
      soma = createHash('sha256');
    for (const b of p.secoes.flatMap((s) => s.blocos))
      if (b.tipo === 'codigo') {
        soma.update(JSON.stringify([b.r, ...medidaDoGrafico(b, p.pagina)]));
        const chave = m.chave + '-' + b.id;
        if (!Object.hasOwn(indice, chave)) continue;
        const nome = chave + '-' + soma.copy().digest('hex').slice(0, 16) + '.png';
        imagens[chave] = nome;
        const tamanho = statSync(pasta + nome).size;
        expect(tamanho).toBeGreaterThan(0);
        expect(tamanho).toBeLessThanOrEqual(60000);
        total += tamanho;
      }
  }
  expect(imagens).toEqual(indice);
  expect(
    readdirSync(pasta)
      .filter((n) => n.endsWith('.png'))
      .sort(),
  ).toEqual(Object.values(imagens).sort());
  expect(total).toBeLessThanOrEqual(600000);
});
