import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

/** Teste pulado ou com falha esperada não pode passar despercebido: repete a lista, com o motivo, no fim. */
export default class Pulados implements Reporter {
  private readonly pulados: string[] = [];
  private readonly esperados: string[] = [];

  onTestEnd(t: TestCase, r: TestResult) {
    const motivo = [...t.annotations, ...r.annotations].find(a => a.description && (a.type === 'skip' || a.type === 'fail'))?.description ?? 'sem motivo escrito';
    const linha = `${t.titlePath().slice(2).join(' > ')}: ${motivo}`;
    if (r.status === 'skipped') this.pulados.push(linha);
    else if (t.expectedStatus === 'failed' && r.status === 'failed') this.esperados.push(linha);
  }
  onEnd(_: FullResult) {
    if (this.pulados.length) console.log(`\nATENÇÃO: ${this.pulados.length} teste(s) NÃO RODARAM:\n  ${this.pulados.join('\n  ')}`);
    if (this.esperados.length) console.log(`\nDefeitos conhecidos (falha esperada): ${this.esperados.length}\n  ${this.esperados.join('\n  ')}`);
  }
}
