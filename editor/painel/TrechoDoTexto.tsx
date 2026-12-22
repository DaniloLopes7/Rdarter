import { useState } from 'react';
import { formatarTrecho, porLink, usarEdicaoDeTexto } from '../blocos/editor-de-texto';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { EnderecoDoLink } from './EnderecoDoLink';
import { manterFoco } from './mudar-bloco';

const ITENS = [['lista', 'Lista', 'Lista com marcadores'], ['numerada', 'Numerada', 'Lista numerada'], ['subscrito', 'Índice', 'Índice (subscrito)'], ['sobrescrito', 'Expoente', 'Expoente (sobrescrito)'], ['codigo', 'Código', 'Código no meio do texto']] as const;

/** Formatos que só existem dentro do texto. Sem trecho marcado, valem para o texto todo. */
export function TrechoDoTexto({ id }: { id: string }) {
  const ligados = usarEdicaoDeTexto(s => s.id === id ? s.ligados : '').split(' '), endereco = usarEdicaoDeTexto(s => s.id === id ? s.endereco : ''), [comLink, setComLink] = useState(false);
  const itens = ITENS.map(([f, nome, rotulo]) => <Ferramenta key={f} nome={nome} rotulo={rotulo} title={rotulo} icone={f} ligada={ligados.includes(f)} aoClicar={() => void formatarTrecho(id, f)} />);
  return <>
    <Separador />
    <TituloDeSecao>Listas e link</TituloDeSecao>
    <div onMouseDown={manterFoco}>
      <Ferramentas>
        {itens.slice(0, 2)}
        <Ferramenta nome="Link" icone="link" ligada={ligados.includes('link') || comLink} aoClicar={() => setComLink(!comLink)} />
        {itens.slice(2)}
      </Ferramentas>
    </div>
    {comLink && <EnderecoDoLink key={endereco} atual={endereco} aoFechar={() => setComLink(false)} aoEscolher={e => { setComLink(false); void porLink(id, e); }} />}
  </>;
}
