import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { expect, test } from './apoio/base';

const TAMANHOS = { 1024: 640, 1200: 800, 1440: 930 } as const;
type Largura = keyof typeof TAMANHOS;
interface Limite { limites: Record<Largura, number>; motivo?: string }

/**
 * Diferença aceita, em % dos pontos da tela: o valor medido hoje, com uma folga pequena. Acima de 1%, o motivo é obrigatório.
 * A tolerância por ponto é 0,04: com 0,1, trocar a cor do fundo da janela por um tom vizinho passava sem ser visto.
 */
// Projetos em 1440 px varia de uma execução para outra: o arredondamento das miniaturas não é sempre o mesmo.
const TELAS: Record<string, Limite> = {
  Inicio: { limites: { 1024: 0.13, 1200: 0.1, 1440: 0.1 } },
  Projetos: { limites: { 1024: 20.5, 1200: 12.2, 1440: 14.6 }, motivo: 'Os modelos ganharam três grupos, e o cartão mostra a página inteira; o que vem abaixo desce. Em 1024 px o protótipo quebra o título do destaque letra a letra; o app o mantém inteiro, e tudo o que vem abaixo muda de altura. Em 1200 px sobram diferenças de arredondamento nas miniaturas.' },
  Main: { limites: { 1024: 0.05, 1200: 0.07, 1440: 0.07 } },
  CorrigirErro: { limites: { 1024: 0.05, 1200: 0.05, 1440: 0.05 } },
  PaginaLivre: { limites: { 1024: 0.9, 1200: 0.45, 1440: 0.45 } },
  Elementos: { limites: { 1024: 0.1, 1200: 0.1, 1440: 0.1 } },
  CriarElemento: { limites: { 1024: 0.15, 1200: 0.13, 1440: 0.18 } },
  CorGradiente: { limites: { 1024: 0.14, 1200: 0.1, 1440: 0.15 } },
  PreviaPDF: { limites: { 1024: 8.5, 1200: 10.3, 1440: 2.7 }, motivo: 'A folha encolhe para caber na janela e é o PDF de verdade, desenhado pelo PDF.js; o painel ganhou a seção Exportar. O protótipo mostra uma imitação em tamanho fixo.' },
  GerarPDF: { limites: { 1024: 2.7, 1200: 4, 1440: 1.8 }, motivo: 'O fundo é a tela Prévia, com as diferenças dela, e a janela ganhou os botões Abrir PDF e Mostrar na pasta.' },
  Configuracoes: { limites: { 1024: 0.55, 1200: 0.55, 1440: 0.4 } },
};
/** O protótipo mostra a janela como um cartão e a logo mais baixa. O app mudou os dois a pedido, e a comparação os põe de volta. */
const MOLDURA = '.rd-fora { padding: 8px; background: #e2e4e8 } .rd-janela { border: 4px solid #fff; border-radius: 24px } .rd-cabecalho--marca > img, .rd-inicio__marca > img { transform: none !important }';
for (const [tela, { limites, motivo }] of Object.entries(TELAS)) {
  for (const largura of [1024, 1200, 1440] as const) {
    test(`${tela} em ${largura} px`, async ({ app, page }, info) => {
      const limite = limites[largura], height = TAMANHOS[largura];
      if (limite > 1) expect(motivo, 'limite acima de 1% precisa de motivo').toBeTruthy();
      await page.setViewportSize({ width: largura, height });
      await app.abrir(tela);
      await page.addStyleTag({ content: MOLDURA });
      await page.waitForLoadState('networkidle');
      const imagem = await page.screenshot({ caret: 'hide' }), atual = PNG.sync.read(imagem);
      const referencia = PNG.sync.read(await readFile(join(import.meta.dirname, '../referencia', `${tela}-${largura}.png`)));
      expect([atual.width, atual.height]).toEqual([referencia.width, referencia.height]);
      const diferenca = new PNG({ width: largura, height });
      const pontos = pixelmatch(referencia.data, atual.data, diferenca.data, largura, height, { threshold: 0.04 }), porcento = pontos / (largura * height) * 100;
      if (process.env.RDARTER_MEDIR) console.log(`MEDIDA ${tela} ${largura} ${porcento.toFixed(3)}`);
      if (porcento > limite) {
        await info.attach('atual', { body: imagem, contentType: 'image/png' });
        await info.attach('diferença', { body: PNG.sync.write(diferenca), contentType: 'image/png' });
      }
      expect(porcento, `${porcento.toFixed(2)}% dos pontos mudaram`).toBeLessThanOrEqual(limite);
    });
  }
}
