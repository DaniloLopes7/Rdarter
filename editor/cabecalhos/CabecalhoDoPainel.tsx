import { Botao } from '../comum/Botao';
import { Etiqueta } from '../comum/Etiqueta';
import { Icone } from '../comum/Icone';
import { usarInterface } from '../estado/interface';
import { gerarPdf, mostrarBloco, testarTudo } from '../estado/navegacao';
import { usarCortes, usarErros, usarSemTeste } from '../estado/problemas';
import { usarResultados } from '../estado/resultados';

/** Terceira coluna de Montar e Prévia: problemas à esquerda, ações à direita. */
export function CabecalhoDoPainel() {
  const erros = usarErros(), cortes = usarCortes(), semTeste = usarSemTeste(), testando = usarResultados(s => s.testando), montar = usarInterface(s => s.tela === 'montar');
  return (
    <div className="rd-cabecalho rd-cabecalho--painel">
      {erros.length > 0
        ? <Etiqueta tom="erro" icone="erro" title="Ir para o erro" aoClicar={() => mostrarBloco(erros[0]!)}>{erros.length} {erros.length === 1 ? 'erro' : 'erros'}</Etiqueta>
        : cortes.length > 0
          ? <Etiqueta tom="aviso" icone="aviso" title="Ir para o aviso" aoClicar={() => mostrarBloco(cortes[0]!.bloco)}>{cortes.length} {cortes.length === 1 ? 'aviso' : 'avisos'}</Etiqueta>
          // Sem um teste do código atual, não dá para afirmar que não há erros.
          : <span className="rd-sem-erros rd-so-larga">{!semTeste.length && <><Icone nome="certo" tamanho={16} />Sem erros</>}</span>}
      {montar && <Botao onClick={testarTudo}>{testando ? 'Testando…' : 'Testar'}</Botao>}
      <Botao variante="principal" onClick={gerarPdf}>Gerar PDF</Botao>
    </div>
  );
}
