import { access, copyFile, mkdir, readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';
import type { Configuracoes } from '../nucleo/tipos';
import type { PonteRDarter } from '../nucleo/contrato';
import { objeto } from '../nucleo/validar';
import { caminhoSeguro, gravar, responder, erroDe, Falha } from './disco';

const caminho = (v: unknown) => typeof v === 'string' && isAbsolute(v) && !v.includes('\0');
const umDe = (v: unknown, ...opcoes: number[]) => opcoes.some(n => n === v);
export function validarConfiguracoes(v: unknown): v is Configuracoes {
  if (!objeto(v) || v.versao !== 2) return false;
  const { r, execucao, pastas, seguranca, recentes, tema, agentes } = v;
  return (agentes === undefined || typeof agentes === 'boolean') && (tema === undefined || tema === 'claro' || tema === 'escuro' || tema === 'sistema') && objeto(r) && (r.caminho === null || caminho(r.caminho)) && typeof r.idioma === 'string' && /^[a-z]{2}_[A-Z]{2}$/.test(r.idioma)
    && objeto(execucao) && typeof execucao.testarEnquantoEscrevo === 'boolean'
    && umDe(execucao.esperaSegundos, 1.5, 3, 5) && umDe(execucao.tempoLimitePadrao, 10, 30, 60)
    && objeto(pastas) && caminho(pastas.projetos) && caminho(pastas.elementos)
    && objeto(seguranca) && typeof seguranca.avisarProjetoDesconhecido === 'boolean'
    && Array.isArray(seguranca.pastasConfiaveis) && seguranca.pastasConfiaveis.every(caminho)
    && Array.isArray(recentes) && recentes.every(caminho);
}

/** `somenteLer`: quem usa é outro processo. O arquivo é do app aberto, e uma gravação daqui desfaria a mudança que a pessoa acabou de fazer lá. */
export async function criarConfiguracoes(dados: string, documentos: string, escolher: () => Promise<string[]>, somenteLer = false) {
  if (!somenteLer) await mkdir(dados, { recursive: true });
  const arquivo = await caminhoSeguro(await realpath(dados), 'configuracoes.json');
  const projetos = join(documentos, 'RDarter');
  let atual: Configuracoes = {
    versao: 2, r: { idioma: 'pt_BR', caminho: null },
    execucao: { testarEnquantoEscrevo: true, esperaSegundos: 1.5, tempoLimitePadrao: 10 },
    seguranca: { avisarProjetoDesconhecido: true, pastasConfiaveis: [projetos] },
    pastas: { projetos, elementos: join(projetos, 'elementos') }, recentes: [],
  };
  try {
    const salvo: unknown = JSON.parse(await readFile(arquivo, 'utf8'));
    if (!validarConfiguracoes(salvo)) throw new SyntaxError('Configuração inválida.');
    atual = salvo;
  } catch (e) {
    // O app abre com o padrão, e o arquivo estragado fica guardado para conferência.
    if (e instanceof SyntaxError && somenteLer) throw new Falha('Não consegui ler as configurações do RDarter. Abra o app e tente de novo.');
    if (e instanceof SyntaxError) await copyFile(arquivo, join(dirname(arquivo), 'configuracoes.anterior.json')).catch(() => {});
    else if (!erroDe(e, 'ENOENT')) throw e;
  }
  // Só cria a pasta padrão. Uma pasta escolhida que sumiu pode estar em um disco desligado:
  // criar outra no lugar esconderia os projetos. Quem lista as pastas avisa.
  if (!somenteLer && atual.pastas.projetos === projetos) await mkdir(projetos, { recursive: true }).catch(() => {});
  if (!somenteLer && dirname(atual.pastas.elementos) === atual.pastas.projetos) await mkdir(atual.pastas.elementos).catch(() => {});

  let fila: Promise<unknown> = Promise.resolve();
  function atualizar(mudar: (c: Configuracoes) => Configuracoes): Promise<Configuracoes> {
    if (somenteLer) return Promise.resolve(structuredClone(atual));
    const vez = fila.then(async () => {
      const nova = mudar(atual);
      if (!validarConfiguracoes(nova)) throw new Falha('Configuração inválida.');
      await gravar(arquivo, JSON.stringify(nova, null, 2));
      atual = nova;
      return structuredClone(nova);
    });
    fila = vez.catch(() => {});
    return vez;
  }
  const configuracoes: Omit<PonteRDarter['configuracoes'], 'conexao'> = {
    ler: async () => structuredClone(atual),
    salvar: c => responder(async () => {
      if (!validarConfiguracoes(c) || c.r.caminho !== atual.r.caminho ||
        c.pastas.projetos !== atual.pastas.projetos || c.pastas.elementos !== atual.pastas.elementos ||
        JSON.stringify(c.seguranca.pastasConfiaveis) !== JSON.stringify(atual.seguranca.pastasConfiaveis))
        throw new Falha('Escolha os caminhos pela janela do sistema.');
      return atualizar(a => ({ ...c, recentes: a.recentes }));
    }),
    escolherPasta: qual => responder(async () => {
      const [pasta] = await escolher();
      if (!pasta) return null;
      const destino = await realpath(pasta);
      // O que nascesse ali iria para a lixeira junto com o projeto.
      for (let p = destino; ; p = dirname(p)) {
        if (await access(join(p, 'projeto.json')).then(() => true, () => false))
          throw new Falha(p === destino ? 'Esta pasta já é um projeto. Escolha outra para guardar ' + (qual === 'projetos' ? 'os projetos.' : 'os elementos.')
            : `Esta pasta está dentro de um projeto (${p}). Escolha outra.`);
        if (dirname(p) === p) break;
      }
      return atualizar(a => {
        const seguranca = { ...a.seguranca };
        if (qual === 'projetos') seguranca.pastasConfiaveis = [...new Set([...seguranca.pastasConfiaveis, destino])];
        return { ...a, seguranca, pastas: { ...a.pastas, [qual]: destino } };
      });
    }),
  };
  return {
    configuracoes, obter: () => atual,
    definirR: async (caminho: string) => { await atualizar(a => ({ ...a, r: { ...a.r, caminho } })); },
    recente: async (pasta: string) => { await atualizar(a => ({ ...a, recentes: [pasta, ...a.recentes.filter(p => p !== pasta)].slice(0, 30) })); },
    /** Espera as gravações pedidas até agora. */
    terminar: async () => { await fila; },
  };
}
