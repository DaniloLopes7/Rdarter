import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { acertarWord, arvoreParaWord } from '../../app/para-word';
import { escreverZip, lerZip } from '../../app/zip';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import type { Projeto } from '../../nucleo/tipos';

it('o zip volta igual, com acento no nome e arquivo vazio', () => {
  const m = new Map([['word/á.xml', Buffer.from('ação '.repeat(500))], ['vazio', Buffer.alloc(0)]]);
  expect(lerZip(escreverZip(m))).toEqual(m);
});
const projeto = (...modos: ('fluxo' | 'livre')[]): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo: 'T', pagina: PAGINA_PADRAO, secoes: modos.map((modo, i) => ({ id: 's' + i, modo, blocos: [] })) });
const div = (classe: string, ...blocos: unknown[]) => ({ t: 'Div', c: [['', classe.split(' '), []], blocos] });
const para = { t: 'Para', c: [{ t: 'Str', c: 'Olá' }] };
it('página livre e elemento viram figura, e o texto continua texto', () => {
  const r = arvoreParaWord({ blocks: [div('pagina livre', div('moldura', para)), div('pagina fluxo', div('bloco texto', para), div('bloco elemento', para))] },
    projeto('livre', 'fluxo'), [{ arquivo: '/l.png', larguraMm: 210, alturaMm: 297 }], [{ arquivo: '/e.png', larguraMm: 348, alturaMm: 100 }]);
  const texto = JSON.stringify(r);
  expect(texto).toContain('["/l.png",""]');
  expect(texto).toContain('["width","21.00cm"],["height","29.40cm"]');
  expect(texto).toContain('["width","17.40cm"],["height","5.00cm"]');
  expect(texto.match(/Olá/g)).toHaveLength(1);
  expect(texto.match(/w:sectPr>/g)).toHaveLength(2);
});
const pandoc = ['recursos/pandoc/linux/pandoc', '/usr/bin/pandoc'].find(existsSync);
it.skipIf(!pandoc)('a última seção do .docx de verdade fica com o papel do documento', () => {
  const docx = execFileSync(pandoc!, ['-f', 'html', '-t', 'docx', '-o', '-'], { input: '<p>Olá</p>' });
  const xml = lerZip(acertarWord(docx, { ...projeto('fluxo'), pagina: { ...PAGINA_PADRAO, tamanho: 'A5' } })).get('word/document.xml')!.toString();
  expect(xml.match(/<w:sectPr/g)).toHaveLength(1);
  expect(xml).toContain('w:w="8391" w:h="11906"');
  expect(xml).toContain('Olá');
});
