import type { BlocoImagem } from '../../nucleo/tipos';
import { EscolherImagem } from '../blocos/EscolherImagem';
import { Alternador } from '../comum/Alternador';
import { Campo } from '../comum/Campo';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { mudarBloco, mudarEstilo } from './mudar-bloco';

const ENQUADRAR = [{ valor: 'preencher', rotulo: 'Preencher a moldura' }, { valor: 'inteira', rotulo: 'Mostrar inteira' }] as const;
const ALINHAR = [{ valor: 'left', rotulo: 'Esquerda' }, { valor: 'center', rotulo: 'Centro' }, { valor: 'right', rotulo: 'Direita' }] as const;

export function ImagemDoBloco({ bloco: b }: { bloco: BlocoImagem }) {
  const livre = !!b.moldura, largura = b.larguraPorcento ?? 100, cantos = b.cantos ?? (livre ? 14 : 10);
  return <>
    <TituloDeSecao>Imagem</TituloDeSecao>
    {livre && <EscolherImagem id={b.id} tipo="botao" texto={b.arquivo ? 'Trocar imagem' : 'Escolher imagem'} idDoCampo="editar-aqui" />}
    {livre && <Alternador rotulo="Enquadramento" esticado className="rd-painel__alternador" valor={b.enquadramento ?? 'preencher'} opcoes={ENQUADRAR} aoMudar={enquadramento => mudarBloco(b.id, { enquadramento })} />}
    <div className={livre ? 'rd-painel__campos rd-painel__campos--depois' : 'rd-painel__campos'}>
      {!livre && <>
        <label className="rd-painel__largura">
          <span>Largura<span>{largura}%</span></span>
          <input type="range" min={10} max={100} step={5} value={largura} aria-label="Largura" aria-valuetext={`${largura}%`} onChange={e => mudarBloco(b.id, { larguraPorcento: Number(e.target.value) }, 'largura')} />
        </label>
        <Alternador rotulo="Alinhamento" esticado valor={b.estilo?.alinhamento ?? 'left'} opcoes={ALINHAR} aoMudar={alinhamento => mudarEstilo(b.id, { alinhamento })} />
        <Campo nome="Legenda" valor={b.legenda ?? ''} placeholder="Aparece abaixo da imagem" data-desfazer-do-app="" aoMudar={legenda => mudarBloco(b.id, { legenda }, 'legenda')} />
      </>}
      <label className="rd-painel__largura">
        <span>Cantos<span>{cantos} px</span></span>
        <input type="range" min={0} max={60} value={cantos} aria-label="Cantos" aria-valuetext={`${cantos} px`} onChange={e => mudarBloco(b.id, { cantos: Number(e.target.value) }, 'cantos')} />
      </label>
      <Campo nome="Descrição" valor={b.descricao ?? ''} placeholder="Para quem não vê a imagem" data-desfazer-do-app="" aoMudar={descricao => mudarBloco(b.id, { descricao }, 'descricao')} />
    </div>
  </>;
}
