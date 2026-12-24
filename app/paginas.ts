import { mkdir, readFile, readdir, realpath } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { PonteRDarter } from '../nucleo/contrato';
import { usoDoElemento } from '../nucleo/blocos';
import { limparCss } from '../nucleo/elemento';
import { arquivosDoModelo } from '../nucleo/modelo-de-pagina';
import type { ModeloDePagina } from '../nucleo/tipos';
import { nomeDeModeloValido, validarModeloDePagina } from '../nucleo/validar';
import { caminhoSeguro, erroDe, Falha, gravar, responder } from './disco';
import { formatoDaFonte } from './fonte';
import { tipoImagem } from './protocolo';

interface Dependencias {
  dados: string;
  exigir(pasta: string): Promise<void>;
  limpar(trechos: string[]): Promise<string[]>;
  lixeira(caminho: string): Promise<void>;
}
const conferir = (caminho: string, dados: Uint8Array) => (/\.(ttf|otf|woff2?)$/i.test(caminho) ? formatoDaFonte(dados) : tipoImagem(dados));

/** "Meus modelos": páginas guardadas com as imagens e as fontes delas, uma por arquivo. */
export function criarPaginas(d: Dependencias): PonteRDarter['modelo'] {
  async function pasta() {
    const lugar = join(d.dados, 'modelos-de-pagina');
    await mkdir(lugar, { recursive: true });
    return realpath(lugar);
  }
  async function destino(nome: string) {
    if (!nomeDeModeloValido(nome)) throw new Falha('Nome de modelo inválido.');
    return caminhoSeguro(await pasta(), nome + '.json');
  }
  async function ler(nome: string) {
    const lido = await readFile(await destino(nome), 'utf8').catch((e) => { throw erroDe(e, 'ENOENT') ? new Falha('Este modelo não está mais na pasta.') : e; });
    const r = validarModeloDePagina(JSON.parse(lido));
    if (!r.ok || r.modelo.nome !== nome) throw new Falha('O arquivo deste modelo está estragado.');
    return r.modelo;
  }
  const semArquivos = ({ arquivos: _, ...m }: ModeloDePagina): ModeloDePagina => m;
  return {
    listar: () => responder(async () => {
      const lista: ModeloDePagina[] = [];
      // Um modelo estragado não esconde os outros.
      for (const nome of (await readdir(await pasta())).sort()) if (nome.endsWith('.json')) await ler(nome.slice(0, -5)).then((m) => lista.push(m), () => {});
      return lista;
    }),
    salvar: (origem, entrada) => responder(async () => {
      await d.exigir(origem);
      const r = validarModeloDePagina(entrada);
      if (!r.ok) throw new Falha(r.mensagem);
      const modelo = structuredClone(r.modelo), trechos: { html: string }[] = [], arquivos: Record<string, string> = {};
      for (const b of modelo.secao.blocos) {
        if (b.tipo === 'texto') trechos.push(b);
        const copia = usoDoElemento(b)?.copia;
        if (copia) { copia.css = limparCss(copia.css); trechos.push(copia); }
      }
      if (trechos.length) (await d.limpar(trechos.map((t) => t.html))).forEach((html, i) => { trechos[i]!.html = html; });
      for (const caminho of arquivosDoModelo(modelo)) {
        const dados = await readFile(await caminhoSeguro(origem, caminho)).catch(() => { throw new Falha(`Não encontrei o arquivo ${caminho}, que esta página usa.`); });
        conferir(caminho, dados);
        arquivos[caminho] = dados.toString('base64');
      }
      const pronto: ModeloDePagina = { ...modelo, ...(Object.keys(arquivos).length && { arquivos }) };
      await gravar(await destino(modelo.nome), JSON.stringify(pronto));
      return pronto;
    }),
    usar: (para, nome) => responder(async () => {
      await d.exigir(para);
      const modelo = await ler(nome), trocas = new Map<string, string>();
      for (const [caminho, texto] of Object.entries(modelo.arquivos ?? {})) {
        const dados = Buffer.from(texto, 'base64'), corte = caminho.lastIndexOf('.');
        conferir(caminho, dados);
        for (let n = 1; ; n++) {
          const novo = n === 1 ? caminho : `${caminho.slice(0, corte)}-${n}${caminho.slice(corte)}`, lugar = await caminhoSeguro(para, novo);
          const igual = await readFile(lugar).catch((e) => { if (!erroDe(e, 'ENOENT')) throw e; return null; });
          if (igual && !igual.equals(dados)) continue;
          if (!igual) { await mkdir(dirname(lugar), { recursive: true }); await gravar(lugar, dados); }
          trocas.set(caminho, novo);
          break;
        }
      }
      for (const b of modelo.secao.blocos) if (b.tipo === 'imagem') b.arquivo = trocas.get(b.arquivo) ?? b.arquivo;
      for (const f of modelo.fontes ?? []) f.arquivo = trocas.get(f.arquivo) ?? f.arquivo;
      return semArquivos(modelo);
    }),
    excluir: (nome) => responder(async () => {
      const arquivo = await destino(nome);
      try { await d.lixeira(arquivo); }
      catch (e) { throw new Falha('Não consegui mandar o modelo para a lixeira.', undefined, String(e)); }
      return null;
    }),
  };
}
