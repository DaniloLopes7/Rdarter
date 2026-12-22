// @vitest-environment jsdom
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { criarPdf } from '../../app/gerar-pdf';
import { limpar } from '../../app/filtro';
import { EXEMPLO_RELATORIO } from '../../nucleo/modelos';
import type { EventoDoPdf } from '../../nucleo/contrato';

const projeto = structuredClone(EXEMPLO_RELATORIO);
const html = '<p onclick="x()">Olá<script>perigo</script></p>';
projeto.secoes[0]!.blocos = [
  { tipo: 'texto', id:'t', html },
  { tipo: 'elemento', id:'e', modelo:'teste', copia:{ html, css:'' }, campos:{} },
  { tipo:'codigo', id:'c', r:'2 + 2' },
];

async function preparar(parar?:number) {
  const pasta = await mkdtemp(join(tmpdir(),'pdf-'));
  await mkdir(join(pasta,'.rdarter'));
  const destino = join(pasta,'atual.pdf');
  await writeFile(destino,'anterior');
  const eventos:EventoDoPdf[] = [];
  const imprimir = vi.fn(async (_html:string) => Buffer.from('/Type /Page\n/Type /Pages'));
  const executar = vi.fn(async () => '<p>ok</p>');
  const pdf = criarPdf({
    raiz:process.cwd(), elementos:async()=>[], limpar:async t=>limpar(t), imprimir,
    executar, autorizar:async()=>{}, tempoLimite:async()=>10,
    programas:async()=>({r:'Rscript',pandoc:'pandoc'}),
    emitir(e){ eventos.push(e); if (e.tipo === 'etapa' && e.etapa === parar) void pdf.cancelar(); },
    destinoPdf:async()=>destino, abrir:async()=>'', mostrar:()=>{},
  });
  return {pasta, destino, eventos, imprimir, executar, pdf};
}

it('prévia limpa texto e cópia e usa o último resultado sem iniciar processos',async()=>{
  const {pdf,pasta,executar,imprimir} = await preparar();
  const r = await pdf.previa(1,pasta,projeto,{c:{status:'ok',saida:['4'],avisos:[],erros:[],graficos:[]}});
  expect(r.ok).toBe(true);
  expect(executar).not.toHaveBeenCalled();
  const pagina = imprimir.mock.calls[0]![0];
  expect(pagina.match(/Olá/g)).toHaveLength(2);
  expect(pagina).not.toMatch(/onclick|perigo/);
  expect(pagina).toContain('class="resultado">4');
  expect(pagina).toContain('counter(page)');
});

it('PDF grava depois de passar pelas quatro etapas e limpa antes do knitr',async()=>{
  const {pdf,pasta,eventos,destino,executar} = await preparar();
  await pdf.executar(2,pasta,projeto);
  expect(eventos).toEqual([...[1,2,3,4].map(etapa=>({tipo:'etapa',etapa,pedido:2})),
    expect.objectContaining({tipo:'pronto',paginas:1})]);
  expect(executar).toHaveBeenCalledTimes(2);
  expect(await readFile(join(pasta,'.rdarter/documento.qmd'),'utf8')).not.toMatch(/onclick|perigo/);
  expect(await readFile(destino,'utf8')).toContain('/Page');
  expect((await pdf.abrir(join(pasta,'estranho.pdf'))).ok).toBe(false);
});

it.each([1,2,3,4])('cancelamento na etapa %i preserva o arquivo',async etapa=>{
  const {pdf,pasta,eventos,destino} = await preparar(etapa);
  await pdf.executar(3,pasta,projeto);
  expect(eventos.at(-1)).toEqual({tipo:'cancelado',pedido:3});
  expect(await readFile(destino,'utf8')).toBe('anterior');
});
