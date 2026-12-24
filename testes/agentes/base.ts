import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll } from 'vitest';
import { criarOficina, type DependenciasDaOficina } from '../../agentes/oficina';
import type { Trabalho } from '../../app/pedido-de-trabalho';
import type { Configuracoes } from '../../nucleo/tipos';

const criadas: string[] = [];
afterAll(() => Promise.all(criadas.splice(0).map(p => rm(p, { recursive: true, force: true, maxRetries: 3 }))));
/** Pasta só deste arquivo de teste. Some no fim dele. */
export async function pastaDeTeste(nome: string) {
  const pasta = await realpath(await mkdtemp(join(tmpdir(), `rdarter-${nome}-`)));
  criadas.push(pasta);
  return pasta;
}

/** Uma instalação de mentira: pasta de dados, pasta de projetos e a chave ligada. O Chromium anota o que recebeu. */
export async function instalar(mais: Partial<DependenciasDaOficina> = {}) {
  const casa = await pastaDeTeste('agentes'), dados = join(casa, 'dados'), projetos = join(casa, 'RDarter'), trabalhos: Trabalho[] = [];
  await mkdir(join(projetos, 'elementos'), { recursive: true });
  await mkdir(dados);
  const config: Configuracoes = {
    versao: 2, agentes: true, r: { idioma: 'pt_BR', caminho: null }, execucao: { testarEnquantoEscrevo: true, esperaSegundos: 1.5, tempoLimitePadrao: 10 },
    seguranca: { avisarProjetoDesconhecido: true, pastasConfiaveis: [projetos] }, pastas: { projetos, elementos: join(projetos, 'elementos') }, recentes: [],
  };
  const configurar = (c: Partial<Configuracoes>) => writeFile(join(dados, 'configuracoes.json'), JSON.stringify(Object.assign(config, c)));
  await configurar({});
  const deps: DependenciasDaOficina = {
    raiz: resolve('.'), dados, versao: '0.0.0',
    chromium: async (trabalho, usar) => {
      trabalhos.push(trabalho);
      // A limpeza de verdade é do DOMPurify, no Chromium, e tem teste próprio.
      if (trabalho.tipo === 'limpar') return usar(trabalho.trechos.map(t => t.replace(/<script[\s\S]*?<\/script>/g, '')) as never);
      const png = join(casa, 'pagina.png');
      await writeFile(png, 'png');
      return usar((trabalho.tipo === 'exportar' ? { arquivo: join(projetos, 'Notas.pdf'), paginas: 1 } : { total: 1, paginas: [{ numero: 1, arquivo: png }] }) as never);
    },
    ...mais,
  };
  return { casa, dados, projetos, configurar, trabalhos, deps, oficina: criarOficina(deps) };
}
