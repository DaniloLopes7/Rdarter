import { rodaR, soLivre } from '../../nucleo/blocos';
import { ordenarPelaLeitura, rodarAntes, rodarDepois } from '../../nucleo/livre';
import type { Bloco } from '../../nucleo/tipos';
import { Menu } from '../comum/Menu';
import { duplicarBlocos, podeVirarElemento, salvarBlocoComoElemento } from '../estado/acoes';
import { mudarDocumento } from '../estado/documento';
import { fecharMenu } from '../estado/interface';
import { agruparBlocos, desagruparBlocos, editarBloco, estaoAgrupados, excluir, levarParaPaginaEmFluxo, paraCamada, travar } from './acoes';

const EDITAR: Partial<Record<Bloco['tipo'], string>> = { texto: 'Editar texto', tabela: 'Editar células', codigo: 'Editar código', elemento: 'Editar campos', item: 'Editar ajustes' };

/** Menu do bloco, ou dos blocos selecionados, em página livre. */
export function MenuDoBloco({ blocos, secao }: { blocos: readonly Bloco[]; secao: string }) {
  const ids = blocos.map(b => b.id), um = blocos.length === 1 ? blocos[0]! : null, travados = blocos.every(b => b.travado), verbo = um && EDITAR[um.tipo];
  return (
    <Menu
      rotulo="Ações do bloco" tipo="livre" aoFechar={fecharMenu}
      grupos={[
        [
          um && !!verbo && { texto: verbo, icone: 'editar', atalho: 'Enter', aoEscolher: () => editarBloco(um) },
          { texto: 'Duplicar', icone: 'duplicar', atalho: 'Ctrl D', aoEscolher: () => duplicarBlocos(ids) },
          um && podeVirarElemento(um) && { texto: 'Salvar como elemento', icone: 'salvar', aoEscolher: () => void salvarBlocoComoElemento(um.id) },
        ], [
          { texto: 'Trazer para a frente', icone: 'frente', atalho: ']', aoEscolher: () => paraCamada(ids, 'frente') },
          { texto: 'Enviar para trás', icone: 'tras', atalho: '[', aoEscolher: () => paraCamada(ids, 'tras') },
          estaoAgrupados(blocos) ? { texto: 'Desagrupar', icone: 'agrupar', atalho: 'Ctrl Shift G', aoEscolher: () => desagruparBlocos(ids) }
            : !um && { texto: 'Agrupar', icone: 'agrupar', atalho: 'Ctrl G', aoEscolher: () => agruparBlocos(ids) },
          { texto: travados ? 'Destravar' : 'Travar', icone: 'travar', aoEscolher: () => travar(ids, !travados) },
        ],
        um && rodaR(um) ? [
          { texto: 'Rodar antes', icone: 'subir', aoEscolher: () => mudarDocumento(p => rodarAntes(p, um.id)) },
          { texto: 'Rodar depois', icone: 'descer', aoEscolher: () => mudarDocumento(p => rodarDepois(p, um.id)) },
          { texto: 'Ordenar pela leitura', icone: 'entrelinha', aoEscolher: () => mudarDocumento(p => ordenarPelaLeitura(p, secao)) },
        ] : [],
        [
          um && !soLivre(um.tipo) && { texto: 'Levar para página em fluxo', icone: 'quebra', aoEscolher: () => levarParaPaginaEmFluxo(um.id) },
          { texto: 'Excluir', icone: 'excluir', atalho: 'Delete', apaga: true, aoEscolher: () => excluir(ids) },
        ],
      ]}
    />
  );
}
