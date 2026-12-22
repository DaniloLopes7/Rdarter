import { createRequire } from 'node:module';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { enderecoDeArquivo, type EtapaDoPdf, type EventoDoPdf, type PonteRDarter } from '../nucleo/contrato';
import type { Projeto, Elemento } from '../nucleo/tipos';
import { escapar } from '../nucleo/elemento';
import { projetoParaQmd, projetoParaHtml, paginaCss } from '../nucleo/json-para-qmd';
import { executar } from './processos';
import { caminhoSeguro, Falha, foraDoPacote, gravar, responder, erroDe } from './disco';
import { prepararProjeto, type Limpar } from './limpeza';
import { tipoImagem } from './protocolo';

interface Dependencias {
  raiz: string;
  autorizar(pasta: string, rodar: boolean): Promise<void>;
  emitir(evento: EventoDoPdf): void;
  programas(): Promise<{ r: string | null; pandoc: string | null }>;
  elementos(): Promise<Elemento[]>;
  limpar: Limpar;
  imprimir(html: string, sinal: AbortSignal): Promise<Buffer>;
  tempoLimite(): Promise<number>;
  destinoPdf(pasta: string, projeto: Projeto): Promise<string>;
  /** Anota o PDF gravado no lugar que `destinoPdf` escolheu. */
  registrarPdf?(pasta: string, arquivo: string, pdf: Buffer): Promise<void>;
  abrir(arquivo: string): Promise<string>;
  mostrar(arquivo: string): void;
  /** Arquivos que outra parte do app criou nesta sessão e que a pessoa também pode abrir. */
  conhecido?(arquivo: string): boolean;
  pastaCurta?(pasta: string): string;
  executar?: typeof executar;
}

/** Confere antes de rodar o R: descobrir no fim gastaria a espera da pessoa. */
async function conferirImagens(projeto: Projeto, pasta: string) {
  for (const b of projeto.secoes.flatMap(s => s.blocos)) {
    if (b.tipo !== 'imagem' || !b.arquivo) continue;
    try { tipoImagem(await readFile(await caminhoSeguro(pasta, b.arquivo))); }
    catch (e) {
      const motivo = erroDe(e, 'ENOENT') ? 'Não encontrei a imagem ' + b.arquivo + '.' : 'Não consegui ler a imagem ' + b.arquivo + '.';
      throw Object.assign(Error(motivo + ' Escolha outra no painel do bloco.'), { bloco: b.id });
    }
  }
}

async function fontes(raiz: string) {
  const carregar = createRequire(join(raiz, 'app/main.cjs'));
  const regras: Promise<string>[] = [];
  for (const nome of ['Tinos', 'Inter', 'JetBrains Mono']) {
    const pacote = nome.toLowerCase().replace(' ', '-');
    for (const peso of [400, 700]) for (const estilo of ['normal', 'italic']) {
      const caminho = carregar.resolve(`@fontsource/${pacote}/files/${pacote}-latin-${peso}-${estilo}.woff2`);
      regras.push(readFile(caminho, 'base64').then(dados =>
        `@font-face{font-family:"${nome}";font-weight:${peso};font-style:${estilo};src:url(data:font/woff2;base64,${dados})}`));
    }
  }
  return (await Promise.all(regras)).join('\n');
}

async function pagina(raiz: string, pasta: string, p: Projeto, corpo: string) {
  const css = await readFile(join(raiz, 'estilos/documento.css'), 'utf8');
  const folha = paginaCss(p.pagina, p.titulo, new Date().toLocaleDateString('pt-BR'));
  const base = escapar(enderecoDeArquivo(pasta, ''));
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src rdarter: data:; font-src data:; base-uri rdarter:; form-action 'none'">
<base href="${base}"><title>${escapar(p.titulo)}</title>
<style>${await fontes(raiz)}\n${css}\n${folha}</style></head><body>${corpo}</body></html>`;
}

interface EventoDoKnitr { etapa?: string; bloco?: string; mensagem?: string; linha?: number }
/**
 * Roda os blocos de `lugar/documento.qmd` e grava `lugar/corpo.md`.
 * Quem aplica os limites é o supervisor em R, que continua valendo se o app morrer. O daqui só age se o supervisor falhar.
 */
export async function rodarBlocos(r: string, raiz: string, lugar: string, limites: Record<string, number>,
  { pasta, sinal, aoAvancar, rodar = executar }: { pasta: string; sinal?: AbortSignal; aoAvancar(e: EventoDoKnitr): void; rodar?: typeof executar }) {
  const INICIO = 30, FOLGA = 5, execucao = join(lugar, 'execucao.json');
  await gravar(execucao, JSON.stringify({ pai: process.pid, inicio: INICIO, limites }), sinal);
  await rodar(r, ['--vanilla', foraDoPacote(join(raiz, 'r/supervisor.R')), execucao, join(lugar, 'documento.qmd'), join(lugar, 'corpo.md')], {
    pasta, sinal, limiteMs: (INICIO + FOLGA) * 1000,
    linha(linha, limitar) {
      if (!linha.startsWith('{')) return;
      let evento;
      try { evento = JSON.parse(linha) as EventoDoKnitr; } catch { return; }
      if (evento.etapa === 'bloco' && evento.bloco && Object.hasOwn(limites, evento.bloco)) limitar((limites[evento.bloco]! + FOLGA) * 1000);
      aoAvancar(evento);
    },
  });
}

export function criarPdf(d: Dependencias) {
  const rodar = d.executar ?? executar;
  const prontos = new Set<string>();
  let geracao: AbortController | undefined;
  let visualizacao: AbortController | undefined;

  async function gerarArquivo(pedido: number, pasta: string, entrada: Projeto, saida?: string) {
    geracao?.abort();
    const controle = geracao = new AbortController();
    const sinal = controle.signal;
    let etapa: EtapaDoPdf = 1;
    let temporario: string | undefined;
    let bloco: string | undefined;
    function avancar(numero: EtapaDoPdf) {
      sinal.throwIfAborted();
      etapa = numero;
      d.emitir({ tipo: 'etapa', pedido, etapa });
      sinal.throwIfAborted();
    }
    try {
      avancar(1);
      await d.autorizar(pasta, true);
      const projeto = await prepararProjeto(entrada, d.elementos, d.limpar, sinal);
      await conferirImagens(projeto, pasta);
      const arquivo = saida ?? await d.destinoPdf(pasta, projeto);
      if (!/\.pdf$/i.test(arquivo)) throw Error('Escolha um arquivo .pdf.');
      const qmd = await caminhoSeguro(pasta, '.rdarter/documento.qmd');
      const texto = projetoParaQmd(projeto, {});
      await gravar(qmd, texto, sinal);
      temporario = await mkdtemp(join(dirname(qmd), 'pdf-'));
      const fonte = join(temporario, 'documento.qmd');
      const md = join(temporario, 'corpo.md');
      // Uma execução concorrente não pode substituir o documento que este processo vai rodar.
      await gravar(fonte, texto, sinal);

      avancar(2);
      const { r, pandoc } = await d.programas();
      if (!r) throw Error('Não encontrei o R. Confira a instalação em Configurações.');
      const padrao = await d.tempoLimite();
      const limites = Object.fromEntries(projeto.secoes.flatMap(s => s.blocos).flatMap(b =>
        b.tipo === 'codigo' ? [[b.id, b.tempoLimite ?? padrao] as const] : []));
      await rodarBlocos(r, d.raiz, temporario, limites, { pasta, sinal, rodar, aoAvancar(evento) {
        if (evento.etapa === 'bloco') bloco = evento.bloco;
        if (evento.etapa === 'knitr') throw Error(evento.mensagem + (evento.linha ? ` (linha ${evento.linha})` : ''));
      } });
      bloco = undefined;

      avancar(3);
      if (!pandoc) throw Error('Não encontrei o Pandoc. Confira a instalação do RDarter.');
      const corpo = await rodar(pandoc, ['-f', 'markdown-implicit_figures', '-t', 'html',
        '--no-highlight', '--wrap=preserve', md], { pasta, sinal });
      const html = await pagina(d.raiz, pasta, projeto, corpo);

      avancar(4);
      const pdf = await d.imprimir(html, sinal);
      const paginas = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0;
      await gravar(arquivo, pdf, sinal);
      // Sem o registro o PDF continua certo: só o próximo ganha outro número.
      if (!saida) await d.registrarPdf?.(pasta, arquivo, pdf).catch(() => {});
      prontos.add(arquivo);
      d.emitir({ tipo: 'pronto', pedido, arquivo, nome: basename(arquivo), paginas, pastaCurta: d.pastaCurta?.(dirname(arquivo)) ?? dirname(arquivo) });
    } catch (e) {
      if (sinal.aborted) d.emitir({ tipo: 'cancelado', pedido });
      else {
        const detalhes = e instanceof Error ? e.message : String(e);
        if (e instanceof Error && 'bloco' in e && typeof e.bloco === 'string') bloco = e.bloco;
        const ocupado = Number(etapa) === 4 && ['EBUSY', 'EACCES', 'EPERM'].some(c => erroDe(e, c));
        const mensagem = ocupado ? 'Feche o PDF em outros programas e confira a permissão para gravar na pasta.' : detalhes;
        d.emitir({ tipo: 'erro', pedido, etapa, bloco, mensagem, detalhes });
      }
    } finally {
      if (geracao === controle) geracao = undefined;
      if (temporario) await rm(temporario, { recursive: true, force: true }).catch(() => {});
    }
  }

  async function conferir(arquivo: string) {
    if (!prontos.has(arquivo) && !d.conhecido?.(arquivo)) throw new Falha('Este arquivo não foi gerado nesta sessão.');
    if (!await access(arquivo).then(() => true, () => false)) throw new Falha('O arquivo não está mais na pasta. Gere de novo.');
  }

  const ponte: Omit<PonteRDarter['pdf'], 'aoAvancar'> = {
    async gerar(...args) {
      void gerarArquivo(...args);
      return { ok: true, valor: null };
    },
    async cancelar() {
      geracao?.abort();
      return { ok: true, valor: null };
    },
    async previa(_pedido, pasta, entrada, resultados) {
      visualizacao?.abort();
      const controle = visualizacao = new AbortController();
      const sinal = controle.signal;
      try {
        await d.autorizar(pasta, false);
        const projeto = await prepararProjeto(entrada, d.elementos, d.limpar, sinal);
        const corpo = projetoParaHtml(projeto, {}, resultados, caminho => enderecoDeArquivo(pasta, caminho));
        const html = await pagina(d.raiz, pasta, projeto, corpo);
        sinal.throwIfAborted();
        const valor = await d.imprimir(html, sinal);
        sinal.throwIfAborted();
        return { ok: true, valor };
      } catch (e) {
        if (sinal.aborted) return { ok: false, codigo: 'cancelado', mensagem: 'Prévia cancelada.' };
        return { ok: false, mensagem: 'Não foi possível montar a prévia.', detalhes: String(e) };
      } finally {
        if (visualizacao === controle) visualizacao = undefined;
      }
    },
    abrir: arquivo => responder(async () => {
      await conferir(arquivo);
      const erro = await d.abrir(arquivo);
      if (erro) throw new Falha('Não foi possível abrir o PDF.', undefined, erro);
      return null;
    }),
    mostrarNaPasta: arquivo => responder(async () => {
      await conferir(arquivo);
      d.mostrar(arquivo);
      return null;
    }),
  };
  return { ...ponte, executar: gerarArquivo, cancelarTudo() { geracao?.abort(); visualizacao?.abort(); } };
}
