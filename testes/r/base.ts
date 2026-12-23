import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { localizarR, localizarPandoc } from '../../app/ambiente';
import { rodarBlocos } from '../../app/gerar-pdf';
import { executar } from '../../app/processos';
import { SessaoR } from '../../app/r-sessao';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { projetoParaQmd } from '../../nucleo/json-para-qmd';
import type { Bloco, BlocoCodigo, Projeto, ResultadoDeBloco, Secao } from '../../nucleo/tipos';

export const r = await localizarR();
export const pandoc = await localizarPandoc();
if (!r) console.warn('Rscript ausente. Os testes com o R real foram pulados.');
if (!pandoc) console.warn('Pandoc ausente. Os testes do documento inteiro foram pulados.');

export async function novaPasta() {
  const pasta = await mkdtemp(join(tmpdir(), 'rdarter-r-'));
  await mkdir(join(pasta, '.rdarter/figuras'), { recursive: true });
  return pasta;
}
export const bloco = (id: string, codigo: string, mais: Partial<BlocoCodigo> = {}): BlocoCodigo => ({ tipo: 'codigo', id, r: codigo, ...mais });
export const documento = (...blocos: Bloco[]): Projeto => comSecoes({ id: 's', modo: 'fluxo', blocos });
export const comSecoes = (...secoes: Secao[]): Projeto =>
  ({ formato: 'rdarter/projeto', versao: 2, titulo: 'Título', pagina: structuredClone(PAGINA_PADRAO), secoes });

/** A sessão do editor. Cada teste devolve só os blocos que rodaram. */
export async function abrirSessao() {
  const pasta = await novaPasta();
  let pedido = 0, resultados: Record<string, ResultadoDeBloco> = {}, terminar = (_: Fim) => {};
  type Fim = { resultados: Record<string, ResultadoDeBloco>; cancelado: boolean; falha?: string };
  const sessao = new SessaoR({ r: r!, servidor: resolve('r/servidor.R'), emitir: e => {
    if (e.tipo === 'bloco') resultados[e.id] = e.resultado;
    else terminar({ resultados, cancelado: e.cancelado, falha: e.falha });
  } });
  return {
    pasta, sessao,
    testar: (projeto: Projeto, desde?: string) => new Promise<Fim>(fim => {
      resultados = {};
      terminar = fim;
      sessao.testar({ pedido: ++pedido, pasta, projeto, desde });
    }),
    testarSo: (projeto: Projeto, so: string[]) => new Promise<Fim>(fim => {
      resultados = {};
      terminar = fim;
      sessao.testar({ pedido: ++pedido, pasta, projeto, so });
    }),
  };
}
export async function testarUmaVez(projeto: Projeto) {
  const { sessao, testar, pasta } = await abrirSessao();
  try { return { ...await testar(projeto), pasta }; } finally { sessao.encerrar(); }
}

export interface EventoDoKnitr { etapa: 'bloco' | 'knitr'; bloco: string | null; mensagem?: string; linha?: number }
/** O caminho do PDF até o Markdown, com o mesmo contrato de app/gerar-pdf.ts: um JSON por linha. */
export async function compilar(projeto: Projeto, pasta?: string) {
  pasta ??= await novaPasta();
  const lugar = await mkdtemp(join(pasta, '.rdarter/pdf-'));
  const saida = join(lugar, 'corpo.md'), eventos: EventoDoKnitr[] = [];
  await writeFile(join(lugar, 'documento.qmd'), projetoParaQmd(projeto, {}));
  const limites = Object.fromEntries(projeto.secoes.flatMap(s => s.blocos).flatMap(b => b.tipo === 'codigo' && b.tempoLimite ? [[b.id, b.tempoLimite]] : []));
  const erro = await rodarBlocos(r!, resolve('.'), lugar, limites, { pasta, aoAvancar: e => { eventos.push(e as EventoDoKnitr); } })
    .then(() => undefined, (e: Error) => e);
  return { pasta, lugar, eventos, erro, md: await readFile(saida, 'utf8').catch(() => ''), falha: eventos.find(e => e.etapa === 'knitr') };
}
export const paraHtml = (lugar: string, pasta: string) =>
  executar(pandoc!, ['-f', 'markdown-implicit_figures', '-t', 'html', '--no-highlight', '--wrap=preserve', join(lugar, 'corpo.md')], { pasta });
