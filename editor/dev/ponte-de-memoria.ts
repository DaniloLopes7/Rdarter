import type { Ambiente, EventoDeInstalacao, EventoDeResultado, EventoDoPdf, Parar, PonteRDarter, ResumoDeProjeto, Resposta, SituacaoDoR, TentativaDeAbrir } from '../../nucleo/contrato';
import { PAGINA_PADRAO, rodaR, todosOsBlocos } from '../../nucleo/blocos';
import { nomeDoElemento, separarHtml, camposDoHtml } from '../../nucleo/elemento';
import { ELEMENTOS_DO_APP } from '../../nucleo/modelos';
import { arquivoDoItem, itemDoArquivo } from '../../nucleo/item';
import type { Configuracoes, Elemento, FonteDoProjeto, ModeloDePagina, Projeto } from '../../nucleo/tipos';
import { projetosDeExemplo } from './exemplos';
import { rodarR } from './r-simulado';

interface Guardado { projeto: Projeto; editadoEm: string; marca: string; desconhecido: boolean }
export interface PonteDeMemoria extends PonteRDarter {
  /** Só para desenvolvimento e testes: finge o que acontece fora da janela. */
  fingir: {
    mudarNoDisco(pasta: string, projeto: Projeto): void;
    /** Faz os próximos pedidos de gravação falharem, até receber `null`. */
    falharAoSalvar(mensagem: string | null): void;
    desconhecido(pasta: string): void;
    semR(sim: boolean): void;
    /** Chama o mesmo caminho de fechar a janela e espera a resposta. */
    fechar(): Promise<void>;
    lerDisco(pasta: string): Projeto | undefined;
    escolherArquivo(pasta: string | null): void;
    /** Faz a próxima instalação falhar. */
    falharAoInstalar(falha: { mensagem: string; comando?: string; detalhes?: string } | null): void;
    semPacotes(sim: boolean): void;
    /** Faz a Prévia e o Gerar PDF falharem com um problema que não é do R. */
    falharNoPdf(mensagem: string | null): void;
    /** A próxima importação de fonte sem arquivo devolve esta. */
    escolherFonte(f: FonteDoProjeto | null): void;
    /** Nome de um arquivo que já está na pasta de destino. */
    jaExiste(nome: string | null): void;
    /** Quantos PDFs de prévia foram pedidos. */
    previasPedidas(): number;
    /** O que cada teste do documento pediu: tudo (`null`), de um bloco em diante ou só alguns itens. */
    testesPedidos(): readonly (string | string[] | null)[];
    /** Código de cada tentativa da tela Criar elemento, em Função em R. */
    experimentos(): readonly string[];
    exportado(): string | null;
  };
}
export interface OpcoesDaPonte {
  /** Espera do R por bloco, em ms. Zero responde no próximo ciclo. */
  demora?: number;
  /** Espera de cada etapa do PDF. */
  etapaDoPdf?: number;
}

const ok = <T,>(valor: T): Resposta<T> => ({ ok: true, valor });
const falha = (mensagem: string, codigo?: 'conflito' | 'nao-e-projeto' | 'cancelado' | 'existe'): Resposta<never> => ({ ok: false, mensagem, ...(codigo && { codigo }) });
const copiar = <T,>(x: T): T => structuredClone(x);
const esperar = (ms: number) => new Promise<void>(f => setTimeout(f, ms));

function criarEmissor<T>() {
  const ouvintes = new Set<(e: T) => void>();
  return { ouvir: (f: (e: T) => void): Parar => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, emitir: (e: T) => { for (const f of [...ouvintes]) f(e); } };
}

/** Faz o papel do processo principal sem disco nem R: tudo some ao recarregar a página. */
export function criarPonteDeMemoria({ demora = 40, etapaDoPdf = 700 }: OpcoesDaPonte = {}): PonteDeMemoria {
  let proximaMarca = 1, erroAoSalvar: string | null = null, temR = true, instalado = true, arquivoEscolhido: string | null = null, falhaAoInstalar: { mensagem: string; comando?: string; detalhes?: string } | null = null, erroNoPdf: string | null = null, previas = 0;
  const marca = () => `m${proximaMarca++}`;
  const discos = new Map<string, Guardado>(projetosDeExemplo().map(({ pasta, editadoEm, projeto }) => [pasta, { projeto: copiar(projeto), editadoEm, marca: marca(), desconhecido: false }]));
  let modelos: ModeloDePagina[] = [], fonteEscolhida: FonteDoProjeto | null = null, ocupado: string | null = null;
  let elementos: Elemento[] = copiar(ELEMENTOS_DO_APP);
  let configuracoes: Configuracoes = {
    versao: 2, r: { caminho: null, idioma: 'pt_BR' }, execucao: { testarEnquantoEscrevo: true, esperaSegundos: 1.5, tempoLimitePadrao: 10 },
    seguranca: { avisarProjetoDesconhecido: true, pastasConfiaveis: ['/home/ana/Documentos/RDarter'] }, pastas: { projetos: '/home/ana/Documentos/RDarter', elementos: '/home/ana/Documentos/RDarter/elementos' }, recentes: [],
  };
  const resultados = criarEmissor<EventoDeResultado>(), situacoes = criarEmissor<SituacaoDoR>(), pdfs = criarEmissor<EventoDoPdf>(), instalacoes = criarEmissor<EventoDeInstalacao>(), fechamentos = criarEmissor<() => void>();
  const situacao = (): SituacaoDoR => temR ? { estado: 'pronto', versao: '4.5.2' } : { estado: 'ausente' };
  let teste = 0, geracao = 0, tentativa = 0, exportado: string | null = null;
  const pedidos: (string | string[] | null)[] = [], experimentos: string[] = [];

  const lembrar = (pasta: string) => { configuracoes = { ...configuracoes, recentes: [pasta, ...configuracoes.recentes.filter(p => p !== pasta)] }; };
  const novaPasta = (titulo: string) => { const base = `/exemplos/${titulo || 'Sem título'}`; let nome = base; for (let n = 2; discos.has(nome); n++) nome = `${base} ${n}`; return nome; };
  const resumir = (pasta: string, g: Guardado): ResumoDeProjeto => {
    const r = rodarR(g.projeto);
    return { pasta, titulo: g.projeto.titulo, paginas: g.projeto.secoes.length, blocosR: todosOsBlocos(g.projeto).filter(rodaR).length, erros: Object.values(r).filter(x => x.status !== 'ok').length, testado: true, editadoEm: g.editadoEm, projeto: copiar(g.projeto), resultados: r };
  };
  const abrir = (pasta: string, escolha: 'perguntar' | 'confiar' | 'sem-rodar'): Resposta<TentativaDeAbrir> => {
    const g = discos.get(pasta);
    if (!g) return falha('Este projeto não está mais na pasta.', 'nao-e-projeto');
    if (escolha === 'confiar') g.desconhecido = false;
    if (g.desconhecido && escolha === 'perguntar') return ok({ situacao: 'precisa-confirmar', arquivo: `${pasta}/projeto.json`, titulo: g.projeto.titulo, blocosR: todosOsBlocos(g.projeto).filter(rodaR).length });
    lembrar(pasta);
    return ok({ situacao: 'aberto', aberto: { pasta, projeto: copiar(g.projeto), resultados: g.desconhecido ? {} : rodarR(g.projeto), semRodar: g.desconhecido, avisos: [], marca: g.marca } });
  };
  const ambiente = (): Ambiente => ({
    r: temR ? { caminho: '/usr/bin/Rscript', versao: '4.5.2' } : null, pandoc: { caminho: '/opt/rdarter/pandoc', versao: '3.8' }, sessaoOk: temR && instalado, completo: temR && instalado, versaoDoApp: '0.1.0',
    pacotes: [['knitr', '1.50', 'Executa o R e monta o documento'], ['evaluate', '1.0.5', 'Encontra o erro de cada bloco'], ['callr', '3.7.6', 'Mantém a sessão do R aberta'], ['jsonlite', '2.0.0', 'Leva os resultados ao editor']]
      .map(([nome, versao, funcao]) => ({ nome: nome!, versao: temR && instalado ? versao! : null, funcao: funcao! })),
  });

  return {
    projeto: {
      listar: async () => ok([...discos].map(([pasta, g]) => resumir(pasta, g))),
      abrir: async pasta => abrir(pasta, 'perguntar'),
      marca: async pasta => { const g = discos.get(pasta); return g ? ok(g.marca) : falha('Este projeto não está mais na pasta.'); },
      escolherArquivo: async () => arquivoEscolhido ? abrir(arquivoEscolhido, 'perguntar') : falha('Nenhum arquivo escolhido.', 'cancelado'),
      abrirArquivo: async (arquivo, escolha) => abrir(arquivo.replace(/\/projeto\.json$/, ''), escolha),
      criar: async projeto => {
        const pasta = novaPasta(projeto.titulo), g: Guardado = { projeto: copiar(projeto), editadoEm: new Date().toISOString(), marca: marca(), desconhecido: false };
        const antes = [...discos]; discos.clear(); discos.set(pasta, g); for (const [k, v] of antes) discos.set(k, v);
        lembrar(pasta);
        return ok({ pasta, projeto: copiar(projeto), resultados: {}, semRodar: false, avisos: [], marca: g.marca });
      },
      salvar: async (pasta, projeto, vista, forcar) => {
        await esperar(0);
        const g = discos.get(pasta);
        if (erroAoSalvar) return falha(erroAoSalvar);
        if (!g) return falha('A pasta do projeto não existe mais.');
        if (g.marca !== vista && !forcar) return falha('O arquivo mudou fora do app.', 'conflito');
        Object.assign(g, { projeto: copiar(projeto), marca: marca(), editadoEm: new Date().toISOString() });
        return ok({ marca: g.marca, pasta });
      },
      duplicar: async pasta => {
        const g = discos.get(pasta);
        if (!g) return falha('Este projeto não está mais na pasta.');
        const titulo = `${g.projeto.titulo} (cópia)`, nova = novaPasta(titulo), copia: Guardado = { ...copiar(g), projeto: { ...copiar(g.projeto), titulo }, editadoEm: new Date().toISOString(), marca: marca() };
        discos.set(nova, copia);
        return ok(resumir(nova, copia));
      },
      excluir: async pasta => { discos.delete(pasta); return ok(null); },
      importarImagem: async (_pasta, arquivo) => ok(arquivo ? { arquivo: `imagens/${arquivo.nome}` } : null),
      importarFonte: async (_pasta, arquivo) => ok(arquivo ? { nome: arquivo.nome.replace(/\.\w+$/, ''), arquivo: `fontes/${arquivo.nome}`, peso: 400, italico: false } : fonteEscolhida),
    },
    modelo: {
      listar: async () => ok(copiar(modelos)),
      salvar: async (_pasta, m) => { modelos = [...modelos.filter(x => x.nome !== m.nome), copiar(m)]; return ok(copiar(m)); },
      usar: async (_pasta, nome) => { const m = modelos.find(x => x.nome === nome); return m ? ok(copiar(m)) : falha('Este modelo não está mais na pasta.'); },
      excluir: async nome => { modelos = modelos.filter(m => m.nome !== nome); return ok(null); },
    },
    elemento: {
      listar: async () => ok(copiar(elementos)),
      salvar: async e => { elementos = elementos.some(x => x.nome === e.nome) ? elementos.map(x => x.nome === e.nome ? copiar(e) : x) : [...elementos, copiar(e)]; return ok(copiar(e)); },
      excluir: async nome => { elementos = elementos.filter(e => e.nome !== nome); return ok(null); },
      importar: async arquivos => {
        const importados: Elemento[] = [], falhas: { arquivo: string; motivo: string }[] = [];
        for (const a of arquivos ?? []) {
          if (/\.r$/i.test(a.nome)) {
            const item = itemDoArquivo(new TextDecoder().decode(a.dados), elementos.map(e => e.nome));
            if (item) { importados.push({ ...item, conferir: true }); elementos = [...elementos, importados.at(-1)!]; } else falhas.push({ arquivo: a.nome, motivo: 'Não encontrei uma função neste arquivo.' });
            continue;
          }
          if (!/\.html?$/i.test(a.nome)) { falhas.push({ arquivo: a.nome, motivo: 'a ponte de memória só lê HTML e R' }); continue; }
          const { html, css } = separarHtml(new TextDecoder().decode(a.dados), window), rotulo = a.nome.replace(/\.html?$/i, '');
          importados.push({ formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: nomeDoElemento(rotulo, elementos.map(e => e.nome)), rotulo, html, css, campos: camposDoHtml(html), exemplo: {} });
          elementos = [...elementos, importados.at(-1)!];
        }
        return ok({ importados: copiar(importados), falhas });
      },
      abrirPasta: async () => ok(null),
      exportar: async nome => { const e = elementos.find(x => x.nome === nome); if (e?.tipo !== 'funcao') return falha('Este item não está mais na biblioteca.'); exportado = arquivoDoItem(e); return ok({ arquivo: `/home/ana/Documentos/${e.rotulo}.R` }); },
    },
    r: {
      situacao: async () => situacao(),
      experimentar: async item => {
        if (!temR) return falha('O R não foi encontrado neste computador. Instale em Configurações.');
        const minha = ++tentativa;
        experimentos.push(item.r);
        await esperar(demora);
        return minha === tentativa ? ok(rodarR({ formato: 'rdarter/projeto', versao: 2, titulo: '', pagina: PAGINA_PADRAO, secoes: [{ id: 's', modo: 'fluxo', blocos: [item] }] })[item.id]!) : falha('Há uma tentativa mais nova.', 'cancelado');
      },
      testar: async ({ pedido, projeto, desde, so }) => {
        pedidos.push(so ?? desde ?? null);
        if (!temR) return falha('O R não foi encontrado neste computador. Instale em Configurações.');
        const meu = ++teste;
        void (async () => {
          const todos = Object.entries(rodarR(projeto)).filter(([id]) => !so || so.includes(id)), inicio = Math.max(0, todos.findIndex(([id]) => id === desde));
          for (const [id, resultado] of todos.slice(inicio)) {
            await esperar(demora);
            if (meu !== teste) return resultados.emitir({ tipo: 'fim', pedido, cancelado: true });
            resultados.emitir({ tipo: 'bloco', pedido, id, resultado });
          }
          await esperar(0);
          resultados.emitir({ tipo: 'fim', pedido, cancelado: meu !== teste });
        })();
        return ok(null);
      },
      cancelar: async () => { teste++; return ok(null); },
      aoMudarSituacao: situacoes.ouvir, aoReceberResultado: resultados.ouvir,
    },
    pdf: {
      destino: async (_pasta, projeto) => ok({ pasta: '/home/ana/Documentos/RDarter', pastaCurta: 'Documentos/RDarter', nome: projeto.titulo || 'Sem título' }),
      escolherPasta: async () => ok({ pasta: '/home/ana/Área de Trabalho', pastaCurta: 'Área de Trabalho' }),
      gerar: async (pedido, _pasta, projeto, destino) => {
        const { tipo = 'pdf', nome: escolhido = projeto.titulo || 'Sem título', pasta: lugar = '/home/ana/Documentos/RDarter' } = destino ?? {};
        if (ocupado === `${escolhido}.${tipo}` && !destino?.substituir) return falha(`Já existe um arquivo chamado “${ocupado}” nesta pasta.`, 'existe');
        if (!temR && tipo !== 'qmd') return falha('O R não foi encontrado neste computador. Instale em Configurações.');
        const meu = ++geracao;
        void (async () => {
          const ruim = Object.entries(rodarR(projeto)).find(([, r]) => r.status !== 'ok');
          for (const etapa of [1, 2, 3, 4] as const) {
            pdfs.emitir({ tipo: 'etapa', pedido, etapa });
            await esperar(etapaDoPdf);
            if (meu !== geracao) return pdfs.emitir({ tipo: 'cancelado', pedido });
            if (etapa === 3 && erroNoPdf) return pdfs.emitir({ tipo: 'erro', pedido, etapa, mensagem: erroNoPdf, detalhes: 'pandoc: exit code 64' });
            if (etapa === 2 && ruim) return pdfs.emitir({ tipo: 'erro', pedido, etapa, bloco: ruim[0], mensagem: `${ruim[1].erros[0]?.mensagem} (linha ${ruim[1].erros[0]?.linha})` });
          }
          const nome = `${escolhido}.${tipo}`;
          pdfs.emitir({ tipo: 'pronto', pedido, arquivo: `${lugar}/${nome}`, nome, paginas: projeto.secoes.length, pastaCurta: lugar.replace('/home/ana/', ''), ...(tipo === 'png' && { arquivos: projeto.secoes.length }) });
        })();
        return ok(null);
      },
      previa: async () => {
        previas++;
        await esperar(demora);
        if (erroNoPdf) return falha(erroNoPdf);
        // Sempre o Relatório de vendas, qualquer que seja o projeto.
        const { default: endereco } = await import('./previa-de-exemplo.pdf?url');
        return ok(new Uint8Array(await (await fetch(endereco)).arrayBuffer()));
      },
      cancelar: async () => { geracao++; return ok(null); },
      abrir: async () => ok(null), mostrarNaPasta: async () => ok(null), aoAvancar: pdfs.ouvir,
    },
    ambiente: {
      verificar: async () => ambiente(),
      instalar: async passo => {
        void (async () => {
          instalacoes.emitir({ tipo: 'andamento', passo, texto: passo === 'r' ? 'Instalando com o rig…' : 'Instalando…', fracao: passo === 'r' ? 0.45 : 0.8 });
          await esperar(1500);
          if (falhaAoInstalar) { const f = falhaAoInstalar; falhaAoInstalar = null; return instalacoes.emitir({ tipo: 'fim', passo, ok: false, ...f }); }
          if (passo === 'r') { temR = true; situacoes.emitir(situacao()); } else instalado = true;
          instalacoes.emitir({ tipo: 'fim', passo, ok: true });
        })();
        return ok(null);
      },
      escolherR: async () => { temR = true; configuracoes = { ...configuracoes, r: { ...configuracoes.r, caminho: '/usr/bin/Rscript' } }; situacoes.emitir(situacao()); return ok(ambiente()); },
      aoInstalar: instalacoes.ouvir,
    },
    configuracoes: {
      ler: async () => copiar(configuracoes),
      // As mesmas recusas de app/configuracoes.ts: aceitar tudo aqui já escondeu um defeito.
      salvar: async c => {
        const caminhos = (x: Configuracoes) => JSON.stringify([x.r.caminho, x.pastas, x.seguranca.pastasConfiaveis]);
        if (caminhos(c) !== caminhos(configuracoes) || ![1.5, 3, 5].includes(c.execucao.esperaSegundos) || ![10, 30, 60].includes(c.execucao.tempoLimitePadrao)) return falha('Escolha os caminhos pela janela do sistema.');
        configuracoes = copiar({ ...c, recentes: configuracoes.recentes });
        return ok(copiar(configuracoes));
      },
      escolherPasta: async qual => { configuracoes = { ...configuracoes, pastas: { ...configuracoes.pastas, [qual]: `/home/ana/Documentos/Outra pasta/${qual}` } }; return ok(copiar(configuracoes)); },
      conexao: async () => ({ comando: '/opt/RDarter/rdarter', argumentos: ['/opt/RDarter/resources/app.asar/dist/agentes/servidor.cjs'], ambiente: { ELECTRON_RUN_AS_NODE: '1' }, windows: false }),
    },
    aoFechar: fechamentos.ouvir,
    fingir: {
      mudarNoDisco(pasta, projeto) { const g = discos.get(pasta); if (g) Object.assign(g, { projeto: copiar(projeto), marca: marca() }); },
      falharAoSalvar(mensagem) { erroAoSalvar = mensagem; },
      desconhecido(pasta) { const g = discos.get(pasta); if (g) g.desconhecido = true; },
      semR(sim) { temR = !sim; instalado = !sim; situacoes.emitir(situacao()); },
      fechar: () => new Promise<void>(f => fechamentos.emitir(f)),
      lerDisco: pasta => { const g = discos.get(pasta); return g && copiar(g.projeto); },
      escolherArquivo(pasta) { arquivoEscolhido = pasta; },
      falharAoInstalar(f) { falhaAoInstalar = f; },
      semPacotes(sim) { instalado = !sim; },
      falharNoPdf(mensagem) { erroNoPdf = mensagem; },
      escolherFonte(f) { fonteEscolhida = f; },
      jaExiste(nome) { ocupado = nome; },
      previasPedidas: () => previas,
      testesPedidos: () => pedidos, experimentos: () => experimentos, exportado: () => exportado,
    },
  };
}
