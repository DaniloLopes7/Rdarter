import { Icone } from '../comum/Icone';
import { classes } from '../comum/classes';
import { trocarImagem } from './imagem';

/** O campo cobre a peça inteira: recebe clique, teclado e o arquivo solto do sistema. */
export function EscolherImagem({ id, texto, tipo, idDoCampo }: { id: string; texto: string; /** `area` grande, `faixa` abaixo da imagem ou `botao` do painel. */ tipo: 'area' | 'faixa' | 'botao'; idDoCampo?: string }) {
  return (
    <label className={classes(tipo === 'botao' ? 'rd-botao rd-escolher rd-escolher--botao' : 'rd-escolher', tipo === 'area' && 'rd-escolher--area')} data-so-no-editor="">
      <Icone nome="imagem" tamanho={tipo === 'botao' ? 18 : 19} />{texto}
      <input id={idDoCampo} type="file" accept="image/*" aria-label={texto} title="" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void trocarImagem(id, f); }} />
    </label>
  );
}
