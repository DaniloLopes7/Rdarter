import { mkdir, readFile, realpath, rmdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join } from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { localizarR, verificar } from '../app/ambiente';
import { caminhoSeguro, erroDe, Falha, foraDoPacote } from '../app/disco';
import { lerSolto } from '../app/elementos';
import { criarDisco } from '../app/projetos';
import { SessaoR } from '../app/r-sessao';
import { DESLIGADO, type ArquivoExportado, type PaginasDesenhadas, type Trabalho } from '../app/pedido-de-trabalho';
import { PAGINA_PADRAO, rodaR, todosOsBlocos } from '../nucleo/blocos';
import type { EventoDeResultado, ProjetoAberto, Resposta, TipoDeArquivo } from '../nucleo/contrato';
import { aplicarEdicoes, type Edicao } from '../nucleo/edicoes';
import { camposDoHtml, elementoParaBloco, nomeDoElemento, problemaDoCss } from '../nucleo/elemento';
import { lerFuncao } from '../nucleo/funcao-r';
import type { Elemento, Projeto, ResultadoDeBloco } from '../nucleo/tipos';
import { sobrasDoModelo } from '../nucleo/montar';
import { montarQuadro, type PecaPedida } from '../nucleo/montar-quadro';
import { problemasDeFonte, revisar, type Revisao } from '../nucleo/revisao';

type Resultados = Record<string, ResultadoDeBloco>;
type Disco = Awaited<ReturnType<typeof criarDisco>>;
export interface DependenciasDaOficina {
  /** Pasta com `r/`, `estilos/` e `app/`. */
  raiz: string; dados: string; versao: string;
  /** Pede um trabalho ao Chromium e entrega a resposta a `usar` enquanto os arquivos ainda existem. */
  chromium<T, R>(trabalho: Trabalho, usar: (valor: T) => R | Promise<R>, sinal?: AbortSignal): Promise<R>;
  localizar?: typeof localizarR;
}
export interface ImagemPng { titulo: string; png: Buffer }
export interface NovoElemento {
  tipo?: 'html' | 'funcao'; nome?: string; rotulo: string; substituir?: boolean;
  html?: string; css?: string; exemplo?: Record<string, string>;
  largura?: number; altura?: number; fundo?: string; cor?: string; pecas?: PecaPedida[];
  r?: string; icone?: string;
}

const valor = <T>(r: Resposta<T>): T => { if (!r.ok) throw new Falha(r.mensagem, r.codigo, r.detalhes); return r.valor; };
const prevista = <T>(acao: () => T): T => { try { return acao(); } catch (e) { throw new Falha(e instanceof Error ? e.message : String(e)); } };

/** Um agente de cada vez entre ler e gravar o mesmo projeto. Pasta criada com `mkdir` só nasce uma vez, mesmo entre processos. */
async function comTrava<T>(pasta: string, acao: () => Promise<T>): Promise<T> {
  const trava = await caminhoSeguro(pasta, '.rdarter/agentes.trava'), limite = Date.now() + 10_000;
  await mkdir(dirname(trava), { recursive: true });
  for (;;) {
    try { await mkdir(trava); break; }
    catch (e) { if (!erroDe(e, 'EEXIST')) throw e; }
    // Quem criou caiu no meio: a gravação leva milésimos de segundo.
    const idade = await stat(trava).then(s => Date.now() - s.mtimeMs, () => 0);
    if (idade > 15_000) { await rmdir(trava).catch(() => {}); continue; }
    if (Date.now() > limite) throw new Falha('Outro agente está gravando este projeto. Tente de novo em alguns segundos.');
    await esperar(40);
  }
  try { return await acao(); } finally { await rmdir(trava).catch(() => {}); }
}

/** O que um agente de IA pode fazer. Tudo passa pelas mesmas funções do app, e só nas pastas confiáveis. */
export function criarOficina(d: DependenciasDaOficina) {
  let sessao: { r: string; ela: SessaoR } | undefined, aoReceber: (e: EventoDeResultado) => void = () => {}, pedido = 0, filaDoR: Promise<unknown> = Promise.resolve();
  /** O id é o nome do bloco no R, e nunca é reaproveitado, nem o de um bloco que o agente removeu. */
  const usados = new Map<string, Set<string>>();
  /** O que o agente já viu de cada projeto. Uma página que não mudou desde então continua vista. */
  const vistas = new Map<string, { marca: string; atuais: string[]; vistas: Map<number, { digital: string; problemas: number }>; problemasNosBlocos: number }>();

  /** Lê as configurações de novo a cada pedido: desligar a chave vale na hora. */
  async function entrar(): Promise<Disco> {
    const recusar = async () => { throw new Falha('Isso só a pessoa faz, no RDarter.'); };
    const disco = await criarDisco({
      dados: d.dados, documentos: homedir(), somenteLer: true, imagensDoApp: join(d.raiz, 'modelos'), lixeira: recusar, escolher: recusar, abrirPasta: recusar, separar: recusar,
      limpar: trechos => d.chromium<string[], string[]>({ tipo: 'limpar', trechos }, v => v),
    }).catch(e => { throw erroDe(e, 'ENOENT') ? new Falha('Abra o RDarter uma vez neste computador antes de usar os agentes de IA.') : e; });
    if (!disco.obter().agentes) throw new Falha(DESLIGADO);
    return disco;
  }
  async function conferirPasta(disco: Disco, pasta: string) {
    if (!isAbsolute(pasta)) throw new Falha('Use o caminho completo da pasta do projeto, como o que listar_projetos devolve.');
    const real = await realpath(pasta).catch(() => { throw new Falha('Não encontrei a pasta ' + pasta + '.'); });
    if (!await disco.emPastaConfiavel(real)) throw new Falha(`${pasta} está fora das pastas confiáveis do RDarter. Um agente só trabalha dentro delas: ${disco.obter().seguranca.pastasConfiaveis.join(', ')}.`, 'nao-confiavel');
    return real;
  }
  async function abrir(disco: Disco, pasta: string): Promise<ProjetoAberto> {
    const r = valor(await disco.projeto.abrir(await conferirPasta(disco, pasta)));
    if (r.situacao !== 'aberto') throw new Falha('Este projeto está sem permissão para rodar código. Peça para a pessoa abrir e confirmar no RDarter.', 'nao-confiavel');
    const vistos = usados.get(r.aberto.pasta) ?? new Set<string>();
    for (const s of r.aberto.projeto.secoes) { vistos.add(s.id); for (const b of s.blocos) vistos.add(b.id); }
    usados.set(r.aberto.pasta, vistos);
    return r.aberto;
  }

  /** Um teste por vez: os blocos dividem a mesma sessão do R. */
  function rodar(disco: Disco, pasta: string, projeto: Projeto, desde: string | undefined, sinal?: AbortSignal, aoAvancar?: (feitos: number) => void): Promise<Resultados> {
    const vez = filaDoR.then(async () => {
      sinal?.throwIfAborted();
      const r = await (d.localizar ?? localizarR)(disco.obter().r.caminho);
      if (!r) throw new Falha('Não encontrei o R. Peça para a pessoa conferir a instalação em Configurações, no RDarter.');
      if (sessao?.r !== r) { sessao?.ela.encerrar(); sessao = { r, ela: new SessaoR({ r, servidor: foraDoPacote(join(d.raiz, 'r/servidor.R')), emitir: e => aoReceber(e) }) }; }
      const { ela } = sessao!, resultados: Resultados = {}, cancelar = () => ela.cancelar();
      sinal?.addEventListener('abort', cancelar, { once: true });
      try {
        await new Promise<void>((ok, falhar) => {
          const meu = ++pedido;
          aoReceber = e => {
            if (e.pedido !== meu) return;
            if (e.tipo === 'bloco') { resultados[e.id] = e.resultado; return aoAvancar?.(Object.keys(resultados).length); }
            if (e.cancelado) falhar(new Falha('O teste foi cancelado.', 'cancelado'));
            else if (e.falha) falhar(new Falha('O R parou antes de terminar o teste.', undefined, e.falha));
            else ok();
          };
          ela.testar({ pedido: meu, pasta, projeto, ...(desde !== undefined && { desde }) }, disco.obter().execucao.tempoLimitePadrao);
        });
      } finally { sinal?.removeEventListener('abort', cancelar); }
      return resultados;
    });
    filaDoR = vez.catch(() => {});
    return vez;
  }
  async function lerPaginas({ total, paginas, juntas }: PaginasDesenhadas) {
    if (juntas) {
      const n = paginas.map(p => p.numero);
      return { total, imagens: n.length ? [{ titulo: `${n.length > 1 ? `Páginas ${n.slice(0, -1).join(', ')} e ${n.at(-1)}` : `Página ${n[0]}`} de ${total}`, png: await readFile(paginas[0]!.arquivo) }] : [] };
    }
    return { total, imagens: await Promise.all(paginas.map(async p => ({ titulo: `Página ${p.numero} de ${total}`, png: await readFile(p.arquivo) }))) };
  }
  type Vistas = typeof vistas extends Map<string, infer V> ? V : never;
  const faltaVer = (v: Vistas) => v.atuais.flatMap((digital, i) => (v.vistas.get(i + 1)?.digital === digital ? [] : [i + 1]));
  const acharElemento = (lista: readonly Elemento[], nome: string) => {
    const e = lista.find(x => x.nome === nome);
    if (!e) throw new Falha(`Não há elemento ${nome} na biblioteca. Há: ${lista.map(x => x.nome).join(', ')}.`);
    return e;
  };

  return {
    async situacao() {
      const disco = await entrar(), c = disco.obter();
      const { r, pandoc, pacotes, completo } = await verificar(c.r.caminho, d.versao);
      return { versao: d.versao, r, pandoc: pandoc?.versao ?? null, pacotes, completo, pastas: c.pastas, pastasConfiaveis: c.seguranca.pastasConfiaveis, tempoLimitePadrao: c.execucao.tempoLimitePadrao };
    },
    async listarProjetos() {
      const disco = await entrar(), lista = valor(await disco.projeto.listar()), ficam = await Promise.all(lista.map(p => disco.emPastaConfiavel(p.pasta)));
      return lista.filter((_, i) => ficam[i]).sort((a, b) => b.editadoEm.localeCompare(a.editadoEm));
    },
    async lerProjeto(pasta: string) { return abrir(await entrar(), pasta); },
    async criarProjeto(titulo: string, edicoes: readonly Edicao[] = []) {
      const disco = await entrar(), vazio: Projeto = { formato: 'rdarter/projeto', versao: 2, titulo, pagina: PAGINA_PADRAO, secoes: [{ id: 's1', modo: 'fluxo', blocos: [] }] };
      const elementos = edicoes.length ? await disco.listarElementos() : [], { projeto, novos, avisos, doExemplo } = prevista(() => aplicarEdicoes(vazio, edicoes, elementos));
      const { pasta, marca } = valor(await disco.projeto.criar(projeto));
      return { pasta, marca, novos, avisos, doExemplo };
    },
    async editarProjeto(pasta: string, edicoes: readonly Edicao[], marca?: string) {
      const disco = await entrar(), elementos = await disco.listarElementos();
      return comTrava(await conferirPasta(disco, pasta), async () => {
        const aberto = await abrir(disco, pasta);
        if (marca !== undefined && marca !== aberto.marca) throw new Falha('O projeto mudou depois que você o leu. Leia de novo antes de editar.', 'conflito');
        const { projeto, novos, avisos, doExemplo } = prevista(() => aplicarEdicoes(aberto.projeto, edicoes, elementos, usados.get(aberto.pasta)));
        for (const id of novos) usados.get(aberto.pasta)!.add(id);
        return { marca: valor(await disco.projeto.salvar(aberto.pasta, projeto, aberto.marca)).marca, novos, avisos, doExemplo };
      });
    },
    async testar(pasta: string, { desde, graficos = false }: { desde?: string; graficos?: boolean } = {}, sinal?: AbortSignal, aoAvancar?: (feitos: number, total: number) => void) {
      const disco = await entrar(), aberto = await abrir(disco, pasta), total = todosOsBlocos(aberto.projeto).filter(rodaR).length;
      if (desde !== undefined && !todosOsBlocos(aberto.projeto).some(b => b.id === desde && rodaR(b))) throw new Falha(`Não há bloco ${desde} que rode R no documento.`);
      await disco.exigir(aberto.pasta, true);
      const novos = await rodar(disco, aberto.pasta, aberto.projeto, desde, sinal, n => aoAvancar?.(n, total)), resultados = { ...(desde !== undefined && aberto.resultados), ...novos };
      await disco.guardarResultados(aberto.pasta, aberto.projeto, resultados);
      const imagens: ImagemPng[] = [];
      if (graficos) for (const [id, r] of Object.entries(resultados)) for (const [i, g] of r.graficos.entries()) {
        const nome = basename(new URL(g).pathname);
        // O modelo de visão só lê imagem de pontos. O gráfico em SVG aparece em ver_paginas.
        if (nome.endsWith('.png')) imagens.push({ titulo: `Gráfico ${i + 1} do bloco ${id}`, png: await readFile(await caminhoSeguro(aberto.pasta, '.rdarter/figuras/' + nome)) });
      }
      return { projeto: aberto.projeto, resultados, imagens };
    },
    async verPaginas(pasta: string, { paginas, dpi = 80 }: { paginas?: number[]; dpi?: number } = {}, sinal?: AbortSignal) {
      const disco = await entrar(), aberto = await abrir(disco, pasta);
      const semTeste = todosOsBlocos(aberto.projeto).filter(b => rodaR(b) && !(b.tipo === 'codigo' && b.executar === false) && !aberto.resultados[b.id]).map(b => b.id);
      const antigas = Object.fromEntries([...vistas.get(aberto.pasta)?.vistas ?? []].map(([n, v]) => [n, v.digital]));
      return d.chromium<PaginasDesenhadas, { semTeste: string[]; naoVistas: number[]; /** Já vistas, e iguais desde então. */ iguais: number[]; textoDoModelo: string[]; revisao: Revisao } & Awaited<ReturnType<typeof lerPaginas>>>({ tipo: 'ver', pasta: aberto.pasta, ...(paginas ? { paginas } : { juntas: { vistas: antigas } }), maximo: 12, dpi }, async r => {
        const revisao = revisar(aberto.projeto, r.folhas ?? [], r.medidas ?? {}), daPagina = (n: number) => revisao.corrigir.filter(c => c.startsWith(`Página ${n}: `)).length;
        const agora: Vistas = {
          marca: aberto.marca, atuais: Array.from({ length: r.total }, (_, i) => r.digitais?.[i] ?? aberto.marca), vistas: vistas.get(aberto.pasta)?.vistas ?? new Map(),
          problemasNosBlocos: revisao.corrigir.filter(c => !/^Página \d+: /.test(c)).length,
        };
        for (const p of r.paginas) agora.vistas.set(p.numero, { digital: agora.atuais[p.numero - 1]!, problemas: daPagina(p.numero) });
        vistas.set(aberto.pasta, agora);
        const naoVistas = faltaVer(agora), mostradas = new Set([...naoVistas, ...r.paginas.map(p => p.numero)]);
        return { semTeste, revisao, naoVistas, iguais: r.juntas ? agora.atuais.flatMap((_, i) => (mostradas.has(i + 1) ? [] : [i + 1])) : [], textoDoModelo: sobrasDoModelo(aberto.projeto), ...await lerPaginas(r) };
      }, sinal);
    },
    async exportar(pasta: string, formato: TipoDeArquivo, { nome, substituir }: { nome?: string; substituir?: boolean } = {}, sinal?: AbortSignal) {
      const disco = await entrar(), aberto = await abrir(disco, pasta);
      const visto = vistas.get(aberto.pasta), atual = visto?.marca === aberto.marca ? visto : undefined, faltam = atual ? faltaVer(atual) : [], restam = atual ? atual.problemasNosBlocos + atual.atuais.reduce((n, _, i) => n + (atual.vistas.get(i + 1)?.problemas ?? 0), 0) : 0;
      const aviso = !atual ? 'O documento mudou depois da última vez que você viu as páginas. Use ver_paginas, corrija o que a revisão apontar e exporte de novo.'
        : faltam.length ? `Você não viu ${faltam.length === 1 ? 'a página' : 'as páginas'} ${faltam.join(', ')}. Use ver_paginas antes de dizer que ficou pronto.`
          : restam ? 'A última revisão ainda apontava problemas em corrigir. Corrija e exporte de novo, ou explique para a pessoa por que ficaram.' : undefined;
      return d.chromium<ArquivoExportado, ArquivoExportado & { aviso?: string }>({ tipo: 'exportar', pasta: aberto.pasta, formato, ...(nome && { nome }), ...(substituir && { substituir }) }, v => ({ ...v, ...(aviso && formato !== 'qmd' && { aviso }) }), sinal);
    },
    async importarImagem(pasta: string, { arquivo, dados, nome }: { arquivo?: string; dados?: string; nome?: string }) {
      const disco = await entrar(), aberto = await abrir(disco, pasta);
      if ((arquivo === undefined) === (dados === undefined)) throw new Falha('Mande o caminho em arquivo ou o conteúdo em dados, e não os dois.');
      if (arquivo !== undefined && !isAbsolute(arquivo)) throw new Falha('Use o caminho completo da imagem.');
      const solto = arquivo !== undefined ? await lerSolto(await conferirPasta(disco, arquivo)) : { nome: nome || 'imagem', dados: new Uint8Array(Buffer.from(dados!.replace(/^data:[^,]*,/, ''), 'base64')) };
      return valor(await disco.projeto.importarImagem(aberto.pasta, solto))!;
    },
    async listarElementos() { return (await entrar()).listarElementos(); },
    async lerElemento(nome: string) { return acharElemento(await (await entrar()).listarElementos(), nome); },
    async salvarElemento(e: NovoElemento) {
      const disco = await entrar(), lista = await disco.listarElementos(), nome = e.nome ?? nomeDoElemento(e.rotulo, lista.map(x => x.nome)), antigo = lista.find(x => x.nome === nome), avisos: string[] = [];
      if (antigo && !e.substituir) throw new Falha(`Já existe o elemento ${nome}. Para trocar, mande substituir: true. Os documentos que já o usam guardam a própria cópia.`, 'existe');
      const base = { formato: 'rdarter/elemento', versao: 2, nome, rotulo: e.rotulo } as const;
      if (e.tipo === 'funcao' || (e.tipo === undefined && e.r !== undefined)) {
        const funcao = lerFuncao(e.r ?? '');
        if (!funcao) throw new Falha('Falta em r o código com uma função, como grafico <- function(cor = "#1f5fbf") { … }.');
        // Um item que veio de fora continua esperando a pessoa, se o código é o mesmo.
        const conferir = antigo?.tipo === 'funcao' && antigo.conferir && antigo.r === e.r;
        return { elemento: valor(await disco.elemento.salvar({ ...base, tipo: 'funcao', r: e.r!, icone: e.icone ?? 'item', ...(conferir && { conferir: true }) })), avisos };
      }
      if ((e.html === undefined) === (e.pecas === undefined)) throw new Falha('Mande html e css, ou a lista de pecas, e não os dois.');
      const desenho = e.pecas ? prevista(() => montarQuadro({ largura: e.largura, altura: e.altura, fundo: e.fundo, cor: e.cor, pecas: e.pecas! })) : { html: e.html!, css: e.css ?? '', exemplo: {} };
      const campos = camposDoHtml(desenho.html), exemplo = { ...desenho.exemplo, ...e.exemplo }, sobram = Object.keys(exemplo).filter(c => !campos.includes(c)), faltam = campos.filter(c => !Object.hasOwn(exemplo, c));
      for (const c of sobram) delete exemplo[c];
      for (const c of faltam) exemplo[c] = '';
      if (sobram.length) avisos.push(`O exemplo tinha campos que não estão no HTML, e eles ficaram de fora: ${sobram.join(', ')}.`);
      if (faltam.length) avisos.push(`Estes campos ficaram sem exemplo e aparecem vazios: ${faltam.join(', ')}.`);
      const problema = desenho.css.trim() ? problemaDoCss(desenho.css) : null;
      if (problema) avisos.push(problema + '.');
      avisos.push(...problemasDeFonte(desenho.css));
      if (/<(?:script|style|iframe|object|embed|link|template)\b|\son\w+\s*=/i.test(desenho.html)) avisos.push('O RDarter tira script, style, iframe e eventos do HTML. Ponha o estilo em css.');
      return { elemento: valor(await disco.elemento.salvar({ ...base, tipo: 'html', html: desenho.html, css: desenho.css, campos, exemplo })), avisos };
    },
    async verElemento(nome: string, { meia = false, folha = false, dados = {}, dpi = folha ? 70 : 110 }: { meia?: boolean; /** Código R de cada parâmetro sem valor de uma função. */ dados?: Record<string, string>; /** De borda a borda, em uma folha A4. */ folha?: boolean; dpi?: number } = {}, sinal?: AbortSignal) {
      const disco = await entrar(), elemento = acharElemento(await disco.listarElementos(), nome);
      if (elemento.tipo === 'funcao' && elemento.conferir) throw new Falha(`O item ${nome} veio de fora, e a pessoa ainda não viu o código dele. Peça para ela abrir o item em Elementos, no RDarter.`);
      const variaveis = elemento.tipo === 'funcao' ? (lerFuncao(elemento.r)?.ajustes ?? []).filter(a => a.tipo === 'variavel').map(a => a.nome) : [], faltam = variaveis.filter(v => !dados[v]?.trim());
      // Um parâmetro sem valor recebe uma variável do documento: fora dele, a função não tem o que desenhar.
      if (faltam.length) throw new Falha(`Para ver a função, mande em exemplo o código R de ${faltam.join(', ')}, como { "${faltam[0]}": "data.frame(mes = c('Jan', 'Fev'), total = c(3, 5))" }.`);
      const antes = variaveis.map((v, i) => ({ tipo: 'codigo' as const, id: `dados-${i}`, r: `${v} <- ${dados[v]}`, mostrarCodigo: false, mostrarResultado: false }));
      const bloco = { ...elementoParaBloco(elemento, 'agente'), largura: meia ? 'meia' as const : 'inteira' as const };
      if (bloco.tipo === 'item') bloco.valores = Object.fromEntries(variaveis.map(v => [v, v]));
      if (folha) bloco.moldura = { x: 0, y: 0, largura: 210, altura: 297, alturaAutomatica: false }; else delete bloco.moldura;
      const projeto: Projeto = { formato: 'rdarter/projeto', versao: 2, titulo: '', pagina: { ...PAGINA_PADRAO, rodape: { numero: false, titulo: false, data: false } }, secoes: [{ id: 's1', modo: folha ? 'livre' : 'fluxo', blocos: [bloco] }] };
      const resultados = rodaR(bloco) ? await rodar(disco, await disco.lugarDeExperimentar(), { ...projeto, secoes: [{ id: 's0', modo: 'fluxo', blocos: antes }, ...projeto.secoes] }, undefined, sinal) : {};
      const semDados = antes.find(b => resultados[b.id]?.status !== 'ok');
      if (semDados) throw new Falha(`O código de exemplo não rodou: ${semDados.r}`, undefined, resultados[semDados.id]?.erros.map(x => x.mensagem).join('\n'));
      return d.chromium<PaginasDesenhadas, { imagem: ImagemPng; corrigir: string[]; resultado?: ResultadoDeBloco }>({ tipo: 'ver-solto', projeto, resultados, dpi }, async r => ({
        imagem: { titulo: elemento.rotulo, png: (await lerPaginas(r)).imagens[0]!.png }, resultado: resultados['agente'],
        // Aqui só há um bloco, e o id dele não diz nada ao agente.
        corrigir: revisar(projeto, r.folhas ?? [], r.medidas ?? {}).corrigir.map(c => c.replace(/^(?:Bloco agente|Página \d+): /, '').replaceAll(' (agente)', '')),
      }), sinal);
    },
    encerrar() { sessao?.ela.encerrar(); sessao = undefined; },
  };
}
export type Oficina = ReturnType<typeof criarOficina>;
