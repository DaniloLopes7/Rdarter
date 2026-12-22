import type { NomeDeIcone } from '../comum/Icone';
import { inserirDaPaleta, quebrar, secaoAlvo, type ItemDaPaleta } from '../estado/acoes';
import { usarDocumento } from '../estado/documento';
import { usarInterface } from '../estado/interface';
import { BlocoDaPaleta } from './BlocoDaPaleta';

const ITENS: [ItemDaPaleta, string, NomeDeIcone][] = [['titulo', 'Título', 'titulo'], ['texto', 'Texto', 'texto'], ['codigo', 'Código R', 'codigo'], ['tabela', 'Tabela', 'tabela'], ['imagem', 'Imagem', 'imagem']];

export function Paleta() {
  const selecao = usarInterface(s => s.selecao), secaoEmUso = usarInterface(s => s.secaoEmUso);
  const livre = usarDocumento(s => !!s.projeto && secaoAlvo(s.projeto, { selecao, secaoEmUso }).modo === 'livre');
  const ultimos = livre ? ([['forma', 'Forma', 'forma'], ['folhas', 'Folhas', 'folhas']] as const) : ([['quebra', 'Quebra', 'quebra']] as const);
  return (
    <div className="rd-paleta">
      {[...ITENS, ...ultimos].map(([tipo, nome, icone]) => (
        <BlocoDaPaleta key={tipo} nome={nome} icone={icone} arraste={{ tipo: 'novo', nome, icone, soltar: tipo === 'quebra' ? quebrar : destino => inserirDaPaleta(tipo, destino) }} aoClicar={() => inserirDaPaleta(tipo)} />
      ))}
    </div>
  );
}
