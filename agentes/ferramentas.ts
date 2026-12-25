import { fromJsonSchema, McpServer, type CallToolResult, type JsonSchemaType, type ServerContext } from '@modelcontextprotocol/server';
import { Falha } from '../app/disco';
import { rodaR, rotuloDoBloco, todosOsBlocos } from '../nucleo/blocos';
import { TIPOS_DE_ARQUIVO, type ProjetoAberto, type TipoDeArquivo } from '../nucleo/contrato';
import { CLIMAS } from '../nucleo/climas';
import { PARTES } from '../nucleo/compor';
import type { Edicao } from '../nucleo/edicoes';
import { lerFuncao } from '../nucleo/funcao-r';
import type { Bloco, Elemento, ParteDoItem, Projeto, ResultadoDeBloco } from '../nucleo/tipos';
import { GUIA, INSTRUCOES, type AssuntoDoGuia } from './guia';
import { lacunasEmTexto, listarModelos, verModelos } from './modelos';
import type { ImagemPng, NovoElemento, Oficina } from './oficina';

// ----- O que o agente recebe -----
const LIMITE_DA_SAIDA = 8000, LIMITE_DO_VALOR = 2000;
const curto = (t: string, limite: number) => (t.length > limite ? `${t.slice(0, limite)}\n… (${t.length - limite} caracteres a mais)` : t);
/** Uma imagem escrita dentro de um campo encheria a conversa sem dizer nada. */
const semDados = (_: string, v: unknown) => (typeof v === 'string' && v.length > LIMITE_DO_VALOR && /^data:/.test(v) ? `${v.slice(0, v.indexOf(',') + 1)}… (${Math.round(v.length / 1024)} KB)` : v);
const texto = (v: unknown): CallToolResult['content'][number] => ({ type: 'text', text: typeof v === 'string' ? v : JSON.stringify(v, semDados) });
const imagens = (lista: readonly ImagemPng[]) => lista.flatMap(({ titulo, png }): CallToolResult['content'] => [texto(titulo), { type: 'image', data: png.toString('base64'), mimeType: 'image/png' }]);

const daParte = (p: ParteDoItem) => (p.tipo === 'texto' ? p.paragrafos.join('\n') : p.tipo === 'tabela' ? p.linhas.map(l => l.join('\t')).join('\n') : '(uma caixa em HTML)');
function resumoDoResultado(r: ResultadoDeBloco) {
  const saida = [...r.saida, ...(r.partes ?? []).map(daParte)].join('\n');
  return { situacao: r.status === 'tempo' ? 'passou do tempo limite' : r.status, ...(saida && { saida: curto(saida, LIMITE_DA_SAIDA) }), ...(r.erros.length && { erros: r.erros }), ...(r.avisos.length && { avisos: r.avisos }), ...(r.graficos.length && { graficos: r.graficos.length }) };
}
/** A cópia do elemento é grande e não se edita por aqui. Quem quer ver pede o bloco pelo id. */
function semCopia(b: Bloco): object {
  if (b.tipo === 'elemento') { const { copia: _, ...resto } = b; return resto; }
  if (b.tipo === 'codigo' && b.caixa) { const { copia: _, ...caixa } = b.caixa; return { ...b, caixa }; }
  if (b.tipo === 'item') { const { r: _, ...resto } = b; return resto; }
  return b;
}
/** Uma página livre tem dezenas de formas e molduras. Para trocar o conteúdo, bastam os textos e os dados. */
const MUITOS = 12;
function resumoDoProjeto({ pasta, projeto, resultados, marca, avisos }: ProjetoAberto, ids?: readonly string[], completo = false) {
  const situacao = (b: Bloco) => (rodaR(b) ? { ultimoTeste: resultados[b.id] ? resumoDoResultado(resultados[b.id]!) : b.tipo === 'codigo' && b.executar === false ? 'não roda' : 'sem teste' } : {});
  const quais = ids && new Set(ids);
  return {
    pasta, marca, titulo: projeto.titulo, pagina: projeto.pagina, ...(projeto.fontes?.length && { fontes: projeto.fontes.map(f => f.nome) }), ...(avisos.length && { avisos }),
    secoes: projeto.secoes.map(({ blocos, ...s }, i) => (!quais && !completo && s.modo === 'livre' && blocos.length > MUITOS ? {
      ...s, preencher: lacunasEmTexto({ ...s, blocos }, i), codigo: blocos.filter(rodaR).map(b => ({ id: b.id, ...situacao(b) })), eMais: `${blocos.length} blocos no total. Mande completo: true para ver todos.`,
    } : { ...s, blocos: blocos.filter(b => !quais || quais.has(b.id)).map(b => ({ ...(quais ? b : semCopia(b)), ...situacao(b) })) })),
  };
}
const resumoDoElemento = (e: Elemento) => ({
  nome: e.nome, rotulo: e.rotulo, tipo: e.tipo,
  ...(e.tipo === 'html' && { campos: Object.fromEntries(e.campos.map(c => [c, curto(e.exemplo[c] ?? '', 120)])) }),
  ...(e.tipo === 'funcao' && { ajustes: lerFuncao(e.r)?.ajustes.map(a => a.nome) ?? [], ...(e.conferir && { aviso: 'A pessoa ainda não viu o código deste item, e ele não roda.' }) }),
});
function resumoDoTeste(projeto: Projeto, resultados: Record<string, ResultadoDeBloco>) {
  const blocos = todosOsBlocos(projeto).filter(rodaR).map(b => ({ id: b.id, bloco: curto(rotuloDoBloco(b, []), 80), ...(resultados[b.id] ? resumoDoResultado(resultados[b.id]!) : { situacao: 'não rodou, porque um bloco anterior interrompeu o R' }) }));
  const ruins = blocos.filter(b => b.situacao !== 'ok').length;
  // Quem rodou bem e não escreveu nada só gastaria leitura.
  const contam = blocos.filter(b => b.situacao !== 'ok' || 'saida' in b || 'avisos' in b);
  return { resumo: !blocos.length ? 'O documento não tem blocos que rodam R.' : ruins ? `${ruins} de ${blocos.length} blocos com problema.` : `${blocos.length} blocos rodaram sem erro.`, ...(contam.length && { blocos: contam }) };
}

// ----- O que o agente manda -----
type Campos = Record<string, JsonSchemaType>;
const objeto = (properties: Campos, required: string[] = []): JsonSchemaType => ({ type: 'object', properties, required, additionalProperties: false });
const t = (description: string, resto: JsonSchemaType = {}): JsonSchemaType => ({ type: 'string', description, ...resto });
const numero = (description: string, minimum: number, maximum: number, type: 'integer' | 'number' = 'integer'): JsonSchemaType => ({ type, minimum, maximum, description });
const sim = (description: string): JsonSchemaType => ({ type: 'boolean', description });
const livre = (description: string): JsonSchemaType => ({ type: 'object', description, additionalProperties: true });
const textos = (description: string): JsonSchemaType => ({ type: 'object', description, additionalProperties: { type: 'string' } });
const PASTA = t('Caminho da pasta do projeto.');
const lista = (items: JsonSchemaType, description: string, resto: JsonSchemaType = {}): JsonSchemaType => ({ type: 'array', items, description, ...resto });
// O núcleo confere os nomes: a mensagem dele diz qual está fora do lugar e onde pôr.
const EDICOES = lista({ type: 'object', required: ['acao'], additionalProperties: true, properties: { acao: { type: 'string' } } },
  'Na ordem. preencher {secao, conteudo}, inserir_pagina {de, conteudo, depois_de}, desenhar_pagina {clima, partes, depois_de}, mudar_cores {destaque}, remover_secao {id}. As outras: guia projeto.', { minItems: 1, maxItems: 500 });
const PAGINAS = lista(objeto({
  de: t('Página de modelo: "proposta/1".'), conteudo: livre('Textos e dados do modelo, pela chave que modelos mostra.'),
  clima: { type: 'string', enum: Object.keys(CLIMAS) }, cor: { type: 'string' }, fundo: { type: 'string', enum: ['papel', 'escuro', 'destaque'] }, cabecalho: lista({ type: 'string' }, 'Até 3 textos no alto.'),
  partes: lista({ type: 'object', required: ['tipo'], additionalProperties: true, properties: { tipo: { type: 'string', enum: Object.keys(PARTES) } } }, 'Sem modelo. Campos em guia design.'),
}), 'Uma por página: de e conteudo, ou partes.', { maxItems: 60 });
interface PaginaPedida { de?: string; partes?: unknown[]; [nome: string]: unknown }
interface DoDocumento { cor?: string; clima?: string; cabecalho?: string[]; deitado?: boolean }
/** O que a IA manda em `paginas` são as mesmas edições, sem o nome da ação. */
function edicoesDasPaginas(paginas: readonly PaginaPedida[] = [], { cor, clima, cabecalho, deitado }: DoDocumento): Edicao[] {
  const lista = paginas.map((pedida, i) => {
    // Uma IA pequena manda o campo do outro tipo de página, vazio.
    const vazio = (v: unknown) => v === '' || v === null || (typeof v === 'object' && !Object.keys(v).length), p = Object.fromEntries(Object.entries(pedida).filter(([k, v]) => !(['de', 'conteudo', 'partes'].includes(k) && vazio(v)))) as PaginaPedida;
    if ((p.de === undefined) === (p.partes === undefined)) throw new Falha(`Página ${i + 1}: mande de, para usar um modelo, ou partes, para desenhar, e não os dois.`);
    return { acao: p.de !== undefined ? 'inserir_pagina' : 'desenhar_pagina', ...(i === 0 && cor && { cor }), ...(p.partes && clima && { clima }), ...(p.partes && cabecalho && { cabecalho }), ...p } as unknown as Edicao;
  });
  return deitado ? [{ acao: 'mudar_documento', pagina: { orientacao: 'paisagem' } }, ...lista] : lista;
}
/** Quem busca e já chuta uma chave que não existe recebe o resultado da busca. */
function modelosPedidos(busca?: string, ver: readonly string[] = []): string {
  if (!ver.length) return listarModelos(busca);
  try { return verModelos(ver); } catch (e) { if (busca?.trim()) return listarModelos(busca); throw e; }
}
/** Os ids e a marca, e o que falta trocar, uma página por linha. */
const resumoDaGravacao = ({ avisos, doExemplo, ...r }: { avisos: string[]; doExemplo: { secao: string; faltam: string[] }[] }) => ({
  ...r, ...(avisos.length && { avisos }), ...(doExemplo.length && { aindaDoModelo: { como: 'Troque com preencher, ou mande "" para tirar.', ...Object.fromEntries(doExemplo.map(d => [d.secao, d.faltam])) } }),
});

const LE = { readOnlyHint: true, openWorldHint: false }, MUDA = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
type Extras = { sinal: AbortSignal; avancar(feito: number, total: number, mensagem?: string): void };

export function criarServidor(o: Oficina, versao: string) {
  const s = new McpServer({ name: 'rdarter', title: 'RDarter', version: versao }, { capabilities: { tools: {} }, instructions: INSTRUCOES });
  function ferramenta<A>(name: string, title: string, description: string, entrada: JsonSchemaType, annotations: object, acao: (a: A, x: Extras) => Promise<CallToolResult['content']>) {
    s.registerTool(name, { title, description, inputSchema: fromJsonSchema<A>(entrada), annotations: { title, ...annotations } }, async (a: A, ctx: ServerContext): Promise<CallToolResult> => {
      const progressToken = ctx.mcpReq._meta?.progressToken;
      let ultimo = 0;
      const avancar = (feito: number, total?: number, message?: string) => {
        if (progressToken === undefined || feito <= ultimo) return;
        ultimo = feito;
        void ctx.mcpReq.notify({ method: 'notifications/progress', params: { progressToken, progress: feito, ...(total && { total }), ...(message && { message }) } }).catch(() => {});
      };
      // Rodar R e montar páginas passa de um minuto em documento grande, e um cliente sem notícia desiste da espera.
      const relogio = setInterval(() => avancar(ultimo + 0.001), 10_000);
      try { return { content: await acao(a, { sinal: ctx.mcpReq.signal, avancar }) }; }
      catch (e) {
        const mensagem = e instanceof Error ? e.message : String(e), detalhes = e instanceof Falha ? e.detalhes : undefined;
        return { isError: true, content: [texto(detalhes && detalhes !== mensagem ? `${mensagem}\n\n${curto(detalhes, LIMITE_DO_VALOR)}` : mensagem)] };
      } finally { clearInterval(relogio); }
    });
  }

  /** A imagem das páginas e o que a revisão achou. */
  async function paginasVistas(pasta: string, opcoes: { paginas?: number[]; dpi?: number }, sinal: AbortSignal): Promise<CallToolResult['content']> {
    const r = await o.verPaginas(pasta, opcoes, sinal), { corrigir, melhorar } = r.revisao;
    return [texto({
      paginasNoTotal: r.total, ...(r.naoVistas.length && { aindaNaoVistas: r.naoVistas }), ...(r.iguais.length && { semMudanca: r.iguais }),
      ...(r.semTeste.length && { aviso: `Sem resultado, porque mudaram depois do último teste: ${r.semTeste.join(', ')}. Use testar.` }),
      ...(r.textoDoModelo.length && { textoDoModelo: r.textoDoModelo }),
      ...(corrigir.length && { corrigir }), ...(melhorar.length && { melhorar }),
      // A revisão mede, e não vê: sem este lembrete, o agente toma uma lista vazia como documento pronto.
      olhe: `${corrigir.length || melhorar.length ? '' : 'Nada a corrigir nas medidas. '}Confira na imagem: texto cortado, coisas perto demais, foto que não combina. Para ler de perto, mande paginas.`,
    }), ...imagens(r.imagens)];
  }

  ferramenta<{ busca?: string; ver?: string[] }>('modelos', 'Procurar modelos', '40 documentos prontos de estúdio. busca: pelo assunto. ver: o que preencher em um modelo ("proposta") ou em uma página ("proposta/2"). Sem nada, a lista inteira.',
    objeto({ busca: t('Como "relatório de vendas por loja".'), ver: lista({ type: 'string' }, 'Chaves.', { maxItems: 6 }) }), LE, async ({ busca, ver }) => [texto(modelosPedidos(busca, ver))]);
  ferramenta<{ titulo: string; paginas?: PaginaPedida[]; edicoes?: Edicao[] } & DoDocumento>('criar_projeto', 'Criar um projeto', 'Cria o documento inteiro em um pedido. Devolve a pasta, o id de cada página e o que ainda é texto do modelo.',
    objeto({ titulo: t('Também dá nome à pasta.', { minLength: 1, maxLength: 200 }), paginas: PAGINAS, cor: t('Cor viva do documento inteiro, como #1f5eff.'), clima: { type: 'string' }, cabecalho: { type: 'array' }, deitado: sim('Folha deitada, para páginas com partes.'), edicoes: lista({ type: 'object', additionalProperties: true }, 'Depois das páginas, como em editar_projeto.', { maxItems: 500 }) }, ['titulo']), MUDA,
    async ({ titulo, paginas, edicoes = [], ...doDocumento }) => [texto(resumoDaGravacao(await o.criarProjeto(titulo, [...edicoesDasPaginas(paginas, doDocumento), ...edicoes])))]);
  ferramenta<{ pasta: string; edicoes: Edicao[]; marca?: string }>('editar_projeto', 'Editar um projeto', 'Muda páginas, blocos, cores, título e papel. Entram todas as edições ou nenhuma.',
    objeto({ pasta: PASTA, edicoes: EDICOES, marca: t('A da última leitura: nada é gravado se a pessoa mexeu depois.') }, ['pasta', 'edicoes']), { ...MUDA, destructiveHint: true }, async ({ pasta, edicoes, marca }) => [texto(resumoDaGravacao(await o.editarProjeto(pasta, edicoes, marca)))]);
  ferramenta<{ pasta: string; desde?: string; graficos?: boolean; ver?: boolean }>('testar', 'Rodar o R', 'Roda o R do documento, no computador e com as permissões da pessoa, e devolve erros, avisos e saídas.',
    objeto({ pasta: PASTA, ver: sim('Com as páginas, como ver_paginas.'), desde: t('Id de um bloco: roda dele em diante.'), graficos: sim('Com os gráficos em imagem.') }, ['pasta']), { ...MUDA, openWorldHint: true },
    async ({ pasta, desde, graficos, ver }, { sinal, avancar }) => { const r = await o.testar(pasta, { desde, graficos }, sinal, (n, total) => avancar(n, total, `${n} de ${total} blocos`)); return [texto(resumoDoTeste(r.projeto, r.resultados)), ...imagens(r.imagens), ...(ver ? await paginasVistas(pasta, {}, sinal) : [])]; });
  ferramenta<{ pasta: string; paginas?: number[]; dpi?: number }>('ver_paginas', 'Ver e revisar as páginas', 'As páginas como saem no PDF e uma revisão. Sem paginas, vem uma imagem só, com todas ou com as que mudaram desde a última vez. Com paginas, uma imagem grande de cada. Não roda o R: use testar antes.',
    objeto({ pasta: PASTA, paginas: lista({ type: 'integer', minimum: 1 }, 'Números, a partir de 1.', { minItems: 1, maxItems: 8 }), dpi: numero('O padrão é 80.', 40, 200) }, ['pasta']), LE, async ({ pasta, paginas, dpi }, { sinal }) => paginasVistas(pasta, { paginas, dpi }, sinal));
  ferramenta<{ pasta: string; formato: TipoDeArquivo; nome?: string; substituir?: boolean }>('exportar', 'Exportar', 'Roda o documento do zero, grava o arquivo e devolve o caminho.',
    objeto({ pasta: PASTA, formato: { type: 'string', enum: [...TIPOS_DE_ARQUIVO] }, nome: t('Sem a extensão.', { maxLength: 200 }), substituir: sim('Troca um arquivo que o RDarter não gerou. Só com a pessoa de acordo.') }, ['pasta', 'formato']),
    { ...MUDA, openWorldHint: true }, async ({ pasta, formato, nome, substituir }, { sinal }) => [texto(await o.exportar(pasta, formato, { nome, substituir }, sinal))]);
  ferramenta('listar_projetos', 'Listar projetos', 'Projetos da pessoa, do mais novo para o mais antigo.',
    objeto({}), LE, async () => [texto((await o.listarProjetos()).map(({ pasta, titulo, paginas, blocosR, erros, testado, editadoEm }) => ({ pasta, titulo, secoes: paginas, blocosR, erros, testado, editadoEm })))]);
  ferramenta<{ pasta: string; blocos?: string[]; completo?: boolean }>('ler_projeto', 'Ler um projeto', 'O que há no documento e a marca para editar_projeto. Página pronta vem resumida nas chaves que preencher aceita.',
    objeto({ pasta: PASTA, blocos: lista({ type: 'string' }, 'Só estes ids, inteiros.'), completo: sim('Todos os blocos, com posição e estilo.') }, ['pasta']), LE, async ({ pasta, blocos, completo }) => [texto(resumoDoProjeto(await o.lerProjeto(pasta), blocos, completo))]);
  ferramenta<{ assunto: AssuntoDoGuia }>('guia', 'Ler o guia', 'design: página sem modelo, em partes; leia antes de desenhar. desenhar: HTML e CSS próprios. projeto: blocos e edições. elementos e itens: peças da biblioteca e funções em R.',
    objeto({ assunto: { type: 'string', enum: Object.keys(GUIA) } }, ['assunto']), LE, async ({ assunto }) => [texto(GUIA[assunto])]);
  ferramenta<{ pasta: string; arquivo?: string; dados?: string; nome?: string }>('importar_imagem', 'Importar uma imagem', 'Copia uma imagem para o projeto e devolve o caminho, que serve em uma foto.',
    objeto({ pasta: PASTA, arquivo: t('Caminho completo, em uma pasta confiável.'), dados: t('Base64, no lugar de arquivo.'), nome: t('Com dados.') }, ['pasta']), MUDA, async ({ pasta, ...imagem }) => [texto(await o.importarImagem(pasta, imagem))]);
  ferramenta('situacao', 'Ver a instalação', 'Versões do R, dos pacotes e do Pandoc, e as pastas confiáveis. Use quando algo não roda.', objeto({}), LE, async () => [texto(await o.situacao())]);

  ferramenta('listar_elementos', 'Listar elementos', 'A biblioteca de peças da pessoa, com os campos.', objeto({}), LE, async () => [texto((await o.listarElementos()).map(resumoDoElemento))]);
  ferramenta<{ nome: string }>('ler_elemento', 'Ler um elemento', 'HTML, CSS e exemplo, ou a função em R.', objeto({ nome: { type: 'string' } }, ['nome']), LE, async ({ nome }) => [texto(await o.lerElemento(nome))]);
  ferramenta<NovoElemento & { ver?: boolean; folha?: boolean }>('salvar_elemento', 'Criar um elemento', 'Guarda na biblioteca uma peça sua e devolve a imagem. Mande html e css, ou r, ou pecas. Leia antes guia desenhar e elementos.',
    objeto({
      rotulo: t('Nome que a pessoa vê.', { minLength: 1, maxLength: 120 }), tipo: { type: 'string', enum: ['html', 'funcao'] }, html: t('Com {{campo}} no que muda.'), css: { type: 'string' }, exemplo: textos('Valor de cada campo, ou código R de cada parâmetro sem valor.'), r: t('Função em R.'), icone: { type: 'string' },
      pecas: lista({ type: 'object', required: ['peca', 'x', 'y'], additionalProperties: true }, 'Formato em guia elementos.', { minItems: 1, maxItems: 100 }), largura: numero('Em px. O padrão é 640.', 40, 4000, 'number'), altura: numero('Em px.', 10, 8000, 'number'), fundo: { type: 'string' }, cor: { type: 'string' },
      nome: t('Só para trocar um que existe.', { pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' }), substituir: sim('Só com a pessoa de acordo.'), ver: sim('Com a imagem. O padrão é true.'), folha: sim('Imagem em folha A4 inteira.'),
    }, ['rotulo']), MUDA, async ({ ver = true, folha, ...e }, { sinal }) => {
      const { elemento, avisos } = await o.salvarElemento(e), salvo = { salvo: resumoDoElemento(elemento), ...(avisos.length && { avisos }) };
      if (!ver) return [texto(salvo)];
      try { const r = await o.verElemento(elemento.nome, { folha, dados: e.exemplo }, sinal); return [texto({ ...salvo, ...(r.resultado && { teste: resumoDoResultado(r.resultado) }), ...(r.corrigir.length && { corrigir: r.corrigir }) }), ...imagens([r.imagem])]; }
      catch (erro) { return [texto({ ...salvo, semImagem: erro instanceof Error ? erro.message : String(erro) })]; }
    });
  ferramenta<{ nome: string; meia?: boolean; folha?: boolean; exemplo?: Record<string, string> }>('ver_elemento', 'Ver um elemento', 'Imagem do elemento com os valores de exemplo.',
    objeto({ nome: { type: 'string' }, meia: sim('Em meia página.'), folha: sim('Em folha A4 inteira.'), exemplo: textos('Código R de cada parâmetro sem valor.') }, ['nome']), LE,
    async ({ nome, meia, folha, exemplo }, { sinal }) => { const r = await o.verElemento(nome, { meia, folha, dados: exemplo }, sinal); return [...(r.resultado ? [texto(resumoDoResultado(r.resultado))] : []), ...(r.corrigir.length ? [texto({ corrigir: r.corrigir })] : []), ...imagens([r.imagem])]; });
  return s;
}
