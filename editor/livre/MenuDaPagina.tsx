import { ordenarPelaLeitura } from '../../nucleo/livre';
import type { Secao } from '../../nucleo/tipos';
import { Menu } from '../comum/Menu';
import { mudarDocumento } from '../estado/documento';
import { fecharMenu } from '../estado/interface';
import { colar, selecionarTudo, temGuardado } from './acoes';

/** Clique direito no vazio da folha. */
export function MenuDaPagina({ secao }: { secao: Secao }) {
  return (
    <Menu
      rotulo="Ações da página" tipo="livre" aoFechar={fecharMenu}
      grupos={[[
        temGuardado() && { texto: 'Colar', icone: 'duplicar', atalho: 'Ctrl V', aoEscolher: colar },
        { texto: 'Selecionar tudo', icone: 'agrupar', atalho: 'Ctrl A', aoEscolher: () => selecionarTudo(secao) },
        { texto: 'Ordenar pela leitura', icone: 'entrelinha', aoEscolher: () => mudarDocumento(p => ordenarPelaLeitura(p, secao.id)) },
      ]]}
    />
  );
}
