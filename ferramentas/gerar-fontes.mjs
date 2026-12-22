// Escreve editor/fontes.css a partir do catálogo em nucleo/fontes.ts: node ferramentas/gerar-fontes.mjs
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';

const { outputFiles } = await build({ entryPoints: ['nucleo/fontes.ts'], bundle: true, format: 'esm', write: false });
const { FONTES_DO_APP } = await import('data:text/javascript,' + encodeURIComponent(outputFiles[0].text));
const importes = [], regras = [];
for (const f of FONTES_DO_APP) for (const [estilo, pesos] of [['normal', f.pesos], ['italic', f.italico]]) for (const peso of pesos) {
  if (f.pacote) importes.push(`@import '@fontsource/${f.pacote}/latin-${peso}${estilo === 'italic' ? '-italic' : ''}.css';`);
  else regras.push(`@font-face { font-family: '${f.nome}'; font-style: ${estilo}; font-weight: ${peso}; font-display: swap; src: url('../estilos/fontes/${f.arquivo}-${peso}-${estilo}.woff2') format('woff2'); }`);
}
writeFileSync('editor/fontes.css', `/* Gerado por ferramentas/gerar-fontes.mjs a partir de nucleo/fontes.ts. Não edite à mão.
   Só o alfabeto latino: cobre o português e evita centenas de arquivos no instalador. */
${importes.join('\n')}
/* A interface também mostra nomes de arquivos de outras línguas. */
${[400, 500, 600].map(p => `@import '@fontsource/inter/latin-ext-${p}.css';`).join('\n')}
${regras.join('\n')}
`);
