import { createRequire } from 'node:module';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { enderecoDeArquivo, type DestinoDoArquivo, type EtapaDoPdf, type EventoDoPdf, type PonteRDarter, type SugestaoDeDestino, type TipoDeArquivo } from '../nucleo/contrato';
import type { Projeto, Elemento } from '../nucleo/tipos';
import { escapar } from '../nucleo/elemento';
import { montarCartoes } from '../nucleo/cartao';
import { limparPartes, montarItens } from '../nucleo/item';
import { fontesUsadas, type FonteDoApp } from '../nucleo/fontes';
import { projetoParaQmd, projetoParaHtml, paginaCss } from '../nucleo/json-para-qmd';
import { telaCss } from '../nucleo/pagina-css';
import { acertarWord, arvoreParaWord, marcarFiguras, type Folha } from './para-word';
import { formatoDaFonte } from './fonte';
import { executar } from './processos';
import { dimensoes } from '../nucleo/geometria';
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
  /** Uma imagem por página do PDF. */
  desenhar?(pdf: Buffer, opcoes: { dpi: number; aparar?: boolean; so?: (total: number) => number[] }, sinal: AbortSignal): Promise<{ png: Buffer; larguraMm: number; alturaMm: number; folhaMm: number }[]>;
  tempoLimite(): Promise<number>;
  destinoPdf(pasta: string, projeto: Projeto): Promise<string>;
  /** Caminho sem a extensão, já conferido, para o lugar que a pessoa escolheu. */
  resolverDestino?(pasta: string, destino: DestinoDoArquivo): Promise<string>;
  sugerirDestino?(pasta: string, projeto: Projeto): Promise<SugestaoDeDestino>;
  escolherPasta?(atual: string): Promise<Pick<SugestaoDeDestino, 'pasta' | 'pastaCurta'> | null>;
  /** Devolve o caminho do .qmd. */
  exportarQmd?(pasta: string, projeto: Projeto, lugar: string, titulo: string): Promise<string>;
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

/** Onde está, no disco, o arquivo de uma fonte do app. */
export function arquivoDaFonte(raiz: string, f: FonteDoApp, peso: number, italico: boolean) {
  const nome = `${f.arquivo}-${peso}-${italico ? 'italic' : 'normal'}.woff2`;
  return f.pacote ? createRequire(join(raiz, 'app/main.cjs')).resolve(`@fontsource/${f.pacote}/files/${nome}`) : join(raiz, 'estilos/fontes', nome);
}
/** Só as fontes que o documento usa: todas somariam alguns megabytes em cada impressão. */
async function fontes(raiz: string, pasta: string, p: Projeto) {
  const regra = (nome: string, peso: number | string, italico: boolean, tipo: string, dados: Buffer) =>
    `@font-face{font-family:"${nome}";font-weight:${peso};font-style:${italico ? 'italic' : 'normal'};src:url(data:font/${tipo};base64,${dados.toString('base64')})}`;
  const regras = fontesUsadas(p).flatMap(f => ([[false, f.pesos], [true, f.italico]] as const).flatMap(([italico, pesos]) => pesos.map(async peso =>
    // O CSS pede Times New Roman e, onde ele não existe, Tinos.
    regra(f.nome === 'Times New Roman' ? 'Tinos' : f.nome, peso, italico, 'woff2', await readFile(arquivoDaFonte(raiz, f, peso, italico))))));
  for (const f of p.fontes ?? []) regras.push((async () => {
    try {
      const dados = await readFile(await caminhoSeguro(pasta, f.arquivo));
      return regra(f.nome, f.pesoMaximo ? `${f.peso} ${f.pesoMaximo}` : f.peso, f.italico, formatoDaFonte(dados), dados);
    } catch { throw Error(`Não consegui ler a fonte ${f.nome} (${f.arquivo}). Importe de novo.`); }
  })());
  return (await Promise.all(regras)).join('\n');
}

/** `solto`: arquivo HTML que a pessoa vai abrir fora do app. `extra`: CSS que só esta impressão usa. */
async function pagina(raiz: string, pasta: string, p: Projeto, corpo: string, { solto = false, extra = '' } = {}) {
  const css = await readFile(join(raiz, 'estilos/documento.css'), 'utf8');
  const folha = paginaCss(p.pagina, p.titulo, new Date().toLocaleDateString('pt-BR'), p.secoes) + (solto ? telaCss(p.pagina, p.secoes) : '') + extra;
  const base = solto ? '' : `<base href="${escapar(enderecoDeArquivo(pasta, ''))}">`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">${solto ? '<meta name="viewport" content="width=device-width">' : ''}
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src ${solto ? '' : 'rdarter: '}data:; font-src data:; base-uri ${solto ? "'none'" : 'rdarter:'}; form-action 'none'">
${base}<title>${escapar(p.titulo)}</title>
<style>${await fontes(raiz, pasta, p)}\n${css}\n${folha}</style></head><body>${corpo}</body></html>`;
}
/** Põe as imagens dentro do HTML: o arquivo salvo abre em qualquer lugar, sem a pasta do projeto. */
async function embutirImagens(html: string, pasta: string) {
  const enderecos = new Set([...html.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/g)].map(m => m[1]!).filter(s => !/^(data|https?):/i.test(s))), dados = new Map<string, string>();
  for (const s of enderecos) {
    const relativo = decodeURIComponent(s.replace(/&(?:amp|#38);/g, '&').replace(/&#39;/g, "'"));
    const arquivo = await readFile(await caminhoSeguro(pasta, relativo));
    dados.set(s, `data:image/${tipoImagem(arquivo)};base64,${arquivo.toString('base64')}`);
  }
  return html.replace(/(<img\b[^>]*?\bsrc=")([^"]+)"/g, (tudo, antes: string, s: string) => dados.has(s) ? antes + dados.get(s) + '"' : tudo);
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

  /** Páginas livres e elementos do documento, em PNG dentro de `lugar`. Um elemento mais alto que a folha vira uma fatia por folha. */
  async function figurasDoWord(projeto: Projeto, corpo: string, pasta: string, lugar: string, sinal: AbortSignal) {
    const fazer = async (nome: string, conteudo: string, extra: string, aparar: boolean): Promise<Folha[]> => {
      const pdf = await d.imprimir(await pagina(d.raiz, pasta, projeto, conteudo, { extra }), sinal);
      const paginas = await d.desenhar!(pdf, { dpi: 200, aparar }, sinal);
      return Promise.all(paginas.map(async (f, i) => {
        const arquivo = join(lugar, `${nome}-${i + 1}.png`);
        await gravar(arquivo, f.png, sinal);
        return { arquivo, larguraMm: f.larguraMm, alturaMm: f.alturaMm, folhaMm: f.folhaMm };
      }));
    };
    const livres = projeto.secoes.some(s => s.modo === 'livre') ? await fazer('pagina', corpo, '.pagina.fluxo { display: none; }', false) : [];
    const { margemLateral: l, margemVertical: v } = projeto.pagina, { largura, altura } = dimensoes(projeto.pagina);
    const marcado = marcarFiguras(corpo, largura - 2 * l, altura - 2 * v);
    const elementos = marcado.quantas ? await fazer('elemento', marcado.corpo, `${marcado.css}
@page { margin: 0; background: none; @bottom-left { content: none } @bottom-right { content: none } @top-left { content: none } @top-right { content: none } }
.pagina.livre, .pagina.fluxo .bloco:not(.elemento, .com-caixa, .item), .bloco.item > :not(.figura) { display: none; } .pagina.fluxo { page: auto; } .pagina + .pagina { break-before: auto; } .linha { display: block; margin: 0; }
.bloco:is(.elemento, .com-caixa), .bloco.item > .figura { break-after: page; margin: 0; } .bloco.item { margin: 0; padding: 0 !important; border: 0 !important; background: none !important; } .linha > .bloco:is(.elemento, .com-caixa, .item) { width: 50%; }`, true) : [];
    return { livres, elementos: marcado.juntar(elementos) };
  }

  /** `saida`: caminho completo. Sem ele, o lugar de sempre. */
  async function gerarArquivo(pedido: number, pasta: string, entrada: Projeto, saida?: string, tipo: TipoDeArquivo = 'pdf', registrar = false) {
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
      if (!arquivo.toLowerCase().endsWith('.' + tipo)) throw Error('Escolha um arquivo .' + tipo + '.');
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
        b.tipo === 'codigo' ? [[b.id, b.tempoLimite ?? padrao] as const] : b.tipo === 'item' ? [[b.id, padrao] as const] : []));
      await rodarBlocos(r, d.raiz, temporario, limites, { pasta, sinal, rodar, aoAvancar(evento) {
        if (evento.etapa === 'bloco') bloco = evento.bloco;
        if (evento.etapa === 'knitr') throw Error(evento.mensagem + (evento.linha ? ` (linha ${evento.linha})` : ''));
      } });
      bloco = undefined;

      avancar(3);
      if (!pandoc) throw Error('Não encontrei o Pandoc. Confira a instalação do RDarter.');
      // O HTML dos itens nasce no R: a limpeza é aqui, e não junto com a dos textos.
      const corpo = await montarItens(montarCartoes(await rodar(pandoc, ['-f', 'markdown-implicit_figures', '-t', 'html',
        '--no-highlight', '--wrap=preserve', md], { pasta, sinal })), trechos => d.limpar(trechos, sinal));
      const pronto = (paginas: number, primeiro = arquivo, arquivos?: number) => {
        prontos.add(primeiro);
        d.emitir({ tipo: 'pronto', pedido, arquivo: primeiro, nome: basename(primeiro), paginas, pastaCurta: d.pastaCurta?.(dirname(arquivo)) ?? dirname(arquivo), ...(arquivos && { arquivos }) });
      };
      if (tipo === 'html') {
        const html = await pagina(d.raiz, pasta, projeto, await embutirImagens(corpo, pasta), { solto: true });
        avancar(4);
        await gravar(arquivo, html, sinal);
        return pronto(projeto.secoes.length);
      }
      if (tipo === 'docx') {
        const { livres, elementos } = await figurasDoWord(projeto, corpo, pasta, temporario, sinal);
        const arvore = arvoreParaWord(JSON.parse(await rodar(pandoc, ['-f', 'html', '-t', 'json'], { pasta, sinal, entrada: corpo })), projeto, livres, elementos);
        avancar(4);
        const word = join(temporario, 'documento.docx');
        await rodar(pandoc, ['-f', 'json', '-t', 'docx', '--metadata', 'title=', '-o', word], { pasta, sinal, entrada: JSON.stringify(arvore) });
        await gravar(arquivo, acertarWord(await readFile(word), projeto), sinal);
        return pronto(projeto.secoes.length);
      }
      const html = await pagina(d.raiz, pasta, projeto, corpo);

      avancar(4);
      const pdf = await d.imprimir(html, sinal);
      const paginas = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0;
      if (tipo === 'png') {
        const imagens = await d.desenhar!(pdf, { dpi: 200 }, sinal), base = arquivo.slice(0, -4);
        const nomes = imagens.map((_, i) => imagens.length === 1 ? arquivo : `${base}-${i + 1}.png`);
        for (const [i, imagem] of imagens.entries()) await gravar(nomes[i]!, imagem.png, sinal);
        return pronto(imagens.length, nomes[0], imagens.length);
      }
      await gravar(arquivo, pdf, sinal);
      // Sem o registro o PDF continua certo: só o próximo ganha outro número.
      if (!saida || registrar) await d.registrarPdf?.(pasta, arquivo, pdf).catch(() => {});
      pronto(paginas);
    } catch (e) {
      if (sinal.aborted) d.emitir({ tipo: 'cancelado', pedido });
      else {
        const detalhes = e instanceof Error ? e.message : String(e);
        if (e instanceof Error && 'bloco' in e && typeof e.bloco === 'string') bloco = e.bloco;
        const ocupado = Number(etapa) === 4 && ['EBUSY', 'EACCES', 'EPERM'].some(c => erroDe(e, c));
        const mensagem = ocupado ? 'Feche o arquivo em outros programas e confira a permissão para gravar na pasta.' : detalhes;
        d.emitir({ tipo: 'erro', pedido, etapa, bloco, mensagem, detalhes });
      }
    } finally {
      if (geracao === controle) geracao = undefined;
      if (temporario) await rm(temporario, { recursive: true, force: true }).catch(() => {});
    }
  }

  /** O .qmd não roda o R: leva o documento como está, para continuar em outro programa. */
  async function levarQmd(pedido: number, pasta: string, projeto: Projeto, base: string) {
    geracao?.abort();
    try {
      d.emitir({ tipo: 'etapa', pedido, etapa: 4 });
      const arquivo = await d.exportarQmd!(pasta, projeto, dirname(base), basename(base));
      prontos.add(arquivo);
      d.emitir({ tipo: 'pronto', pedido, arquivo, nome: basename(arquivo), paginas: projeto.secoes.length, pastaCurta: d.pastaCurta?.(dirname(arquivo)) ?? dirname(arquivo) });
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : String(e);
      d.emitir({ tipo: 'erro', pedido, etapa: 4, mensagem, detalhes: mensagem });
    }
  }

  async function conferir(arquivo: string) {
    if (!prontos.has(arquivo) && !d.conhecido?.(arquivo)) throw new Falha('Este arquivo não foi gerado nesta sessão.');
    if (!await access(arquivo).then(() => true, () => false)) throw new Falha('O arquivo não está mais na pasta. Exporte de novo.');
  }

  const ponte: Omit<PonteRDarter['pdf'], 'aoAvancar'> = {
    gerar: (pedido, pasta, projeto, destino) => responder(async () => {
      if (!destino) { void gerarArquivo(pedido, pasta, projeto); return null; }
      const base = await d.resolverDestino!(pasta, destino);
      if (destino.tipo === 'qmd') void levarQmd(pedido, pasta, projeto, base);
      else void gerarArquivo(pedido, pasta, projeto, base + '.' + destino.tipo, destino.tipo, true);
      return null;
    }),
    destino: (pasta, projeto) => responder(() => d.sugerirDestino!(pasta, projeto)),
    escolherPasta: atual => responder(() => d.escolherPasta!(atual)),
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
        const limpos = structuredClone(resultados);
        await limparPartes(Object.values(limpos).flatMap(r => r.partes ?? []), trechos => d.limpar(trechos, sinal));
        const corpo = projetoParaHtml(projeto, {}, limpos, caminho => enderecoDeArquivo(pasta, caminho));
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
      if (erro) throw new Falha('Não foi possível abrir o arquivo.', undefined, erro);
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
