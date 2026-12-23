import { EXEMPLOS_DE_ITEM } from '../../nucleo/exemplos-de-item';
import { ItemDaLista } from '../comum/ItemDaLista';
import { mudarRascunho } from '../estado/rascunho';
import { iconeDoItem } from './icones-de-item';

const REGRAS = [['"#1f5fbf"', 'cor'], ['58', 'número'], ['# [1 a 9]', 'limites do número'], ['TRUE', 'chave'], ['c("a", "b")', 'lista'], ['"texto"', 'texto'], ['sem valor', 'variável do documento']] as const;

/** Trocar o código por um exemplo tem desfazer, como qualquer mudança do rascunho. */
export function ExemplosDeItem() {
  return <>
    <h2 className="rd-titulo-lateral rd-titulo-lateral--pecas">Começar de um exemplo</h2>
    {EXEMPLOS_DE_ITEM.map(e => <ItemDaLista key={e.nome} tipo="elemento" icone={iconeDoItem(e.icone)} texto={e.nome} onClick={() => mudarRascunho({ r: e.r, valores: {} })} />)}
    <div className="rd-dica-lateral">
      <strong>Ajustes</strong>Cada parâmetro da função vira um controle no painel. O valor padrão diz qual:
      <dl>{REGRAS.map(([codigo, vira]) => <div key={vira} style={{ display: 'contents' }}><dt>{codigo}</dt><dd>{vira}</dd></div>)}</dl>
    </div>
  </>;
}
