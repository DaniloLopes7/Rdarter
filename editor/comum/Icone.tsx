import tracos from '../icones.json';

export type NomeDeIcone = keyof typeof tracos;

/** O nome da ação fica no botão em volta: o desenho é sempre invisível para o leitor de tela. */
export function Icone({ nome, tamanho = 18, espessura }: { nome: NomeDeIcone; tamanho?: number; espessura?: number }) {
  return (
    <svg className="rd-icone" aria-hidden="true" width={tamanho} height={tamanho} viewBox="0 0 24 24" style={espessura ? { strokeWidth: espessura } : undefined}>
      <path d={tracos[nome]} />
    </svg>
  );
}
