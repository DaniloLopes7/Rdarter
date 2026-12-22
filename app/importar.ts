import { randomUUID } from 'node:crypto';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { basename, dirname, extname } from 'node:path';
import { todosOsBlocos } from '../nucleo/blocos';
import { importarPandoc, importarR, prepararMarkdown } from '../nucleo/importar';
import type { Projeto } from '../nucleo/tipos';
import { objeto } from '../nucleo/validar';
import { programas } from './ambiente';
import { caminhoSeguro, Falha, gravar } from './disco';
import { executar } from './processos';
import { tipoImagem } from './protocolo';

const MB = 1024 * 1024;

// Os blocos exportados pelo RDarter são HTML cru. O leitor HTML do Pandoc
// devolve a mesma árvore de texto e tabelas que o leitor Markdown.
async function converterHtml(arvore: unknown, ler: (entrada: string) => Promise<unknown>) {
  const trechos: { no: Record<string, unknown>; html: string }[] = [];
  function buscar(v: unknown) {
    if (Array.isArray(v)) v.forEach(buscar);
    else if (objeto(v)) {
      if (
        v.t === 'RawBlock' &&
        Array.isArray(v.c) &&
        v.c[0] === 'html' &&
        /^<(?:h[1-6]|p|table|ul|ol|figure)\b/i.test(String(v.c[1]))
      )
        trechos.push({ no: v, html: String(v.c[1]) });
      else buscar(v.c);
    }
  }
  if (objeto(arvore)) buscar(arvore.blocks);
  if (!trechos.length) return;
  const chave = randomUUID();
  const resultado = await ler(
    trechos.map((c, i) => '<div id="' + chave + i + '">' + c.html + '</div>').join('\n'),
  );
  if (!objeto(resultado) || !Array.isArray(resultado.blocks)) return;
  for (const bloco of resultado.blocks) {
    if (!objeto(bloco) || bloco.t !== 'Div' || !Array.isArray(bloco.c)) continue;
    const id = String(bloco.c[0][0]);
    if (!id.startsWith(chave)) continue;
    const alvo = trechos[Number(id.slice(chave.length))];
    if (alvo) {
      alvo.no.t = 'HtmlConvertido';
      alvo.no.c = bloco.c[1];
    }
  }
}

export async function lerDocumento(arquivo: string, nome = arquivo) {
  const tamanho = await stat(arquivo);
  if (!tamanho.isFile() || tamanho.size > 5 * MB) throw new Falha('Escolha um arquivo de até 5 MB.');
  const dados = await readFile(arquivo);
  if (dados.length > 5 * MB) throw new Falha('Escolha um arquivo de até 5 MB.');
  let texto: string;
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(dados);
  } catch {
    texto = new TextDecoder('windows-1252').decode(dados);
  }
  texto = texto.replace(/\r\n?/g, '\n');
  const extensao = extname(nome),
    titulo = basename(nome, extensao);
  if (extensao.toLowerCase() === '.r') return importarR(texto, titulo);
  const { pandoc } = await programas();
  if (!pandoc) throw new Falha('Não encontrei o Pandoc. Instale o Pandoc para abrir arquivos .Rmd e .qmd.');
  const preparado = prepararMarkdown(texto, randomUUID());
  async function ler(entrada: string, formato: string): Promise<unknown> {
    return JSON.parse(
      await executar(pandoc!, ['--sandbox', '-f', formato, '-t', 'json'], { entrada, limiteMs: 15000 }),
    );
  }
  try {
    const arvore = await ler(preparado.texto, 'markdown-markdown_in_html_blocks');
    await converterHtml(arvore, (entrada) => ler(entrada, 'html'));
    return importarPandoc(arvore, titulo, preparado.trechos);
  } catch (e) {
    throw new Falha(
      'Não consegui ler o documento. Confira o cabeçalho e a formatação do arquivo.',
      undefined,
      String(e),
    );
  }
}

export async function copiarRecursos(origem: string, destino: string, projeto: Projeto, avisos: string[]) {
  const arquivos = new Map<string, boolean>();
  const ausentes = new Set<string>();
  for (const b of todosOsBlocos(projeto)) {
    if (b.tipo === 'imagem') arquivos.set(b.arquivo, true);
    if (b.tipo === 'codigo') {
      for (const m of b.r.matchAll(/#[^\n]*|"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g)) {
        const nome = (m[1] ?? m[2])?.replaceAll('\\\\', '/').replace(/^(?:\.\/)+/, '');
        if (!nome || arquivos.has(nome)) continue;
        const leitura = /\b(?:read[.\w]*|load|scan|fread)\s*\(\s*(?:file\s*=\s*)?$/i.test(
          b.r.slice(Math.max(0, m.index - 80), m.index),
        );
        if (
          leitura ||
          /\.(csv2?|tsv|txt|dat|rds|rda|rdata|xlsx?|ods|json|xml|parquet|feather|sav|dta|sas7bdat|db|sqlite3?|gz|zip|fst|arrow|tab|ndjson|jsonl|sas7bcat|por|spss|shp|geojson|bz2|xz)$/i.test(
            nome,
          )
        )
          arquivos.set(nome, false);
      }
    }
  }
  let restante = 200 * MB;
  for (const [nome, imagem] of arquivos) {
    const relativo = nome.replace(/^(?:\.\/)+/, '');
    let dados: Buffer;
    try {
      if (relativo.split(/[/\\]/).some((p) => p.startsWith('.') || /^projeto\.json$/i.test(p))) throw Error();
      const de = await caminhoSeguro(origem, relativo);
      const info = await stat(de);
      if (!info.isFile() || info.size > restante) throw Error();
      dados = await readFile(de);
      if (dados.length > restante) throw Error();
      if (imagem) tipoImagem(dados);
    } catch {
      if (imagem) ausentes.add(nome);
      avisos.push('Não copiei “' + nome + '”. Confira o caminho, o formato e o limite total de 200 MB.');
      continue;
    }
    const para = await caminhoSeguro(destino, relativo);
    await mkdir(dirname(para), { recursive: true });
    await gravar(para, dados);
    restante -= dados.length;
  }
  for (const bloco of todosOsBlocos(projeto)) {
    if (bloco.tipo === 'imagem' && ausentes.has(bloco.arquivo)) bloco.arquivo = '';
  }
}
