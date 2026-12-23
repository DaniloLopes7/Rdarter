import { ESTILO_PADRAO } from '../../nucleo/blocos';
import { tamanhoDoItem, variaveisAntesDe } from '../../nucleo/item';
import type { BlocoItem } from '../../nucleo/tipos';
import { AtualizarElemento } from '../blocos/AtualizarElemento';
import { Botao } from '../comum/Botao';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Ferramentas } from '../comum/Ferramentas';
import { Deslizante } from '../comum/Deslizante';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { editarFuncaoDoBloco } from '../estado/acoes';
import { usarDocumento } from '../estado/documento';
import { usarResultados } from '../estado/resultados';
import { usarNota } from '../blocos/usarNota';
import { AjustesDoItem } from './AjustesDoItem';
import { FonteDoBloco } from './FonteDoBloco';
import { mudarBloco, mudarEstilo } from './mudar-bloco';

export function PropriedadesDoItem({ bloco: b }: { bloco: BlocoItem }) {
  const projeto = usarDocumento(s => s.projeto), r = usarResultados(s => s.porBloco[b.id]), nota = usarNota(b, true), e = { ...ESTILO_PADRAO, ...b.estilo };
  if (!projeto) return null;
  const comLetra = r?.partes?.some(p => p.tipo !== 'html'), altura = tamanhoDoItem(b, projeto.pagina).altura;
  return <>
    <TituloDeSecao>Ajustes</TituloDeSecao>
    <AjustesDoItem r={b.r} valores={b.valores} variaveis={variaveisAntesDe(projeto, b.id)} aoMudar={(nome, valor) => mudarBloco(b.id, { valores: { ...b.valores, [nome]: valor } }, `valor:${nome}`)} />
    {!b.moldura && !!r?.graficos.length && <div className="rd-ajuste rd-ajuste--altura"><span>Altura do desenho</span><CampoNumerico letra="mm" nome="Altura do desenho" valor={altura} minimo={5} maximo={400} aoMudar={alturaDoDesenho => mudarBloco(b.id, { alturaDoDesenho }, 'altura')} /></div>}
    <div className="rd-ajustes__acoes">
      {nota && <p className="rd-nota" role="status">{nota}</p>}
      <Botao grande icone="editar" onClick={() => editarFuncaoDoBloco(b)}>Editar função</Botao>
      <AtualizarElemento bloco={b} />
    </div>
    <Separador />
    {comLetra && <>
      <TituloDeSecao>Letra</TituloDeSecao>
      <Ferramentas>
        <FonteDoBloco valor={e.fonte} aoMudar={fonte => mudarEstilo(b.id, { fonte })} />
        <Deslizante nome="Tamanho" icone="tamanho" minimo={11} maximo={96} valor={e.tamanho} esticado style={{ gridColumn: 4, gridRow: '1 / 3' }} aoMudar={tamanho => mudarEstilo(b.id, { tamanho }, 'tamanho')} />
        <Deslizante nome="Entrelinha" icone="entrelinha" minimo={0.8} maximo={2.4} passo={0.05} valor={e.entrelinha} texto={String(Number(e.entrelinha.toFixed(2))).replace('.', ',')} esticado style={{ gridColumn: 5, gridRow: '1 / 3' }} aoMudar={entrelinha => mudarEstilo(b.id, { entrelinha }, 'entrelinha')} />
      </Ferramentas>
      <Separador />
    </>}
  </>;
}
