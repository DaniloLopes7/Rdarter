import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { servirEditor } from '../../app/protocolo';

const RAIZ = join(import.meta.dirname, '../..');
let pasta: string;
beforeAll(async () => { pasta = await mkdtemp(join(tmpdir(), 'rdarter-protocolo-')); });
afterAll(() => rm(pasta, { recursive: true, force: true }));

it('o app entrega todo tipo de imagem e fonte que a interface usa', async () => {
  const arquivos = (await Promise.all(['editor', 'estilos'].map((p) => readdir(join(RAIZ, p), { recursive: true })))).flat();
  const tipos = [...new Set(arquivos.map((a) => extname(a)))].filter((t) => /^\.(png|jpe?g|webp|svg|gif|woff2?)$/.test(t));
  expect(tipos).toContain('.webp');
  for (const t of tipos) {
    await writeFile(join(pasta, 'a' + t), 'x');
    const r = await servirEditor(`rdarter://editor/a${t}`, pasta);
    expect([t, r.status]).toEqual([t, 200]);
    expect(r.headers.get('Content-Type')).toMatch(/^(image|font)\//);
  }
});
it('o que não é da interface continua barrado', async () => {
  await writeFile(join(pasta, 'a.txt'), 'x');
  expect((await servirEditor('rdarter://editor/a.txt', pasta)).status).toBe(404);
  expect((await servirEditor('rdarter://editor/%2e%2e/%2e%2e/etc/passwd', pasta)).status).toBe(404);
});
