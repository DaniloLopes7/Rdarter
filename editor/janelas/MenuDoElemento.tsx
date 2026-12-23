import { Menu } from '../comum/Menu';
import { editarElemento, excluirDaBiblioteca, exportarItem, usarElemento } from '../estado/acoes';
import { usarBiblioteca } from '../estado/biblioteca';
import { fecharMenu, usarInterface } from '../estado/interface';

export function MenuDoElemento() {
  const menu = usarInterface(s => s.menu?.tipo === 'elemento' ? s.menu : null), elemento = usarBiblioteca(s => s.elementos.find(e => e.nome === menu?.nome));
  if (!menu || !elemento) return null;
  return <>
    <div className="rd-fundo-de-menu" onClick={fecharMenu} onContextMenu={e => { e.preventDefault(); fecharMenu(); }} />
    <Menu tipo="elemento" className="rd-flutuante" rotulo={`Ações de ${elemento.rotulo}`} style={{ left: menu.x, top: menu.y }} aoFechar={fecharMenu} grupos={[
      [{ texto: 'Inserir no documento', icone: 'mais', aoEscolher: () => usarElemento(elemento) },
        elemento.tipo === 'funcao' && { texto: 'Editar função', icone: 'codigo', aoEscolher: () => editarElemento(elemento.nome) },
        elemento.tipo === 'funcao' && { texto: 'Exportar', icone: 'salvar', aoEscolher: () => void exportarItem(elemento.nome) },
        elemento.tipo === 'html' && { texto: 'Editar HTML e CSS', icone: 'codigo', aoEscolher: () => editarElemento(elemento.nome) }],
      [{ texto: elemento.tipo === 'funcao' ? 'Excluir item' : 'Excluir elemento', icone: 'excluir', apaga: true, aoEscolher: () => excluirDaBiblioteca(elemento.nome) }],
    ]} />
  </>;
}
