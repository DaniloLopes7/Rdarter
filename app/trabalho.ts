import { app, protocol, session } from 'electron';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { EventoDoPdf, Resposta } from '../nucleo/contrato';
import { dimensoes } from '../nucleo/geometria';
import type { BlocoMedido, FolhaMedida } from '../nucleo/revisao';
import type { Projeto, ResultadoDeBloco } from '../nucleo/tipos';
import { programas } from './ambiente';
import { Falha, foraDoPacote, gravar, responder } from './disco';
import { arquivoDaFonte, criarPdf } from './gerar-pdf';
import { desenhar, imprimir, limpar, separar, servirImpressao } from './impressao';
import { DESLIGADO, type ArquivoExportado, type PaginasDesenhadas, type PedidoDeTrabalho } from './pedido-de-trabalho';
import { criarDisco } from './projetos';
import { fecharSessao } from './seguranca';

function semJanela(): never { throw new Falha('Um agente não abre janelas de escolha.'); }

async function fazer({ dados, documentos, trabalho: t }: PedidoDeTrabalho, lugar: string): Promise<unknown> {
  if (t.tipo === 'limpar') return limpar(t.trechos);
  const raiz = join(__dirname, '..');
  const disco = await criarDisco({
    dados, documentos, somenteLer: true, arquivoDaFonte: (f, peso, italico) => arquivoDaFonte(raiz, f, peso, italico),
    estilo: join(raiz, 'estilos/documento.css'), ajudantes: foraDoPacote(join(raiz, 'r/ajudantes.R')),
    lixeira: async () => semJanela(), escolher: async () => semJanela(), abrirPasta: async () => semJanela(), limpar, separar,
  });
  if (!disco.obter().agentes) throw new Falha(DESLIGADO);
  protocol.handle('rdarter', pedido => new URL(pedido.url).host === 'impressao' ? servirImpressao(pedido.url) : disco.servir(pedido.url));
  let avisar: (e: EventoDoPdf) => void = () => {}, util = 0, medidas: Record<string, BlocoMedido> = {};
  const solta = t.tipo === 'ver-solto' ? await disco.lugarDeExperimentar() : null;
  const pdf = criarPdf({
    raiz, limpar, desenhar, resolverDestino: disco.resolverDestino, sugerirDestino: disco.sugerirDestino, exportarQmd: disco.exportarQmd,
    imprimir: (html, sinal) => imprimir(html, sinal, util ? { util, receber: m => { medidas = m; } } : undefined),
    autorizar: async (pasta, rodar) => { if (pasta !== solta || rodar) await disco.exigir(pasta, rodar); }, emitir: e => avisar(e),
    programas: () => programas(disco.obter().r.caminho), elementos: disco.listarElementos,
    tempoLimite: async () => disco.obter().execucao.tempoLimitePadrao, destinoPdf: disco.destinoPdf, registrarPdf: disco.registrarPdf,
    abrir: async () => '', mostrar: () => {},
  });
  const valor = <T>(r: Resposta<T>): T => { if (!r.ok) throw new Falha(r.mensagem, r.codigo, r.detalhes); return r.valor; };
  async function abrir(pasta: string) {
    if (!await disco.emPastaConfiavel(pasta)) throw new Falha('Este projeto está fora das pastas confiáveis do RDarter.', 'nao-confiavel');
    const r = valor(await disco.projeto.abrir(pasta));
    if (r.situacao !== 'aberto') throw new Falha('Este projeto está sem permissão para rodar código. Peça para a pessoa abrir e confirmar no RDarter.', 'nao-confiavel');
    return r.aberto;
  }
  async function desenharPaginas(arquivo: Buffer, dpi: number, aparar: boolean, quais: (total: number) => number[], medir?: { aoMedir(folha: FolhaMedida): void; aoMarcar?(digitais: string[]): void }): Promise<PaginasDesenhadas> {
    let total = 0, numeros: number[] = [];
    const imagens = await desenhar(arquivo, { dpi, aparar, so: n => { total = n; return numeros = quais(n); }, ...medir }, new AbortController().signal), paginas: PaginasDesenhadas['paginas'] = [];
    for (const [i, { png }] of imagens.entries()) {
      const nome = join(lugar, `pagina-${numeros[i]}.png`);
      await gravar(nome, png);
      paginas.push({ numero: numeros[i]!, arquivo: nome });
    }
    return { total, paginas };
  }
  /** Desenha e mede: as medidas dos blocos saem da página antes de virar PDF, e as das folhas, do PDF. */
  async function verEMedir(pasta: string, projeto: Projeto, resultados: Record<string, ResultadoDeBloco>, dpi: number, aparar: boolean, quais: (total: number) => number[]): Promise<PaginasDesenhadas> {
    const folhas: FolhaMedida[] = [];
    let digitais: string[] | undefined;
    util = dimensoes(projeto.pagina).largura - 2 * projeto.pagina.margemLateral;
    const desenhadas = await desenharPaginas(valor(await pdf.previa(1, pasta, projeto, resultados)) as Buffer, dpi, aparar, quais, { aoMedir: f => folhas.push(f), ...(!aparar && { aoMarcar: d => { digitais = d; } }) });
    return { ...desenhadas, folhas, medidas, ...(digitais && { digitais }) };
  }
  if (t.tipo === 'ver-solto') return verEMedir(solta!, t.projeto, t.resultados, t.dpi, true, () => [1]);
  const { pasta, projeto, resultados } = await abrir(t.pasta);
  if (t.tipo === 'ver') return verEMedir(pasta, projeto, resultados, t.dpi, false,
    total => (t.paginas ?? Array.from({ length: t.maximo }, (_, i) => i + 1)).filter(n => n >= 1 && n <= total));

  // O arquivo só vai para o lugar que o próprio app sugere: um agente não escolhe outra pasta.
  const lugarSugerido = valor(await pdf.destino(pasta, projeto));
  const fim = new Promise<ArquivoExportado>((ok, falhar) => {
    avisar = e => {
      if (e.tipo === 'pronto') ok({ arquivo: e.arquivo, paginas: e.paginas, ...(e.arquivos && { arquivos: e.arquivos }) });
      if (e.tipo === 'erro') falhar(new Falha((e.bloco ? `Bloco ${e.bloco}: ` : '') + e.mensagem, undefined, e.detalhes));
      if (e.tipo === 'cancelado') falhar(new Falha('A exportação foi cancelada.', 'cancelado'));
    };
  });
  valor(await pdf.gerar(1, pasta, projeto, { pasta: lugarSugerido.pasta, nome: t.nome?.trim() || lugarSugerido.nome, tipo: t.formato, ...(t.substituir && { substituir: true }) }));
  return fim;
}

/** `RDarter --rdarter-agente pedido.json`: lê o pedido, grava `resposta.json` ao lado dele e fecha. */
export async function trabalhar(arquivo: string): Promise<number> {
  app.on('window-all-closed', () => {});
  await app.whenReady();
  fecharSessao(session.defaultSession);
  const lugar = dirname(arquivo), r = await responder(async () => fazer(JSON.parse(await readFile(arquivo, 'utf8')) as PedidoDeTrabalho, lugar));
  await gravar(join(lugar, 'resposta.json'), JSON.stringify(r));
  return r.ok ? 0 : 1;
}
