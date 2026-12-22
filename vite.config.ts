import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const raiz = fileURLToPath(new URL('.', import.meta.url));

/** O recarregamento automático do Vite embute um script na página. A política vale em tudo o que é construído. */
const semPoliticaNoDesenvolvimento: Plugin = {
  name: 'rdarter-politica',
  apply: 'serve',
  transformIndexHtml: { order: 'pre', handler: html => html.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '') },
};

export default defineConfig({
  root: raiz,
  base: './',
  publicDir: false,
  plugins: [react(), semPoliticaNoDesenvolvimento],
  build: {
    outDir: 'dist/editor',
    emptyOutDir: true,
    // Electron 45 e Chrome atual: não há navegador antigo para atender.
    target: 'chrome140',
    modulePreload: { polyfill: false },
    // Fonte embutida como data: atrasa a primeira pintura e pesa em toda tela.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
  server: { port: 5173, strictPort: false, watch: { ignored: ['**/.worktrees/**', '**/dist/**', '**/testes/**'] } },
});
