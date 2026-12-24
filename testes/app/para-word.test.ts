import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { acertarWord, arvoreParaWord, marcarFiguras } from '../../app/para-word';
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
    projeto('livre', 'fluxo'), [{ arquivo: '/l.png', larguraMm: 210, alturaMm: 297 }], [[{ arquivo: '/e.png', larguraMm: 348, alturaMm: 100 }]]);
  const texto = JSON.stringify(r);
  expect(texto).toContain('["/l.png",""]');
  expect(texto).toContain('["width","21.00cm"],["height","29.40cm"]');
  expect(texto).toContain('["width","17.40cm"],["height","5.00cm"]');
  expect(texto.match(/Olá/g)).toHaveLength(1);
  expect(texto.match(/w:sectPr>/g)).toHaveLength(2);
});
it('um elemento mais alto que a folha leva todas as fatias, e as do seguinte continuam dele', () => {
  const corpo = '<div class="pagina livre"><div class="bloco elemento">x</div></div><div class="pagina fluxo"><div class="bloco codigo com-caixa">a</div><div class="bloco elemento meia">b</div><div class="bloco codigo">c</div><p class="desenho figura">d</p></div>';
  const m = marcarFiguras(corpo, 174, 257), folha = (arquivo: string, i: number) => ({ arquivo, larguraMm: 174, alturaMm: 100, folhaMm: 245 + i + 0.1 });
  expect(m.quantas).toBe(3);
  expect(m.corpo.match(/rd-folha-\d/g)).toEqual(['rd-folha-0', 'rd-folha-1', 'rd-folha-2']);
  expect(m.corpo).toContain('class="bloco elemento rd-folha-1 meia"');
  const nomes = (r: { arquivo: string }[][]) => r.map(f => f.map(x => x.arquivo).join());
  expect(nomes(m.juntar([folha('a1', 0), folha('a2', 0), folha('a3', 0), folha('b1', 1), folha('d1', 2)]))).toEqual(['a1,a2,a3', 'b1', 'd1']);
  // Um elemento vazio não ocupa folha: o seguinte não toma o lugar dele.
  expect(nomes(m.juntar([folha('a1', 0), folha('d1', 2)]))).toEqual(['a1', '', 'd1']);
  const r = JSON.stringify(arvoreParaWord({ blocks: [div('pagina fluxo', div('bloco codigo com-caixa', para), div('bloco elemento', para))] }, projeto('fluxo'), [], [['1', '2'], ['3']].map(l => l.map(n => ({ arquivo: `/${n}.png`, larguraMm: 174, alturaMm: 200 })))));
  expect(r.match(/\/\d\.png/g)).toEqual(['/1.png', '/2.png', '/3.png']);
});
const pandoc = ['recursos/pandoc/linux/pandoc', '/usr/bin/pandoc'].find(existsSync);
it.skipIf(!pandoc)('a última seção do .docx de verdade fica com o papel do documento', () => {
  const docx = execFileSync(pandoc!, ['-f', 'html', '-t', 'docx', '-o', '-'], { input: '<p>Olá</p>' });
  const xml = lerZip(acertarWord(docx, { ...projeto('fluxo'), pagina: { ...PAGINA_PADRAO, tamanho: 'A5' } })).get('word/document.xml')!.toString();
  expect(xml.match(/<w:sectPr/g)).toHaveLength(1);
  expect(xml).toContain('w:w="8391" w:h="11906"');
  expect(xml).toContain('Olá');
});
