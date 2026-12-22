import { defineConfig } from '@playwright/test';

const PORTA = Number(process.env['RDARTER_PORTA_DE_TESTE'] ?? 5199);

export default defineConfig({
  testDir: 'testes/interface',
  outputDir: 'dist/testes',
  // O computador de quem testa tem pouca memória: nunca mais de 4 navegadores ao mesmo tempo.
  workers: 4,
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['./testes/interface/apoio/pulados.ts']],
  use: {
    baseURL: `http://127.0.0.1:${PORTA}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 930 },
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    contextOptions: { reducedMotion: 'reduce' },
    actionTimeout: 5_000,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'navegador', testIgnore: ['app/**', 'desempenho.spec.ts'] },
    // Mede tempo: um por vez, e depois dos outros, para não medir a carga deles.
    { name: 'desempenho', testMatch: 'desempenho.spec.ts', workers: 1, fullyParallel: false },
    // Cada teste abre o Electron e o R de verdade.
    { name: 'app', testMatch: 'app/**/*.spec.ts', workers: 1, fullyParallel: false, timeout: 90_000 },
  ],
  webServer: {
    command: 'node testes/interface/apoio/servidor.mjs',
    url: `http://127.0.0.1:${PORTA}/index.html`,
    env: { RDARTER_PORTA_DE_TESTE: String(PORTA) },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
