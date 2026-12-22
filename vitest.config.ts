import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['testes/**/*.{test,spec}.ts'],
    exclude: ['testes/interface/**', 'testes/visual/**'],
    fsModuleCache: false,
  },
});
