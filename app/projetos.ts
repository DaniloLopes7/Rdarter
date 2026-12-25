import { createHash } from 'node:crypto';
import { constants, copyFile, lstat, mkdir, readFile, readdir, realpath, rm, stat, unlink } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, relative, sep } from 'node:path';
import { rodaR, todosOsBlocos } from '../nucleo/blocos';
import { codigoDoItem, medidaDoItem } from '../nucleo/item';
import {
  enderecoDeArquivo, MARCA_DE_PESADO, type ArquivoSolto, type EscolhaDeAbertura, type PonteRDarter, type ProjetoAberto,
  type DestinoDoArquivo, type ResumoDeProjeto, type SugestaoDeDestino, type TentativaDeAbrir,
} from '../nucleo/contrato';
import { fontesUsadas, type FonteDoApp } from '../nucleo/fontes';
import { imagemDoApp, imagensDoApp } from '../nucleo/imagens-do-app';
import { projetoParaQmd } from '../nucleo/json-para-qmd';
import { migrarProjeto } from '../nucleo/migrar';
import type { FonteDoProjeto, Projeto, ResultadoDeBloco } from '../nucleo/tipos';
import { objeto, validarProjeto } from '../nucleo/validar';
import { criarConfiguracoes } from './configuracoes';
import { caminhoSeguro, dentro, erroDe, Falha, garantirFiguras, gravar, nomeSeguro, responder } from './disco';
import { criarElementos, lerSolto } from './elementos';
import { lerFonte, type DadosDaFonte } from './fonte';
import { criarPaginas } from './paginas';
import { copiarRecursos, lerDocumento } from './importar';
import { prepararProjeto } from './limpeza';
import { servirImagem, tipoImagem } from './protocolo';
import { validarResultados } from './validacao';

export type Escolha = 'projeto' | 'elementos' | 'imagem' | 'fonte' | 'pasta' | 'salvar';
export interface Dependencias {
  dados: string;
  documentos: string;
  /** As configurações são de outro processo: lê, e não grava. */
  somenteLer?: boolean;
  /** Estilo que acompanha o .qmd exportado. */
  estilo?: string;
  /** Pasta das imagens que vêm com o app e que os modelos usam. */
  imagensDoApp?: string;
  /** r/ajudantes.R, que vai dentro do .qmd quando o documento tem itens. */
  ajudantes?: string;
  /** Pergunta onde gravar um arquivo novo. `null`: a pessoa desistiu. */
  escolherSaida?(nome: string): Promise<string | null>;
  /** Arquivo de uma fonte do app, no disco. */
  arquivoDaFonte?(f: FonteDoApp, peso: number, italico: boolean): string;
  lixeira(caminho: string): Promise<void>;
  /** Abre a escolha do sistema. Lista vazia: a pessoa desistiu. */
  escolher(qual: Escolha, em?: string): Promise<string[]>;
  /** Como mostrar uma pasta para a pessoa. */
  pastaCurta?(pasta: string): string;
  abrirPasta(caminho: string): Promise<void>;
  limpar(trechos: string[]): Promise<string[]>;
  separar(texto: string): Promise<{ titulo: string | null; html: string; css: string }>;
}
type Resultados = Record<string, ResultadoDeBloco>;

const CINCO_MINUTOS = 300_000, VERSOES = 10;
const impressaoDigital = (dados: string | Buffer) => createHash('sha256').update(dados).digest('hex');
const NAO_E_PROJETO = 'Este arquivo não é um projeto do RDarter';
const codigosDe = (p: Projeto) => todosOsBlocos(p).filter(rodaR);
const existe = (caminho: string) => lstat(caminho).then(() => true, () => false);

/** Os projetos guardados dentro desta pasta, sem seguir atalhos. */
async function projetoDentro(pasta: string): Promise<string | null> {
  for (const item of await readdir(pasta, { withFileTypes: true })) {
    if (!item.isDirectory()) continue;
    const dentroDela = join(pasta, item.name);
    const achado = await existe(join(dentroDela, 'projeto.json')) ? dentroDela : await projetoDentro(dentroDela);
    if (achado) return achado;
  }
  return null;
}
/** O resultado de um bloco depende dele e de tudo o que rodou antes. */
function assinaturas(p: Projeto, limitePadrao: number) {
  let anterior = '';
  return codigosDe(p).map(b => {
    // O item depende do que veio antes, mas nada depende dele.
    if (b.tipo === 'item') return { id: b.id, assinatura: impressaoDigital(JSON.stringify([anterior, b.id, codigoDoItem(b, p.pagina), medidaDoItem(b, p.pagina)])), limite: limitePadrao };
    anterior = impressaoDigital(JSON.stringify([anterior, b.id, b.r, b.executar !== false]));
    return { id: b.id, assinatura: anterior, limite: b.tempoLimite ?? limitePadrao };
  });
}

export async function criarDisco(d: Dependencias) {
  const { configuracoes, obter, recente, definirR, terminar: terminarConfiguracoes } = await criarConfiguracoes(d.dados, d.documentos, () => d.escolher('pasta'), d.somenteLer);
  const { elemento, listar: listarElementos } = criarElementos(d, obter);
  /** Pastas de onde a janela pode mostrar imagens. */
  const visiveis = new Set<string>();
  const abertas = new Set<string>();
  /** Valem até o app fechar. `sim`: a pessoa confirmou. `vazio`: abriu sem código R, e tudo o que há foi escrito aqui. */
  const confianca = new Map<string, 'sim' | 'vazio'>();
  const exportados = new Set<string>();
  const copias = new Set<{ parar: AbortController; fim: Promise<unknown> }>();

  let fila: Promise<unknown> = Promise.resolve();
  /** Uma mudança no disco por vez: duas gravações juntas leriam a mesma marca. */
  function emFila<T>(acao: () => Promise<T>): Promise<T> {
    const vez = fila.then(acao, acao);
    fila = vez.catch(() => {});
    return vez;
  }

  async function raizDosProjetos() {
    const { projetos } = obter().pastas;
    try { return await realpath(projetos); }
    catch (e) {
      throw new Falha('A pasta dos projetos não está disponível: ' + projetos
        + '. Conecte o disco ou escolha outra pasta em Configurações.', undefined, String(e));
    }
  }
  async function emPastaConfiavel(pasta: string) {
    for (const confiavel of obter().seguranca.pastasConfiaveis) {
      const real = await realpath(confiavel).catch(() => null);
      if (real && dentro(real, pasta)) return true;
    }
    return false;
  }
  const restricao = '.rdarter/sem-rodar';
  async function restrito(pasta: string) {
    try { await lstat(await caminhoSeguro(pasta, restricao)); return true; }
    catch (e) { return !erroDe(e, 'ENOENT'); }
  }
  const confiavel = async (pasta: string) =>
    !await restrito(pasta) && (!obter().seguranca.avisarProjetoDesconhecido || confianca.has(pasta) || await emPastaConfiavel(pasta));

  async function exigir(pasta: string, rodar: boolean) {
    if (!abertas.has(pasta)) throw new Falha('Abra o projeto antes de continuar.');
    if (!rodar) return;
    if (!await confiavel(pasta)) throw new Falha('Este projeto está aberto sem permissão para rodar o código R.', 'nao-confiavel');
    await garantirFiguras(pasta);
  }

  async function ler(pasta: string) {
    let dados: Buffer;
    try { dados = await readFile(await caminhoSeguro(pasta, 'projeto.json')); }
    catch (e) {
      if (erroDe(e, 'ENOENT') || erroDe(e, 'ENOTDIR')) throw new Falha('Este projeto não está mais na pasta.', 'nao-e-projeto');
      throw e;
    }
    let bruto: unknown;
    try { bruto = JSON.parse(dados.toString('utf8')); }
    catch (e) { throw new Falha('O arquivo do projeto está incompleto ou não é um projeto do RDarter. Ele não foi alterado.', 'nao-e-projeto', String(e)); }
    const parece = objeto(bruto) && (bruto.formato === 'rdarter/projeto' || Array.isArray(bruto.blocos) || Array.isArray(bruto.secoes));
    if (!objeto(bruto) || !parece) throw new Falha(NAO_E_PROJETO, 'nao-e-projeto');
    if (typeof bruto.versao === 'number' && bruto.versao > 2)
      throw new Falha('Este projeto foi feito em uma versão mais nova do RDarter. Atualize o app para abrir.', 'nao-e-projeto');
    const { projeto, migrou } = migrarProjeto(bruto, await listarElementos().catch(() => []));
    const r = validarProjeto(projeto);
    if (!r.ok) throw new Falha('Não consegui ler este projeto. ' + r.mensagem, 'nao-e-projeto', r.bloco && 'Bloco: ' + r.bloco);
    return { projeto: r.projeto, avisos: r.avisos, migrou, dados, marca: impressaoDigital(dados) };
  }

  // ----- Último teste -----
  /** Até a versão 0.5.0, o desenho com uma foto dentro era gravado em SVG, e a janela leva meio segundo para pintar cada um. */
  const temFoto = async (pasta: string, figura: string) => {
    try { return figura.endsWith('.svg') && (await readFile(await caminhoSeguro(pasta, '.rdarter/figuras/' + figura))).includes('<image'); } catch { return false; }
  };
  /** Marca no endereço os desenhos que vale a pena refazer. A janela não lê arquivos do projeto, só os mostra. */
  async function marcarPesados(pasta: string, resultados: Resultados): Promise<Resultados> {
    return Object.fromEntries(await Promise.all(Object.entries(resultados).map(async ([id, r]) => {
      const graficos = await Promise.all(r.graficos.map(async g => await temFoto(pasta, basename(new URL(g).pathname)) ? g + MARCA_DE_PESADO : g));
      return [id, graficos.some((g, i) => g !== r.graficos[i]) ? { ...r, graficos } : r] as const;
    })));
  }
  /** Só os resultados que ainda valem para o código do projeto. */
  async function lerResultados(pasta: string, projeto: Projeto): Promise<Resultados> {
    try {
      const arquivo = await caminhoSeguro(pasta, '.rdarter/resultados.json');
      const salvo: unknown = JSON.parse(await readFile(arquivo, 'utf8'));
      if (!objeto(salvo) || !objeto(salvo.blocos)) return {};
      const versao = '?v=' + Math.round((await stat(arquivo)).mtimeMs), validos: Resultados = {};
      for (const { id, assinatura, limite } of assinaturas(projeto, obter().execucao.tempoLimitePadrao)) {
        const item = Object.hasOwn(salvo.blocos, id) ? salvo.blocos[id] : undefined;
        if (!objeto(item) || item.assinatura !== assinatura || !objeto(item.resultado) || !Array.isArray(item.resultado.graficos)) continue;
        if (item.resultado.status === 'tempo' && item.limite !== limite) continue;
        const graficos = item.resultado.graficos.filter(g => typeof g === 'string' && /^[\w-]+\.(?:png|svg)$/.test(g))
          .map(g => enderecoDeArquivo(pasta, '.rdarter/figuras/' + g) + versao);
        const pronto = { [id]: { ...item.resultado, graficos } };
        if (validarResultados(pronto)) Object.assign(validos, pronto);
      }
      return validos;
    } catch { return {}; }
  }
  async function guardarResultados(pasta: string, projeto: Projeto, resultados: Resultados) {
    const blocos: Record<string, unknown> = {};
    for (const { id, assinatura, limite } of assinaturas(projeto, obter().execucao.tempoLimitePadrao)) {
      const r = Object.hasOwn(resultados, id) ? resultados[id] : undefined;
      // Só o nome do gráfico: a pasta pode ser copiada ou mudar de lugar.
      if (r) blocos[id] = { assinatura, limite: r.status === 'tempo' ? limite : undefined, resultado: { ...r, graficos: r.graficos.map(g => basename(new URL(g).pathname)) } };
    }
    await garantirFiguras(pasta);
    await gravar(await caminhoSeguro(pasta, '.rdarter/resultados.json'), JSON.stringify({ versao: 1, blocos }));
  }

  async function resumir(pasta: string): Promise<ResumoDeProjeto> {
    const { projeto } = await ler(pasta), codigos = codigosDe(projeto);
    const resultados = await confiavel(pasta) ? await lerResultados(pasta, projeto) : {};
    visiveis.add(pasta);
    return {
      pasta, projeto, resultados, titulo: projeto.titulo, paginas: projeto.secoes.length, blocosR: codigos.length,
      erros: Object.values(resultados).filter(r => r.status !== 'ok').length,
      testado: codigos.every(b => (b.tipo === 'codigo' && b.executar === false) || resultados[b.id]),
      editadoEm: (await stat(join(pasta, 'projeto.json'))).mtime.toISOString(),
    };
  }
  async function listar() {
    const raiz = await raizDosProjetos(), elementos = await realpath(obter().pastas.elementos).catch(() => null);
    const nomes = (await readdir(raiz, { withFileTypes: true })).filter(i => i.isDirectory() && !i.name.startsWith('.')).map(i => join(raiz, i.name));
    const pastas = new Set([...obter().recentes, ...nomes]);
    if (elementos) pastas.delete(elementos);
    // Um projeto estragado não esconde os outros.
    const lidos = await Promise.all([...pastas].map(p => resumir(p).catch(() => null)));
    return lidos.filter(r => r !== null);
  }

  // ----- Abrir e gravar -----
  async function abrir(pasta: string, escolha: EscolhaDeAbertura): Promise<TentativaDeAbrir> {
    const lido = await ler(pasta), blocosR = codigosDe(lido.projeto).length;
    if (confianca.get(pasta) === 'vazio') confianca.delete(pasta);
    if (escolha === 'confiar') {
      if (await restrito(pasta)) await unlink(await caminhoSeguro(pasta, restricao));
      confianca.set(pasta, 'sim');
    }
    else if (escolha === 'sem-rodar' && blocosR) confianca.delete(pasta);
    else if (!blocosR && !await confiavel(pasta)) confianca.set(pasta, 'vazio');
    const podeRodar = await confiavel(pasta);
    if (!podeRodar && escolha === 'perguntar')
      return { situacao: 'precisa-confirmar', arquivo: join(pasta, 'projeto.json'), titulo: lido.projeto.titulo, blocosR };
    let { marca } = lido;
    if (lido.migrou) {
      await guardarOriginal(pasta, lido.dados);
      marca = await gravarProjeto(pasta, lido.projeto);
    }
    abertas.add(pasta);
    visiveis.add(pasta);
    // Perder a lista de recentes não pode impedir a abertura.
    await recente(pasta).catch(() => {});
    const resultados = podeRodar ? await marcarPesados(pasta, await lerResultados(pasta, lido.projeto)) : {};
    return { situacao: 'aberto', aberto: { pasta, projeto: lido.projeto, resultados, semRodar: !podeRodar, avisos: lido.avisos, marca } };
  }
  async function guardarOriginal(pasta: string, dados: Buffer) {
    for (let n = 1; ; n++) {
      const arquivo = await caminhoSeguro(pasta, n === 1 ? 'projeto.v1.json' : `projeto.v1 ${n}.json`);
      const anterior = await readFile(arquivo).catch(e => { if (!erroDe(e, 'ENOENT')) throw e; return null; });
      if (anterior?.equals(dados)) return;
      if (!anterior) return gravar(arquivo, dados);
    }
  }
  async function gravarProjeto(pasta: string, projeto: Projeto) {
    const texto = JSON.stringify(projeto, null, 2);
    await gravar(await caminhoSeguro(pasta, 'projeto.json'), texto);
    return impressaoDigital(texto);
  }
  async function pastaDoArquivo(arquivo: string) {
    // Numa pasta aberta, projeto.json pode ter sumido e ainda assim a mensagem precisa ser clara.
    const real = await realpath(arquivo).catch(() => { throw new Falha('Este projeto não está mais na pasta.', 'nao-e-projeto'); });
    if (basename(real) === 'projeto.json') return dirname(real);
    let lido: unknown;
    try { lido = JSON.parse(await readFile(real, 'utf8')); } catch { throw new Falha(NAO_E_PROJETO, 'nao-e-projeto'); }
    if (!validarProjeto(migrarProjeto(lido).projeto).ok) throw new Falha(NAO_E_PROJETO, 'nao-e-projeto');
    throw new Falha('Cada projeto fica em uma pasta só dele. Ponha este arquivo em uma pasta com o nome projeto.json e abra de novo.', 'nao-e-projeto');
  }
  type Documento = Awaited<ReturnType<typeof lerDocumento>> & { arquivo: string; origem: string };
  let pendente: Documento | undefined;
  async function abrirArquivo(arquivo: string, escolha: EscolhaDeAbertura, escolhido = false): Promise<TentativaDeAbrir> {
    const anterior = pendente;
    pendente = undefined;
    if (!/\.(r|rmd|qmd)$/i.test(arquivo)) return abrir(await pastaDoArquivo(arquivo), escolha);
    let documento: Documento;
    if (escolhido) {
      const real = await realpath(arquivo);
      documento = { arquivo, origem: dirname(real), ...await lerDocumento(real, arquivo) };
    } else {
      if (!anterior || anterior.arquivo !== arquivo) throw new Falha('Escolha o documento em Abrir arquivo.');
      documento = anterior;
    }
    const { projeto, origem, avisos } = documento;
    const blocosR = codigosDe(projeto).length;
    if (escolha === 'perguntar' && blocosR && obter().seguranca.avisarProjetoDesconhecido && !await emPastaConfiavel(origem)) {
      pendente = documento;
      return { situacao: 'precisa-confirmar', arquivo, titulo: projeto.titulo, blocosR };
    }
    const aberto = await criar(projeto, { origem, avisos, semRodar: escolha === 'sem-rodar' });
    return { situacao: 'aberto', aberto };
  }

  /** Reserva a pasta no próprio mkdir: dois pedidos ao mesmo tempo nunca recebem a mesma. */
  async function novaPasta(raiz: string, titulo: string) {
    const nome = nomeSeguro(titulo || 'Sem título');
    for (let n = 1; ; n++) {
      const pasta = join(raiz, n === 1 ? nome : `${nome} ${n}`);
      try { await mkdir(pasta); return pasta; }
      catch (e) { if (!erroDe(e, 'EEXIST')) throw e; }
    }
  }
  /** Copia para a pasta as imagens do app que faltam. A que já está lá pode ser da pessoa, e fica. */
  async function trazerImagens(pasta: string, projeto: Projeto): Promise<string[]> {
    const faltam: string[] = [];
    for (const nome of imagensDoApp(projeto)) {
      const lugar = await caminhoSeguro(pasta, imagemDoApp(nome));
      if (await existe(lugar)) continue;
      const dados = d.imagensDoApp ? await readFile(join(d.imagensDoApp, nome + '.jpg')).catch(e => { if (!erroDe(e, 'ENOENT')) throw e; return null; }) : null;
      if (!dados) { faltam.push(nome); continue; }
      await mkdir(dirname(lugar), { recursive: true });
      await gravar(lugar, dados);
    }
    return faltam.length ? [`Não encontrei no app a imagem ${faltam.join(', ')}. Escolha outra no painel.`] : [];
  }

  async function criar(entrada: Projeto, importacao?: { origem: string; avisos: string[]; semRodar: boolean }): Promise<ProjetoAberto> {
    const r = validarProjeto(entrada);
    if (!r.ok) throw new Falha(r.mensagem);
    const pasta = await novaPasta(await raizDosProjetos(), r.projeto.titulo);
    try {
      const semRodar = importacao?.semRodar ?? false;
      const avisos = r.avisos.concat(importacao?.avisos ?? []);
      if (importacao) await copiarRecursos(importacao.origem, pasta, r.projeto, avisos);
      avisos.push(...await trazerImagens(pasta, r.projeto));
      if (semRodar) {
        await mkdir(await caminhoSeguro(pasta, '.rdarter'));
        await gravar(await caminhoSeguro(pasta, restricao), '1');
      }
      // Só fica visível na lista quando os recursos e a restrição já estão no disco.
      const marca = await gravarProjeto(pasta, r.projeto);
      abertas.add(pasta);
      visiveis.add(pasta);
      if (!semRodar) confianca.set(pasta, 'sim');
      await recente(pasta).catch(() => {});
      return { pasta, projeto: r.projeto, resultados: {}, semRodar, avisos, marca };
    } catch (e) { await rm(pasta, { recursive: true, force: true }); throw e; }
  }

  async function guardarVersao(pasta: string, dados: Buffer, sempre: boolean) {
    const historico = await caminhoSeguro(pasta, '.rdarter/historico');
    await mkdir(historico, { recursive: true });
    const versoes = (await readdir(historico)).flatMap(n => /^\d+\.json$/.test(n) ? [parseInt(n, 10)] : []).sort((a, b) => a - b);
    const agora = Math.max(Date.now(), (versoes.at(-1) ?? 0) + 1);
    if (!sempre && versoes.length && agora - versoes.at(-1)! < CINCO_MINUTOS) return;
    await gravar(await caminhoSeguro(pasta, `.rdarter/historico/${agora}.json`), dados);
    for (const velha of versoes.slice(0, Math.max(0, versoes.length + 1 - VERSOES)))
      await unlink(await caminhoSeguro(pasta, `.rdarter/historico/${velha}.json`));
  }
  async function salvar(pasta: string, projeto: Projeto, vista: string, forcar = false) {
    await exigir(pasta, false);
    const r = validarProjeto(projeto);
    if (!r.ok) throw new Falha(r.mensagem);
    if (!await existe(pasta)) throw new Falha('A pasta do projeto não existe mais.');
    const atual = await readFile(await caminhoSeguro(pasta, 'projeto.json')).catch(e => { if (!erroDe(e, 'ENOENT')) throw e; return null; });
    const mudou = atual !== null && impressaoDigital(atual) !== vista;
    if (mudou && !forcar) throw new Falha('O arquivo mudou fora do app.', 'conflito');
    // A versão que a pessoa mandou substituir só continua existindo aqui: sem a cópia, não grava.
    if (atual) await guardarVersao(pasta, atual, mudou).catch(e => { if (mudou) throw e; });
    // Uma página de modelo pode entrar em um documento que já existe.
    await trazerImagens(pasta, r.projeto);
    return { pasta, marca: await gravarProjeto(pasta, r.projeto) };
  }

  /** Só mexe em pasta de projeto que está direto em uma pasta de projetos do app. */
  async function exigirDoApp(pasta: string) {
    const raizes = await Promise.all([obter().pastas.projetos, ...obter().seguranca.pastasConfiaveis].map(p => realpath(p).catch(() => null)));
    if (await realpath(pasta) !== pasta || !raizes.includes(dirname(pasta)) || !await existe(join(pasta, 'projeto.json')))
      throw new Falha('Este projeto está fora da pasta do RDarter. Para excluir, use o gerenciador de arquivos.');
    const { projetos, elementos } = obter().pastas;
    for (const [guardada, nome] of [[projetos, 'dos projetos'], [elementos, 'dos elementos']] as const) {
      const real = await realpath(guardada).catch(() => null);
      if (real && dentro(pasta, real)) throw new Falha(`A pasta ${nome} fica dentro deste projeto e iria junto para a lixeira. Escolha outra em Configurações antes de excluir.`);
    }
    const outro = await projetoDentro(pasta);
    if (outro) throw new Falha(`Há outro projeto dentro deste, e ele iria junto para a lixeira: ${relative(pasta, outro).split(sep).join('/')}. Mude-o de lugar antes de excluir.`);
  }

  /** Uma cópia sem um dos arquivos pareceria completa. Por isso para, e diz qual foi. */
  function falhaNaCopia(e: unknown, pasta: string, caminho: string): never {
    if (e instanceof Falha || erroDe(e, 'ENOSPC')) throw e;
    const nome = relative(pasta, caminho).split(sep).join('/');
    throw new Falha(['EACCES', 'EPERM'].some(c => erroDe(e, c)) ? `Não consegui ler “${nome}”: falta permissão. O projeto não foi duplicado.`
      : `Não consegui copiar “${nome}”. O projeto não foi duplicado.`, undefined, String(e));
  }
  /** Copia arquivo por arquivo, sem atalhos, projetos guardados dentro nem gravações pela metade. `pasta` é a do projeto. */
  async function copiarPasta(pasta: string, origem: string, destino: string, sinal: AbortSignal) {
    for (const item of await readdir(origem, { withFileTypes: true }).catch(e => falhaNaCopia(e, pasta, origem))) {
      sinal.throwIfAborted();
      const de = join(origem, item.name), para = join(destino, item.name);
      if (origem === pasta && (item.name === '.rdarter' || item.name === 'projeto.json')) continue;
      if (item.isFile() && !/^[\da-f-]{36}\.tmp$/.test(item.name)) await copyFile(de, para, constants.COPYFILE_FICLONE).catch(e => falhaNaCopia(e, pasta, de));
      // A pasta dos projetos pode estar aqui dentro, com a própria cópia.
      if (!item.isDirectory() || de === destino || dentro(de, destino) || await existe(join(de, 'projeto.json'))) continue;
      await mkdir(para);
      await copiarPasta(pasta, de, para, sinal);
    }
  }
  async function duplicar(pasta: string) {
    const parar = new AbortController();
    // Só o começo passa pela fila: uma pasta grande seguraria as gravações do projeto aberto.
    const comeco = emFila(async () => {
      const { projeto } = await ler(pasta);
      // A cópia nasce em pasta confiável: copiar sem perguntar liberaria o código de um desconhecido.
      if (codigosDe(projeto).length && !await confiavel(pasta)) throw new Falha('Abra o projeto e confirme que confia nele antes de duplicar.', 'nao-confiavel');
      const titulo = projeto.titulo + ' (cópia)', nova = await novaPasta(await raizDosProjetos(), titulo);
      try {
        const figuras = await caminhoSeguro(pasta, '.rdarter/figuras'), resultados = await caminhoSeguro(pasta, '.rdarter/resultados.json');
        if (await existe(figuras)) {
          await mkdir(join(nova, '.rdarter/figuras'), { recursive: true });
          await copiarPasta(pasta, figuras, join(nova, '.rdarter/figuras'), parar.signal);
          if (await existe(resultados)) await copyFile(resultados, join(nova, '.rdarter/resultados.json')).catch(e => falhaNaCopia(e, pasta, resultados));
        }
      } catch (e) { await rm(nova, { recursive: true, force: true }); throw e; }
      return { nova, projeto: { ...projeto, titulo } };
    });
    const fim = comeco.then(async ({ nova, projeto }) => {
      try {
        await copiarPasta(pasta, pasta, nova, parar.signal);
        // Por último: até aqui a lista não mostra a cópia pela metade.
        await gravarProjeto(nova, projeto);
        return await resumir(nova);
      } catch (e) {
        await rm(nova, { recursive: true, force: true });
        if (parar.signal.aborted) throw new Falha('A cópia foi interrompida.', 'cancelado');
        if (erroDe(e, 'ENOSPC')) throw new Falha('Não há espaço no disco para copiar o projeto.', undefined, String(e));
        throw e;
      }
    });
    const copia = { parar, fim };
    copias.add(copia);
    try { return await fim; } finally { copias.delete(copia); }
  }

  async function importarImagem(pasta: string, solto?: ArquivoSolto) {
    await exigir(pasta, false);
    if (!solto) {
      const [arquivo] = await d.escolher('imagem');
      if (!arquivo) return null;
      solto = await lerSolto(arquivo);
    }
    let tipo: string;
    try { tipo = tipoImagem(solto.dados); } catch { throw new Falha(`“${solto.nome}” não é uma imagem que o RDarter consegue ler.`); }
    return emFila(() => guardarImagem(pasta, solto, '.' + ({ jpeg: 'jpg', 'svg+xml': 'svg' }[tipo] ?? tipo)));
  }
  async function importarFonte(pasta: string, solto?: ArquivoSolto): Promise<FonteDoProjeto | null> {
    await exigir(pasta, false);
    if (!solto) {
      const [arquivo] = await d.escolher('fonte');
      if (!arquivo) return null;
      solto = await lerSolto(arquivo);
    }
    let lida: DadosDaFonte;
    try { lida = lerFonte(solto.dados); } catch { throw new Falha(`“${solto.nome}” não é uma fonte que o RDarter consegue ler. Use TTF, OTF, WOFF ou WOFF2.`); }
    const { arquivo } = await emFila(() => guardarImagem(pasta, solto, '.' + lida.formato, 'fontes'));
    const nome = lida.nome ?? (basename(arquivo, extname(arquivo)).replace(/^[^\p{L}\d]+/u, '').slice(0, 80) || 'Fonte importada');
    return { nome, arquivo, peso: lida.peso, ...(lida.pesoMaximo && { pesoMaximo: lida.pesoMaximo }), italico: lida.italico };
  }
  async function guardarImagem(pasta: string, solto: ArquivoSolto, final: string, em = 'imagens') {
    await mkdir(await caminhoSeguro(pasta, em), { recursive: true });
    const nome = nomeSeguro(basename(solto.nome, extname(solto.nome)).normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'imagem');
    for (let n = 1; ; n++) {
      const relativo = em + '/' + (n === 1 ? nome : `${nome}-${n}`) + final, destino = await caminhoSeguro(pasta, relativo);
      const igual = await readFile(destino).catch(e => { if (!erroDe(e, 'ENOENT')) throw e; return null; });
      if (igual && !igual.equals(solto.dados)) continue;
      if (!igual) await gravar(destino, solto.dados);
      return { arquivo: relativo };
    }
  }

  /** Uma pasta nova dentro de `lugar`, com o .qmd, as imagens, as fontes e o estilo. */
  async function exportarQmd(pasta: string, entrada: Projeto, lugar: string, titulo: string) {
    await exigir(pasta, false);
    const projeto = await prepararProjeto(entrada, listarElementos, d.limpar);
    const nome = nomeSeguro(titulo), destino = await novaPasta(await realpath(lugar), nome + ' (qmd)'), arquivo = join(destino, nome + '.qmd');
    try {
      const daPagina = todosOsBlocos(projeto).flatMap(b => b.tipo === 'imagem' && b.arquivo ? [['a imagem', b.arquivo] as const] : []);
      for (const [o, relativo] of [...daPagina, ...(projeto.fontes ?? []).map(f => ['a fonte', f.arquivo] as const)]) {
        const origem = await caminhoSeguro(pasta, relativo).catch(() => null);
        if (!origem || !await existe(origem)) throw new Falha(`Não encontrei ${o} ${relativo}.`);
        await mkdir(dirname(join(destino, relativo)), { recursive: true });
        await copyFile(origem, join(destino, relativo), constants.COPYFILE_EXCL).catch(e => { if (!erroDe(e, 'EEXIST')) throw e; });
      }
      if (d.estilo) await gravar(join(destino, 'documento.css'), await fontesParaLevar(projeto, destino) + await readFile(d.estilo, 'utf8'));
      const texto = projetoParaQmd(projeto, {}, d.ajudantes ? await readFile(d.ajudantes, 'utf8') : '');
      await gravar(arquivo, d.estilo ? texto.replace('\n---\n', '\nformat:\n  html:\n    css: documento.css\n---\n') : texto);
    } catch (e) { await rm(destino, { recursive: true, force: true }); throw e; }
    exportados.add(arquivo);
    return arquivo;
  }
  /** Copia as fontes do app que o documento usa e devolve as regras delas e das importadas. */
  async function fontesParaLevar(projeto: Projeto, destino: string) {
    const regra = (nome: string, arquivo: string, peso: number | string, italico: boolean) => `@font-face { font-family: '${nome}'; font-weight: ${peso}; font-style: ${italico ? 'italic' : 'normal'}; src: url('${arquivo.split('/').map(encodeURIComponent).join('/')}'); }\n`;
    let css = (projeto.fontes ?? []).map(f => regra(f.nome, f.arquivo, f.pesoMaximo ? `${f.peso} ${f.pesoMaximo}` : f.peso, f.italico)).join('');
    if (!d.arquivoDaFonte) return css;
    await mkdir(join(destino, 'fontes'), { recursive: true });
    for (const f of fontesUsadas(projeto)) for (const [italico, pesos] of [[false, f.pesos], [true, f.italico]] as const) for (const peso of pesos) {
      if (![400, 700].includes(peso) && !todosOsBlocos(projeto).some(b => b.estilo?.fonte === f.nome && b.estilo.peso === peso)) continue;
      const origem = d.arquivoDaFonte(f, peso, italico);
      await gravar(join(destino, 'fontes', basename(origem)), await readFile(origem));
      css += regra(f.nome === 'Times New Roman' ? 'Tinos' : f.nome, 'fontes/' + basename(origem), peso, italico);
    }
    return css;
  }

  // ----- Onde salvar -----
  /** A janela só grava em pastas que o app sugeriu ou que a pessoa escolheu no sistema, e isso vale até o app fechar. */
  const lugares = new Set<string>();
  let ultimoLugar: string | null = null;
  const curta = (pasta: string) => d.pastaCurta?.(pasta) ?? pasta;
  async function sugerirDestino(pasta: string, projeto: Projeto): Promise<SugestaoDeDestino> {
    await exigir(pasta, false);
    const padrao = await destinoPdf(pasta, projeto), escolhido = ultimoLugar && await existe(ultimoLugar) ? ultimoLugar : null, lugar = escolhido ?? dirname(padrao);
    lugares.add(lugar);
    return { pasta: lugar, pastaCurta: curta(lugar), nome: lugar === dirname(padrao) ? basename(padrao, '.pdf') : nomeSeguro(projeto.titulo) };
  }
  async function escolherPasta(atual: string) {
    const [escolhida] = await d.escolher('salvar', atual);
    if (!escolhida) return null;
    const lugar = await realpath(escolhida);
    lugares.add(lugar);
    ultimoLugar = lugar;
    return { pasta: lugar, pastaCurta: curta(lugar) };
  }
  /** Caminho sem a extensão. Recusa a pasta que ninguém escolheu e avisa antes de trocar um arquivo que o app não gerou. */
  async function resolverDestino(pasta: string, { pasta: lugar, nome, tipo, substituir }: DestinoDoArquivo) {
    if (!lugares.has(lugar)) throw new Falha('Escolha a pasta de novo.');
    if (!await existe(lugar)) throw new Falha('A pasta escolhida não existe mais. Escolha outra.');
    const base = nomeSeguro(nome.trim().replace(new RegExp(`\\.${tipo}$`, 'i'), '')), arquivo = join(lugar, base + '.' + tipo);
    if (tipo === 'qmd') return join(lugar, base);
    await caminhoSeguro(lugar, base + '.' + tipo);
    if (substituir) return join(lugar, base);
    if (tipo === 'png') {
      const iguais = new RegExp('^' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(-\\d+)?\\.png$', 'i');
      if ((await readdir(lugar)).some(n => iguais.test(n))) throw new Falha(`Já existem imagens com o nome “${base}” nesta pasta.`, 'existe');
    } else if (await existe(arquivo)) {
      const meus = await meusPdfs(pasta, lugar), meu = Object.hasOwn(meus, basename(arquivo)) && await readFile(arquivo).then(impressaoDigital, () => null) === meus[basename(arquivo)];
      if (!meu) throw new Falha(`Já existe um arquivo chamado “${basename(arquivo)}” nesta pasta.`, 'existe');
    }
    return join(lugar, base);
  }

  // ----- PDF -----
  /** A impressão digital de cada PDF que este projeto gerou em `lugar`. Vazio se o registro é de outra pasta. */
  async function meusPdfs(pasta: string, lugar: string): Promise<Record<string, unknown>> {
    const salvo: unknown = await readFile(await caminhoSeguro(pasta, '.rdarter/pdf.json'), 'utf8').then(JSON.parse).catch(() => null);
    if (!objeto(salvo) || typeof salvo.pasta !== 'string' || !objeto(salvo.arquivos)) return {};
    // O registro viaja com a pasta. Se a de antes ainda existe, esta é uma cópia; se sumiu, foi renomeada ou mudou de lugar.
    const meu = lugar === pasta || salvo.pasta === pasta || !await existe(join(salvo.pasta, 'projeto.json'));
    return meu ? salvo.arquivos : {};
  }
  /** O PDF fica ao lado da pasta do projeto e nunca substitui o de outro projeto nem um que mudou fora do app. */
  async function destinoPdf(pasta: string, projeto: Projeto) {
    const raiz = await raizDosProjetos().catch(() => null), lugar = raiz === dirname(pasta) ? raiz : pasta;
    const meus = await meusPdfs(pasta, lugar);
    for (let n = 1; ; n++) {
      const nome = nomeSeguro(projeto.titulo) + (n === 1 ? '' : ' ' + n) + '.pdf', arquivo = join(lugar, nome);
      if (await existe(arquivo) && (!Object.hasOwn(meus, nome) || await readFile(arquivo).then(impressaoDigital, () => null) !== meus[nome])) continue;
      return caminhoSeguro(lugar, nome);
    }
  }
  /** Chame depois de gravar o PDF: é o que permite atualizar o mesmo arquivo na próxima vez. */
  async function registrarPdf(pasta: string, arquivo: string, pdf: Buffer) {
    const arquivos = { ...await meusPdfs(pasta, dirname(arquivo)), [basename(arquivo)]: impressaoDigital(pdf) };
    await gravar(await caminhoSeguro(pasta, '.rdarter/pdf.json'), JSON.stringify({ versao: 1, pasta, arquivos }));
  }

  const projeto: PonteRDarter['projeto'] = {
    listar: () => responder(listar),
    abrir: pasta => responder(() => emFila(() => abrirArquivo(join(pasta, 'projeto.json'), 'perguntar'))),
    escolherArquivo: () => responder(async () => {
      pendente = undefined;
      const [arquivo] = await d.escolher('projeto');
      if (!arquivo) throw new Falha('Nenhum arquivo escolhido.', 'cancelado');
      return emFila(() => abrirArquivo(arquivo, 'perguntar', true));
    }),
    marca: pasta => responder(async () => { await exigir(pasta, false); return impressaoDigital(await readFile(await caminhoSeguro(pasta, 'projeto.json'))); }),
    abrirArquivo: (arquivo, escolha) => responder(() => emFila(() => abrirArquivo(arquivo, escolha))),
    criar: p => responder(() => criar(p)),
    salvar: (...args) => responder(() => emFila(() => salvar(...args))),
    duplicar: pasta => responder(() => duplicar(pasta)),
    excluir: pasta => responder(() => emFila(async () => {
      await exigirDoApp(pasta);
      try { await d.lixeira(pasta); }
      catch (e) { throw new Falha('Não consegui mandar o projeto para a lixeira. Ele continua na pasta.', undefined, String(e)); }
      abertas.delete(pasta); visiveis.delete(pasta); confianca.delete(pasta);
      return null;
    })),
    importarImagem: (...args) => responder(() => importarImagem(...args)),
    importarFonte: (...args) => responder(() => importarFonte(...args)),
  };
  const modelo = criarPaginas({ dados: d.dados, exigir: pasta => exigir(pasta, false), limpar: d.limpar, lixeira: d.lixeira });
  return {
    projeto, elemento, modelo, configuracoes, sugerirDestino, escolherPasta, resolverDestino, exportarQmd, obter, definirR, exigir, emPastaConfiavel, garantirFiguras, listarElementos, lerResultados, guardarResultados, destinoPdf, registrarPdf,
    servir: (endereco: string) => servirImagem(endereco, visiveis),
    exportado: (arquivo: string) => exportados.has(arquivo),
    /** Onde a tela Criar elemento, em Função em R roda a função, fora de qualquer documento. */
    async lugarDeExperimentar() {
      await mkdir(join(d.dados, 'experimento'), { recursive: true });
      const pasta = await realpath(join(d.dados, 'experimento'));
      await garantirFiguras(pasta);
      visiveis.add(pasta);
      return pasta;
    },
    /** Interrompe as cópias e espera as gravações em andamento. */
    async terminar() {
      for (const c of copias) c.parar.abort();
      await Promise.allSettled([...copias].map(c => c.fim));
      await fila;
      // Por último: abrir ou criar um projeto também muda a lista de recentes.
      await terminarConfiguracoes();
    },
  };
}

/** Como a pessoa reconhece a pasta: a partir da pasta pessoal, com barras comuns. */
export function pastaCurta(pasta: string, pessoal: string) {
  const parte = relative(pessoal, pasta);
  return !parte || isAbsolute(parte) || parte.startsWith('..') ? pasta : parte.split(sep).join('/');
}
