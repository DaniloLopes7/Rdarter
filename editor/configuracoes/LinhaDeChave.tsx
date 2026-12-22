import { useId } from 'react';
import { Chave } from '../comum/Chave';

export function LinhaDeChave({ nome, texto, ligada, aoMudar }: { nome: string; texto: string; ligada: boolean; aoMudar: (ligada: boolean) => void }) {
  const id = useId();
  return <div className="rd-ajustes__chave"><div><strong id={id}>{nome}</strong><small>{texto}</small></div><Chave ligada={ligada} aoMudar={aoMudar} rotuladaPor={id} /></div>;
}
