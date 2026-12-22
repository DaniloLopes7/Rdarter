import type { ControleDaCor } from './usarCor';

interface Props { nome: string; maximo: number; valor: number; fundo: string; cor: ControleDaCor; aoMudar: (n: number) => void }

/** Matiz e opacidade. O controle é o do navegador, e com ele vem o teclado. */
export function FaixaDaCor({ nome, maximo, valor, fundo, cor, aoMudar }: Props) {
  return <div className="rd-cor__faixa" style={{ background: fundo }}><input type="range" aria-label={nome} min={0} max={maximo} value={valor} onPointerDown={e => cor.arrastar(e, { nativo: true })} onChange={e => aoMudar(Number(e.target.value))} /></div>;
}
