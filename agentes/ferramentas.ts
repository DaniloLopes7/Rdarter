import { fromJsonSchema, McpServer, type CallToolResult, type JsonSchemaType, type ServerContext } from '@modelcontextprotocol/server';
import { Falha } from '../app/disco';
import { rodaR, rotuloDoBloco, todosOsBlocos } from '../nucleo/blocos';
import { TIPOS_DE_ARQUIVO, type ProjetoAberto, type TipoDeArquivo } from '../nucleo/contrato';
import { ACOES, type Edicao } from '../nucleo/edicoes';
import { lerFuncao } from '../nucleo/funcao-r';
import type { Bloco, Elemento, ParteDoItem, Projeto, ResultadoDeBloco } from '../nucleo/tipos';
import { GUIA, INSTRUCOES, type AssuntoDoGuia } from './guia';
import type { ImagemPng, NovoElemento, Oficina } from './oficina';

// ----- O que o agente recebe -----
const LIMITE_DA_SAIDA = 8000, LIMITE_DO_VALOR = 2000;
const curto = (t: string, limite: number) => (t.length > limite ? `${t.slice(0, limite)}\n… (${t.length - limite} caracteres a mais)` : t);
/** Uma imagem escrita dentro de um campo encheria a conversa sem dizer nada. */
const semDados = (_: string, v: unknown) => (typeof v === 'string' && v.length > LIMITE_DO_VALOR && /^data:/.test(v) ? `${v.slice(0, v.indexOf(',') + 1)}… (${Math.round(v.length / 1024)} KB)` : v);
const texto = (v: unknown): CallToolResult['content'][number] => ({ type: 'text', text: typeof v === 'string' ? v : JSON.stringify(v, semDados, 1) });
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
function resumoDoProjeto({ pasta, projeto, resultados, marca, avisos }: ProjetoAberto, ids?: readonly string[]) {
  const situacao = (b: Bloco) => (rodaR(b) ? { ultimoTeste: resultados[b.id] ? resumoDoResultado(resultados[b.id]!) : b.tipo === 'codigo' && b.executar === false ? 'não roda' : 'sem teste' } : {});
  const quais = ids && new Set(ids);
  return {
    pasta, marca, titulo: projeto.titulo, pagina: projeto.pagina, ...(projeto.fontes?.length && { fontes: projeto.fontes.map(f => f.nome) }), ...(avisos.length && { avisos }),
    secoes: projeto.secoes.map(({ blocos, ...s }) => ({ ...s, blocos: blocos.filter(b => !quais || quais.has(b.id)).map(b => ({ ...(quais ? b : semCopia(b)), ...situacao(b) })) })),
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
  return { resumo: !blocos.length ? 'O documento não tem blocos que rodam R.' : ruins ? `${ruins} de ${blocos.length} blocos com problema.` : `${blocos.length} blocos rodaram sem erro.`, blocos };
}

// ----- O que o agente manda -----
type Campos = Record<string, JsonSchemaType>;
const objeto = (properties: Campos, required: string[] = []): JsonSchemaType => ({ type: 'object', properties, required, additionalProperties: false });
const t = (description: string, resto: JsonSchemaType = {}): JsonSchemaType => ({ type: 'string', description, ...resto });
const numero = (description: string, minimum: number, maximum: number, type: 'integer' | 'number' = 'integer'): JsonSchemaType => ({ type, minimum, maximum, description });
const sim = (description: string): JsonSchemaType => ({ type: 'boolean', description });
const livre = (description: string): JsonSchemaType => ({ type: 'object', description, additionalProperties: true });
const textos = (description: string): JsonSchemaType => ({ type: 'object', description, additionalProperties: { type: 'string' } });
const PASTA = t('Caminho completo da pasta do projeto, como listar_projetos devolve.');
const EDICOES: JsonSchemaType = {
  type: 'array', minItems: 1, maxItems: 500, description: 'Mudanças, na ordem. Veja o formato em guia, assunto projeto.',
  items: {
    // O núcleo confere os nomes: a mensagem dele diz qual está fora do lugar e onde pôr.
    type: 'object', required: ['acao'], additionalProperties: true,
    properties: {
      acao: { type: 'string', enum: [...ACOES] }, id: t('Bloco ou seção que muda.'), secao: t('Seção em que o bloco entra.'), depois_de: t('Id do bloco, ou da seção em inserir_secao.'), antes_de: t('Id do bloco.'),
      bloco: livre('Em inserir_bloco, o bloco com tipo e campos, sem id. Em inserir_elemento, o que muda no bloco, como largura.'), nome: t('Elemento da biblioteca.'), campos: livre('Valor de cada campo do elemento.'),
      mudancas: livre('Só o que muda. null tira a propriedade.'), modo: { type: 'string', enum: ['fluxo', 'livre'] }, fundo: t('Cor ou gradiente da seção.'), rodape: sim('Só em seção livre.'), titulo: t('Título do documento.'), pagina: livre('Papel, margens, rodapé e cabeçalho.'),
    },
  },
};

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

  ferramenta<{ assunto: AssuntoDoGuia }>('guia', 'Ler o guia', 'design: como fazer um documento bonito, com regras, direções visuais e exemplos prontos para adaptar. projeto: blocos, páginas, estilo e edições. elementos: como criar os seus. itens: gráficos e elementos feitos com uma função em R. Leia design e projeto antes de criar.',
    objeto({ assunto: { type: 'string', enum: Object.keys(GUIA) } }, ['assunto']), LE, async ({ assunto }) => [texto(GUIA[assunto])]);
  ferramenta('situacao', 'Ver a instalação', 'Versões do RDarter, do R, dos pacotes e do Pandoc, e as pastas em que um agente pode trabalhar. Use quando algo não roda.',
    objeto({}), LE, async () => [texto(await o.situacao())]);
  ferramenta('listar_projetos', 'Listar projetos', 'Projetos das pastas confiáveis, do mais novo para o mais antigo.',
    objeto({}), LE, async () => [texto((await o.listarProjetos()).map(({ pasta, titulo, paginas, blocosR, erros, testado, editadoEm }) => ({ pasta, titulo, secoes: paginas, blocosR, erros, testado, editadoEm })))]);
  ferramenta<{ pasta: string; blocos?: string[] }>('ler_projeto', 'Ler um projeto', 'O documento, com o id e o conteúdo de cada bloco e o resultado do último teste. Com blocos, devolve só esses, inteiros. A marca devolvida serve para editar_projeto.',
    objeto({ pasta: PASTA, blocos: { type: 'array', items: { type: 'string' }, description: 'Ids dos blocos.' } }, ['pasta']), LE, async ({ pasta, blocos }) => [texto(resumoDoProjeto(await o.lerProjeto(pasta), blocos))]);
  ferramenta<{ titulo: string; edicoes?: Edicao[] }>('criar_projeto', 'Criar um projeto', 'Cria um documento na pasta de projetos do RDarter. Ele nasce com a seção s1, em fluxo e vazia. Aceita as mesmas edições de editar_projeto.',
    objeto({ titulo: t('Título do documento. Também dá nome à pasta.', { minLength: 1, maxLength: 200 }), edicoes: EDICOES }, ['titulo']), MUDA, async ({ titulo, edicoes }) => [texto(await o.criarProjeto(titulo, edicoes))]);
  ferramenta<{ pasta: string; edicoes: Edicao[]; marca?: string }>('editar_projeto', 'Editar um projeto', 'Insere, muda, move e remove blocos e seções, e muda o título e o papel. Ou entram todas as edições, ou nenhuma. Devolve os ids criados e a marca nova.',
    objeto({ pasta: PASTA, edicoes: EDICOES, marca: t('A marca da sua última leitura. Se a pessoa mudou o documento depois dela, nada é gravado.') }, ['pasta', 'edicoes']), { ...MUDA, destructiveHint: true }, async ({ pasta, edicoes, marca }) => [texto(await o.editarProjeto(pasta, edicoes, marca))]);
  ferramenta<{ pasta: string; desde?: string; graficos?: boolean }>('testar', 'Rodar o R', 'Roda os blocos de R do documento, na ordem, e devolve a saída, os avisos e os erros de cada um. O código roda no computador da pessoa, com as permissões dela.',
    objeto({ pasta: PASTA, desde: t('Id de um bloco: roda dele em diante e aproveita o que já rodou antes. Sem ele, roda tudo com o ambiente limpo.'), graficos: sim('Devolve também os gráficos em imagem. O padrão é false.') }, ['pasta']), { ...MUDA, openWorldHint: true },
    async ({ pasta, desde, graficos }, { sinal, avancar }) => { const r = await o.testar(pasta, { desde, graficos }, sinal, (n, total) => avancar(n, total, `${n} de ${total} blocos`)); return [texto(resumoDoTeste(r.projeto, r.resultados)), ...imagens(r.imagens)]; });
  ferramenta<{ pasta: string; paginas?: number[]; dpi?: number }>('ver_paginas', 'Ver e revisar as páginas', 'Imagem das páginas como saem no PDF, com os resultados do último teste, e uma revisão: em corrigir, o que atrapalha a leitura (corte, sobreposição, contraste, letra pequena, fonte que falta); em melhorar, o que deixa o documento comum. Não roda o R: use testar antes. Sem paginas, mostra as 4 primeiras.',
    objeto({ pasta: PASTA, paginas: { type: 'array', items: { type: 'integer', minimum: 1 }, minItems: 1, maxItems: 8, description: 'Números das páginas, a partir de 1.' }, dpi: numero('Pontos por polegada. O padrão é 80. Aumente para ler letra pequena.', 40, 200) }, ['pasta']), LE,
    async ({ pasta, paginas, dpi }, { sinal }) => {
      const r = await o.verPaginas(pasta, { paginas, dpi }, sinal), { corrigir, melhorar } = r.revisao;
      return [texto({
        paginasNoTotal: r.total, ...(r.naoVistas.length && { aindaNaoVistas: r.naoVistas }),
        ...(r.semTeste.length && { aviso: `Estes blocos aparecem sem resultado, porque mudaram depois do último teste: ${r.semTeste.join(', ')}. Use testar.` }),
        revisao: corrigir.length || melhorar.length ? { ...(corrigir.length && { corrigir }), ...(melhorar.length && { melhorar }) } : 'Nada a corrigir nas medidas.',
        // A revisão mede, e não vê: sem este lembrete, o agente toma uma lista vazia como documento pronto.
        olhe: 'A revisão não vê tudo. Confira em cada imagem: coisas perto demais, desenho sobre texto inclinado ou dentro de foto, o que aparece primeiro, e se as páginas têm composições diferentes. Melhore pelo menos uma vez antes de exportar. Na dúvida, veja a página com dpi 150.',
      }), ...imagens(r.imagens)];
    });
  ferramenta<{ pasta: string; formato: TipoDeArquivo; nome?: string; substituir?: boolean }>('exportar', 'Exportar', 'Roda o documento do zero e grava o arquivo no lugar que o RDarter sugere. Devolve o caminho. Um erro no R interrompe a exportação.',
    objeto({ pasta: PASTA, formato: { type: 'string', enum: [...TIPOS_DE_ARQUIVO], description: 'pdf, docx (Word), html, png (uma imagem por página) ou qmd (Quarto).' }, nome: t('Nome do arquivo, sem a extensão. O padrão é o título do documento.', { maxLength: 200 }), substituir: sim('Troca um arquivo que já existe e que o RDarter não gerou. Só com a pessoa de acordo.') }, ['pasta', 'formato']),
    { ...MUDA, openWorldHint: true }, async ({ pasta, formato, nome, substituir }, { sinal }) => [texto(await o.exportar(pasta, formato, { nome, substituir }, sinal))]);
  ferramenta<{ pasta: string; arquivo?: string; dados?: string; nome?: string }>('importar_imagem', 'Importar uma imagem', 'Copia uma imagem para a pasta do projeto e devolve o caminho que vai em um bloco de imagem.',
    objeto({ pasta: PASTA, arquivo: t('Caminho completo de uma imagem que já está em uma pasta confiável.'), dados: t('Conteúdo em base64, no lugar de arquivo.'), nome: t('Nome do arquivo, quando vem em dados.') }, ['pasta']), MUDA, async ({ pasta, ...imagem }) => [texto(await o.importarImagem(pasta, imagem))]);

  ferramenta('listar_elementos', 'Listar elementos', 'A biblioteca da pessoa, com os campos de cada elemento. Serve para manter um padrão que ela já tem. Para um documento novo, crie os seus.',
    objeto({}), LE, async () => [texto((await o.listarElementos()).map(resumoDoElemento))]);
  ferramenta<{ nome: string }>('ler_elemento', 'Ler um elemento', 'O elemento inteiro: HTML, CSS e exemplo, ou o código da função em R.',
    objeto({ nome: t('Nome, como listar_elementos devolve.') }, ['nome']), LE, async ({ nome }) => [texto(await o.lerElemento(nome))]);
  ferramenta<NovoElemento & { ver?: boolean; folha?: boolean }>('salvar_elemento', 'Criar um elemento', 'Cria um elemento seu, guarda na biblioteca e devolve a imagem dele. Crie os elementos de cada documento: abertura, destaque, gráfico, conclusão. Mande html e css, ou uma função em r, ou pecas (como quem arrasta na tela). Leia guia, assuntos design e elementos.',
    objeto({
      rotulo: t('Nome que a pessoa vê.', { minLength: 1, maxLength: 120 }), tipo: { type: 'string', enum: ['html', 'funcao'] }, nome: t('Só para trocar um elemento que já existe. Sem ele, o RDarter cria um a partir do rótulo.', { pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' }), substituir: sim('Troca o elemento que já tem esse nome. Só com a pessoa de acordo.'),
      pecas: { type: 'array', minItems: 1, maxItems: 100, items: objeto({ peca: t('Nome da peça, como Tabela.'), x: numero('Distância da esquerda, em px.', -2000, 4000, 'number'), y: numero('Distância do topo, em px.', -2000, 8000, 'number'), largura: numero('Em px.', 1, 4000, 'number'), altura: numero('Em px. Sem ela, segue o conteúdo.', 1, 8000, 'number'), exemplo: textos('Valor de cada campo da peça.'), estilo: textos('Propriedades de CSS só desta peça.'), opcoes: { type: 'array', items: { type: 'string' } } }, ['peca', 'x', 'y']) },
      largura: numero('Largura do quadro. O padrão é 640, a página inteira.', 40, 4000, 'number'), altura: numero('Altura mínima do quadro.', 10, 8000, 'number'), fundo: t('Cor ou gradiente do quadro.'), cor: t('Cor da letra do quadro.'),
      html: t('Com um campo escrito {{nome}} em cada parte que muda.'), css: t('Só vale dentro do elemento.'), exemplo: textos('Valor de exemplo de cada campo. Em uma função, o código R de cada parâmetro sem valor, só para a imagem: { "dados": "data.frame(mes = c(\'Jan\', \'Fev\'), total = c(3, 5))" }.'), r: t('Código com a função em R.'), icone: t('Ícone de um item em R: item, grafico, tabela, texto, forma, imagem, lista ou aviso.'),
      ver: sim('Devolve também a imagem do elemento, como ver_elemento. O padrão é true.'), folha: sim('A imagem mostra o elemento em uma folha A4 inteira, de borda a borda.'),
    }, ['rotulo']), MUDA, async ({ ver = true, folha, ...e }, { sinal }) => {
      const { elemento, avisos } = await o.salvarElemento(e), salvo = { salvo: resumoDoElemento(elemento), ...(avisos.length && { avisos }) };
      if (!ver) return [texto(salvo)];
      try { const r = await o.verElemento(elemento.nome, { folha, dados: e.exemplo }, sinal); return [texto({ ...salvo, ...(r.resultado && { teste: resumoDoResultado(r.resultado) }), ...(r.corrigir.length && { corrigir: r.corrigir }) }), ...imagens([r.imagem])]; }
      catch (erro) { return [texto({ ...salvo, semImagem: erro instanceof Error ? erro.message : String(erro) })]; }
    });
  ferramenta<{ nome: string; meia?: boolean; folha?: boolean; exemplo?: Record<string, string> }>('ver_elemento', 'Ver um elemento', 'Imagem do elemento com os valores de exemplo. Um elemento com código em R roda antes.',
    objeto({ nome: t('Nome, como listar_elementos devolve.'), meia: sim('Mostra com a largura de meia página.'), folha: sim('Mostra em uma folha A4 inteira, de borda a borda.'), exemplo: textos('Em uma função, o código R de cada parâmetro sem valor.') }, ['nome']), LE,
    async ({ nome, meia, folha, exemplo }, { sinal }) => { const r = await o.verElemento(nome, { meia, folha, dados: exemplo }, sinal); return [...(r.resultado ? [texto(resumoDoResultado(r.resultado))] : []), ...(r.corrigir.length ? [texto({ corrigir: r.corrigir })] : []), ...imagens([r.imagem])]; });
  return s;
}
