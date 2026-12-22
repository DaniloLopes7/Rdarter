import { classes } from './classes';

interface Props {
  ligada: boolean;
  aoMudar: (ligada: boolean) => void;
  /** Use um dos dois: o texto, ou o id do nome que já está na tela. */
  rotulo?: string;
  rotuladaPor?: string;
  /** 48 px no padrão, 46 na página livre, 40 no seletor de cor. */
  tamanho?: 'media' | 'pequena';
  title?: string;
}

export function Chave({ ligada, aoMudar, rotulo, rotuladaPor, tamanho, title }: Props) {
  return (
    <button type="button" role="switch" className={classes('rd-chave', tamanho && `rd-chave--${tamanho}`)} aria-checked={ligada} aria-label={rotulo} aria-labelledby={rotuladaPor} title={title} onClick={() => aoMudar(!ligada)} />
  );
}
