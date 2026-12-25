import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fundoDoTexto } from '../../nucleo/recolorir';
import { imagensDoApp } from '../../nucleo/imagens-do-app';
import { MODELOS_NOVOS } from '../../nucleo/modelos/novos';
import { todosOsBlocos } from '../../nucleo/blocos';
import { FONTES_DO_APP } from '../../nucleo/fontes';
import { validarProjeto } from '../../nucleo/validar';
import { contraste } from '../../nucleo/cor';

const PASTA = join(import.meta.dirname, '../../recursos/modelos'), FONTES = new Set(FONTES_DO_APP.map((f) => f.nome));

/** Cor atrás do texto: a forma ou o gráfico mais de cima que passa pelo começo dele. Sobre foto, não há uma cor só. */
it('as chaves não se repetem', () => {
  expect(new Set(MODELOS_NOVOS.map((m) => m.chave)).size).toBe(MODELOS_NOVOS.length);
  expect(new Set(MODELOS_NOVOS.map((m) => m.nome)).size).toBe(MODELOS_NOVOS.length);
});
it('as imagens são leves e todas são usadas', () => {
  const arquivos = readdirSync(PASTA).filter((n) => n.endsWith('.jpg')), pesos = arquivos.map((n) => statSync(join(PASTA, n)).size);
  for (const [i, n] of arquivos.entries()) expect(pesos[i], n).toBeLessThanOrEqual(350 * 1024);
  expect(pesos.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(12 * 1024 * 1024);
  const usadas = new Set(MODELOS_NOVOS.flatMap((m) => imagensDoApp(m.criar())));
  expect(arquivos.filter((n) => !usadas.has(n.slice(0, -4)))).toEqual([]);
});
it('toda imagem tem a origem escrita, para ninguém usar o que não pode', () => {
  const origem = readFileSync(join(PASTA, 'ORIGEM.md'), 'utf8');
  expect(readdirSync(PASTA).filter((n) => !n.endsWith('.md') && !origem.includes('`' + n + '`'))).toEqual([]);
});
describe.each(MODELOS_NOVOS.map((m) => [m.chave, m] as const))('%s', (_, m) => {
  const p = m.criar(), blocos = todosOsBlocos(p);
  it('é válido, sem reparo, e cada criação é nova', () => {
    expect(validarProjeto(p)).toMatchObject({ ok: true, avisos: [] });
    expect(m.criar()).not.toBe(p);
    expect(p.secoes).toHaveLength(m.paginas.length);
    for (const s of p.secoes) expect(s.modo).toBe('livre');
  });
  it('a descrição cabe no cartão e as cores são exatas', () => {
    expect(m.descricao.length).toBeLessThanOrEqual(48);
    expect(m.para.length).toBeLessThanOrEqual(80);
    for (const c of Object.values(m.cores)) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('as imagens existem e têm descrição', () => {
    for (const n of imagensDoApp(p)) expect(existsSync(join(PASTA, n + '.jpg')), n).toBe(true);
    for (const b of blocos) if (b.tipo === 'imagem') { expect(b.arquivo).toMatch(/^imagens\/app-/); expect(b.descricao?.length).toBeGreaterThan(5); }
  });
  it('cada gráfico mostra os dados antes do desenho', () => {
    const codigos = blocos.filter((b) => b.tipo === 'codigo');
    expect(codigos.length).toBeGreaterThan(0);
    for (const b of codigos) {
      const [dados, desenho] = b.r.split('\n# desenho\n');
      expect(desenho, b.r.slice(0, 60)).toBeTruthy();
      for (const l of dados!.split('\n')) expect(l).toMatch(/^[a-z_][a-z0-9_]* <- \S/);
      expect(b.r).not.toMatch(/library\(|https?:/);
    }
  });
  it('nada sai da folha, e as fontes vêm com o app', () => {
    const w = p.pagina.orientacao === 'paisagem' ? 297 : 210, h = 507 - w;
    for (const b of blocos) {
      const c = b.moldura!;
      expect(c.x, b.id).toBeGreaterThanOrEqual(0); expect(c.x + c.largura, b.id).toBeLessThanOrEqual(w + 0.01);
      expect(c.y, b.id).toBeGreaterThanOrEqual(0); expect(c.y + (c.alturaAutomatica ? 0 : c.altura), b.id).toBeLessThanOrEqual(h + 0.01);
      if (b.estilo?.fonte) expect(FONTES, b.estilo.fonte).toContain(b.estilo.fonte);
    }
  });
  it('todo texto se lê sobre o fundo', () => {
    const fracos: string[] = [];
    for (const s of p.secoes) for (const b of s.blocos) {
      if ((b.tipo !== 'texto' && b.tipo !== 'tabela') || !b.estilo?.cor) continue;
      const fundo = fundoDoTexto(b, s.blocos), razao = fundo ? contraste(b.estilo.cor, fundo) : 21;
      if (razao < ((b.estilo.tamanho ?? 16) >= 24 ? 3 : 4.5)) fracos.push(`${s.id} ${b.estilo.cor} em ${fundo}: ${razao.toFixed(1)} ${b.tipo === 'texto' ? b.html.slice(3, 40) : 'tabela'}`);
    }
    expect(fracos).toEqual([]);
  });
  it('não tem número com cara de cortado', () => {
    for (const b of blocos) if (b.tipo === 'tabela') for (const c of b.linhas.flat()) expect(c).not.toMatch(/\d\.\d{1,2}(?!\d)/);
  });
});
