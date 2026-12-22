import { novoBloco, textoDoHtml } from './blocos';
import { escapar } from './elemento';
import { MODELOS, detalheDoDocumento, tituloDoDocumento } from './modelos';
import type { Bloco, BlocoCodigo, Projeto } from './tipos';
import { objeto, validarProjeto } from './validar';

function documento(nome: string) {
  const projeto = MODELOS[0]!.criar();
  projeto.titulo = nome;
  projeto.secoes[0]!.blocos = [];
  return projeto;
}
function concluir(projeto: Projeto, avisos: string[] = []) {
  let n = 0;
  for (const pagina of projeto.secoes) for (const bloco of pagina.blocos) bloco.id = 'b' + ++n;
  const r = validarProjeto(projeto);
  if (!r.ok) throw Error(r.mensagem);
  return { projeto: r.projeto, avisos: avisos.concat(r.avisos) };
}
function cabecalho(html: string): Bloco {
  return { tipo: 'texto', id: '', html: '<p>' + html + '</p>', estilo: novoBloco('titulo', '').estilo };
}

// As posições no texto mascarado coincidem com as do original.
function mascararR(r: string) {
  return r.replace(
    /#.*|"(?:\\[\s\S]|[^"\\])*("|$)|'(?:\\[\s\S]|[^'\\])*('|$)|`(?:\\[\s\S]|[^`\\])*(`|$)/g,
    (trecho) => trecho.replace(/[^\n]/g, ' '),
  );
}
export function importarR(r: string, nome: string) {
  const projeto = documento(nome),
    blocos = projeto.secoes[0]!.blocos;
  const linhas = r.split('\n');
  let inicio = 0,
    aspas = '',
    nivel = 0,
    continua = false;
  function codigo(fim: number) {
    const r = linhas.slice(inicio, fim).join('\n').replace(/^(?:[ \t]*\n)+|\s+$/g, '');
    if (r || (fim === linhas.length && !blocos.length)) blocos.push({ tipo: 'codigo', id: '', r });
  }
  for (const [i, linha] of linhas.entries()) {
    const comentario = linha.trim();
    const secao =
      !aspas && !nivel && !continua && comentario.startsWith('#') && /(?:----|====|####)$/.test(comentario)
        ? comentario
            .replace(/^#+/, '')
            .replace(/(?:-{4,}|={4,}|#{4,})$/, '')
            .trim()
        : '';
    if (secao) {
      if (i || blocos.length) codigo(i);
      blocos.push(cabecalho(escapar(secao)));
      inicio = i + 1;
      continue;
    }
    let ultimo = '';
    for (let j = 0; j < linha.length; j++) {
      const c = linha[j]!;
      if (aspas) {
        if (c === '\\') j++;
        else if (c === aspas) {
          aspas = '';
          ultimo = c;
        }
      } else if (c === '#') break;
      else if ('"\'`'.includes(c)) aspas = c;
      else if ('([{'.includes(c)) nivel++;
      else if (')]}'.includes(c)) nivel = Math.max(0, nivel - 1);
      if (!aspas && c.trim()) ultimo = c;
    }
    if (ultimo) continua = '+-*/^=<>|&%:$@~!,'.includes(ultimo);
  }
  codigo(linhas.length);
  return concluir(projeto);
}

interface Trecho {
  linguagem: string;
  opcoes: string;
  codigo: string;
}
export function prepararMarkdown(texto: string, chave: string) {
  const linhas = texto.split('\n'),
    saida: string[] = [],
    trechos = new Map<string, Trecho>();
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i]!,
      cerca = linha.match(/^([ \t]*)(`{3,}|~{3,})(.*)$/);
    if (!cerca) {
      if (quebra(linha) || atalho(linha)) saida.push('', linha.trim(), '');
      else saida.push(linha);
      continue;
    }
    const marca = cerca[2]!;
    const fim = (l: string) => {
      const valor = l.trim();
      return valor.length >= marca.length && (marca[0] === '`' ? /^`+$/ : /^~+$/).test(valor);
    };
    const abertura = cerca[3]!.trim().match(/^\{\s*([\w+-][\w.+-]*)(.*)\}$/);
    const inicio = i++;
    while (i < linhas.length && !fim(linhas[i]!)) i++;
    if (!abertura) {
      saida.push(linhas.slice(inicio, i + 1).join('\n'));
      continue;
    }
    const id = chave + '-' + trechos.size;
    const codigo = linhas
      .slice(inicio + 1, i)
      .map((l) => (l.startsWith(cerca[1]!) ? l.slice(cerca[1]!.length) : l))
      .join('\n');
    trechos.set(id, { linguagem: abertura[1]!, opcoes: abertura[2]!, codigo });
    saida.push('', '```{=rdarter}', id, '```', '');
  }
  return { texto: saida.join('\n'), trechos };
}

type Opcoes = Map<string, string>;
function lerOpcoes(texto: string, opcoes: Opcoes) {
  const mascara = mascararR(texto);
  let nivel = 0,
    inicio = 0;
  for (let i = 0; i <= texto.length; i++) {
    const c = mascara[i] ?? ',';
    if ('([{'.includes(c)) nivel++;
    if (')]}'.includes(c)) nivel--;
    if (nivel || c !== ',') continue;
    const par = texto
      .slice(inicio, i)
      .trim()
      .match(
        /^(echo|eval|include|results|output)\s*[:=]\s*(true|false|T|F|hide|hold|markup|asis|["'](?:hide|hold|markup|asis)["'])\s*(?:#.*)?$/i,
      );
    if (par) opcoes.set(par[1]!.toLowerCase(), par[2]!.replace(/["']/g, '').toLowerCase());
    inicio = i + 1;
  }
}
function blocoR(t: Trecho, padrao: Opcoes): BlocoCodigo {
  const opcoes = new Map(padrao);
  lerOpcoes(t.opcoes, opcoes);
  const r = t.codigo
    .split('\n')
    .filter((l) => {
      if (!/^\s*#\|/.test(l)) return true;
      lerOpcoes(l.replace(/^\s*#\|/, ''), opcoes);
      return false;
    })
    .join('\n');
  const ligado = (nome: string) => !['false', 'f', 'hide'].includes(opcoes.get(nome) ?? '');
  const executar = ligado('eval');
  if (executar) {
    const mascara = mascararR(r);
    for (const chamada of mascara.matchAll(/(?:^|[;\n])[ \t]*(?:knitr::)?opts_chunk\s*\$\s*set\s*\(/g)) {
      const inicio = chamada.index + chamada[0].length;
      let nivel = 1;
      for (let i = inicio; i < mascara.length; i++) {
        if (mascara[i] === '(') nivel++;
        if (mascara[i] === ')' && !--nivel) {
          lerOpcoes(r.slice(inicio, i), padrao);
          break;
        }
      }
    }
  }
  return {
    tipo: 'codigo',
    id: '',
    r,
    executar,
    mostrarCodigo: ligado('include') && ligado('echo'),
    mostrarResultado: ligado('include') && ligado('results') && ligado('output'),
  };
}

const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const tipo = (v: unknown) => (objeto(v) ? String(v.t) : '');
const conteudo = (v: unknown) => (objeto(v) ? lista(v.c) : []);
const marcas = new Map(
  Object.entries({
    Strong: 'strong',
    Emph: 'em',
    Strikeout: 's',
    Underline: 'u',
    Subscript: 'sub',
    Superscript: 'sup',
    BulletList: 'ul',
    OrderedList: 'ol',
  }),
);

export function importarPandoc(arvore: unknown, nome: string, trechos = new Map<string, Trecho>()) {
  if (!objeto(arvore) || !Array.isArray(arvore.blocks)) throw Error('Não consegui ler o documento.');
  const avisos: string[] = [],
    contagem = new Map<string, number>(),
    padrao: Opcoes = new Map();
  function contar(rotulo: string) {
    contagem.set(rotulo, (contagem.get(rotulo) ?? 0) + 1);
  }
  function html(v: unknown): string {
    if (Array.isArray(v)) return v.map(html).join('');
    if (!objeto(v)) return '';
    const t = tipo(v),
      c = conteudo(v);
    const marca = marcas.get(t);
    if (marca) {
      const corpo =
        marca === 'ul' || marca === 'ol'
          ? lista(marca === 'ol' ? c[1] : c)
              .map((item) => '<li>' + html(item) + '</li>')
              .join('')
          : html(c);
      return '<' + marca + '>' + corpo + '</' + marca + '>';
    }
    switch (t) {
      case 'Str':
      case 'MetaString':
        return escapar(String(v.c));
      case 'Space':
      case 'SoftBreak':
        return ' ';
      case 'LineBreak':
        return '<br>';
      case 'Plain':
      case 'Para':
        return '<p>' + html(c) + '</p>';
      case 'MetaList':
        return c.map(html).join(', ');
      case 'MetaMap':
        return objeto(v.c) ? html(v.c.name) : '';
      case 'Note':
        contar('Notas');
        return ' (' + escapar(textoDoHtml(html(c))) + ')';
      case 'Code':
        if (/^r\s/.test(String(c[1]))) contar('Código R no texto');
        return escapar(String(c[1]));
      case 'Math':
        contar('Fórmulas');
        return escapar(String(c[1]));
      case 'Cite':
        contar('Referências');
        return html(c[1]);
      case 'Quoted':
        return tipo(c[0]) === 'SingleQuote' ? '‘' + html(c[1]) + '’' : '“' + html(c[1]) + '”';
      case 'Link': {
        const url = String(lista(c[2])[0]);
        return /^(https?:\/\/|mailto:)/i.test(url)
          ? '<a href="' + escapar(url) + '">' + html(c[1]) + '</a>'
          : html(c[1]);
      }
      case 'RawInline':
      case 'RawBlock':
        return comentario(c) ? '' : escapar(String(c[1]));
      // Dentro de lista ou nota não cabe outro bloco: o conteúdo fica no próprio texto.
      case 'CodeBlock':
        return '<p>' + escapar(String(c[1])).replaceAll('\n', '<br>') + '</p>';
      case 'LineBlock':
        return '<p>' + c.map(html).join('<br>') + '</p>';
      case 'Header':
        return '<p><strong>' + html(c[2]) + '</strong></p>';
      case 'Table':
        contar('Tabelas dentro de listas');
        return [...lista(lista(c[3])[1]), ...lista(c[4]).flatMap((x) => [...lista(lista(x)[2]), ...lista(lista(x)[3])])]
          .map((fila) => '<p>' + lista(lista(fila)[1]).map((cel) => escapar(texto(lista(cel)[4]))).join(' | ') + '</p>')
          .join('');
      case 'Image':
        contar('Imagens no meio do texto');
        return html(c[1]);
      case 'Span':
      case 'Div':
        return html(c[1]);
      default:
        return html(c);
    }
  }
  const texto = (v: unknown) => textoDoHtml(html(v));
  const meta = objeto(arvore.meta) ? arvore.meta : {};
  const titulo = texto(meta.title) || nome,
    projeto = documento(titulo);
  let blocos = projeto.secoes[0]!.blocos;
  blocos.push(tituloDoDocumento(titulo));
  for (const campo of ['subtitle', 'author', 'date']) {
    const valor = texto(meta[campo]);
    if (valor) blocos.push(detalheDoDocumento(valor));
  }
  let pendente = '',
    primeiro = true,
    paginas = 0;
  function fechar() {
    if (pendente) blocos.push({ tipo: 'texto', id: '', html: pendente });
    pendente = '';
  }
  function pagina() {
    fechar();
    blocos = [];
    projeto.secoes.push({ id: 'q' + projeto.secoes.length, modo: 'fluxo', blocos });
  }
  function imagem(v: unknown, legenda = '') {
    fechar();
    const [attr, alt, alvo] = conteudo(v);
    const campos = new Map(lista(lista(attr)[2]).map((x) => [String(lista(x)[0]), String(lista(x)[1])]));
    let arquivo = String(lista(alvo)[0]);
    try {
      arquivo = decodeURIComponent(arquivo);
    } catch {
      /* O nome pode conter um % literal. */
    }
    if (/^[/\\]|[:\0]|(^|[/\\])\.\.([/\\]|$)/.test(arquivo)) {
      avisos.push('Não importei a imagem “' + arquivo + '”. Use uma imagem da pasta do documento.');
      if (legenda || texto(alt)) pendente = '<p>' + escapar(legenda || texto(alt)) + '</p>';
      return;
    }
    arquivo = arquivo.replace(/^(?:\.\/)+/, '');
    const largura = campos.get('width')?.match(/^([\d.]+)%$/);
    blocos.push({
      tipo: 'imagem',
      id: '',
      arquivo,
      descricao: campos.get('fig-alt') || texto(alt),
      legenda: legenda || texto(alt) || String(lista(alvo)[1] ?? '').replace(/^fig:/, ''),
      larguraPorcento: largura && Number(largura[1]) ? Math.max(10, Math.min(100, Number(largura[1]))) : 100,
    });
  }
  function tabela(c: unknown[]) {
    const alinhamentos = lista(c[2]).map((x) =>
      tipo(lista(x)[0]) === 'AlignRight' ? 'right' : tipo(lista(x)[0]) === 'AlignCenter' ? 'center' : 'left',
    );
    const linhas: string[][] = [],
      ocupadas: number[] = [];
    const filas = [
      ...lista(lista(c[3])[1]),
      ...lista(c[4]).flatMap((x) => [...lista(lista(x)[2]), ...lista(lista(x)[3])]),
      ...lista(lista(c[5])[1]),
    ];
    for (const fila of filas) {
      const linha: string[] = Array(alinhamentos.length).fill('');
      let j = 0;
      for (const celula of lista(lista(fila)[1])) {
        const cel = lista(celula),
          altura = Number(cel[2]),
          largura = Number(cel[3]);
        while ((ocupadas[j] ?? 0) > linhas.length) j++;
        if (altura > 1 || largura > 1) contar('Células mescladas separadas');
        linha[j] = texto(cel[4]);
        for (let k = 0; k < Math.min(largura, alinhamentos.length); k++)
          ocupadas[j++] = linhas.length + altura;
      }
      linhas.push(linha);
    }
    blocos.push({ tipo: 'tabela', id: '', linhas, alinhamentos });
  }
  function percorrer(itens: unknown[]) {
    for (const item of itens) {
      const t = tipo(item),
        c = conteudo(item);
      if (t === 'HtmlConvertido') {
        percorrer(c);
        continue;
      }
      if (t === 'Div') {
        const classes = lista(lista(c[0])[1]).join(' ');
        if (/\bpagina\b/.test(classes)) {
          if (paginas > 0) pagina();
          paginas++;
        }
        if (/tabset/.test(classes)) contar('Abas');
        if (/\bcolumns\b/.test(classes)) contar('Colunas');
        if (/callout/.test(classes)) {
          contar('Caixas de destaque (callouts)');
          const titulo = lista(lista(c[0])[2]).find((x) => lista(x)[0] === 'title');
          if (titulo) pendente += '<p>' + escapar(String(lista(titulo)[1])) + '</p>';
        }
        percorrer(lista(c[1]));
        continue;
      }
      if (t === 'BlockQuote') {
        percorrer(c);
        continue;
      }
      if (t === 'Para' || t === 'Plain') {
        if (atalho(textoSemAviso(c))) {
          pagina();
          continue;
        }
        let parte: unknown[] = [];
        function paragrafo() {
          if (parte.length) pendente += '<p>' + html(parte) + '</p>';
          parte = [];
        }
        for (const no of c) {
          if (tipo(no) === 'Image') {
            paragrafo();
            imagem(no);
          } else if (tipo(no) === 'RawInline' && quebra(conteudo(no)[1])) {
            paragrafo();
            pagina();
          } else parte.push(no);
        }
        paragrafo();
        continue;
      }
      if (t === 'BulletList' || t === 'OrderedList') {
        pendente += html(item);
        continue;
      }
      if (t === 'RawBlock' && comentario(c)) continue;
      if (t === 'LineBlock') {
        pendente += html(item);
        continue;
      }
      fechar();
      if (t === 'Header') {
        const valor = html(c[2]);
        if (lista(lista(c[1])[1]).includes('tabset')) contar('Abas');
        if (c[0] === 1 && primeiro) {
          primeiro = false;
          if (textoDoHtml(valor) === titulo) continue;
        }
        blocos.push(cabecalho(valor));
      } else if (t === 'Table') tabela(c);
      else if (t === 'Figure') percorrerFigura(c);
      else if (t === 'RawBlock' && quebra(c[1])) pagina();
      else {
        const trecho = t === 'RawBlock' && c[0] === 'rdarter' ? trechos.get(String(c[1])) : undefined;
        if (trecho?.linguagem.toLowerCase() === 'r') blocos.push(blocoR(trecho, padrao));
        else if (trecho || t === 'CodeBlock') {
          if (trecho) contar('Código de outra linguagem (' + trecho.linguagem + ')');
          blocos.push({
            tipo: 'texto',
            id: '',
            html: '<p>' + escapar(trecho?.codigo ?? String(c[1])).replaceAll('\n', '<br>') + '</p>',
            estilo: { fonte: 'JetBrains Mono' },
          });
        } else {
          const valor = texto(item);
          if (valor) pendente = '<p>' + escapar(valor) + '</p>';
        }
      }
    }
  }
  function percorrerFigura(c: unknown[]) {
    const no = conteudo(lista(c[2])[0])[0];
    if (tipo(no) === 'Image') imagem(no, texto(lista(c[1])[1]));
    else percorrer(lista(c[2]));
  }
  percorrer(arvore.blocks);
  fechar();
  for (const [rotulo, n] of contagem)
    avisos.push(
      rotulo +
        ' — ' +
        n +
        '. ' +
        (rotulo.startsWith('Células') ? 'Confira a tabela.' : 'Mantive o conteúdo como texto.'),
    );
  return concluir(projeto, avisos);
}
const comentario = (c: unknown[]) => c[0] === 'html' && /^\s*(?:<!--[\s\S]*?-->\s*)+$/.test(String(c[1]));
const quebra = (v: unknown) => /^\\(?:newpage|pagebreak)(?:\[\d\])?$/.test(String(v).trim());
const atalho = (v: string) => /^\{\{<\s*pagebreak\s*>\}\}$/.test(v.trim());
function textoSemAviso(c: unknown[]) {
  return c.map((x) => (objeto(x) && x.t === 'Str' ? x.c : tipo(x) === 'Space' ? ' ' : '')).join('');
}
