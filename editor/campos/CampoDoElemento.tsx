import { rotuloDoCampo } from '../../nucleo/elemento';
import type { TipoDoCampo } from '../../nucleo/dados-do-campo';
import { CampoComFonte } from '../comum/CampoComFonte';
import { CampoDeImagem } from './CampoDeImagem';
import { CampoLongo } from './CampoLongo';
import { GradeDaTabela } from './GradeDaTabela';

interface Props {
  campo: string;
  tipo: TipoDoCampo;
  valor: string;
  aoMudar: (valor: string) => void;
  fonte: string | undefined;
  aoMudarFonte: (fonte: string | null) => void;
  /** Mostra o nome que o campo tem no HTML. */
  comEtiqueta?: boolean;
  id?: string;
}
const AJUDA = { lista: 'Um item por linha. Escreva “destaque | texto” para separar o destaque, e “[x]” no começo para marcar como feito.', barras: 'Uma barra por linha: nome | valor.' };

/** O editor certo para cada tipo de campo. O mesmo em Criar elemento e no painel do documento. */
export function CampoDoElemento({ campo, tipo, valor, aoMudar, fonte, aoMudarFonte, comEtiqueta, id }: Props) {
  const nome = rotuloDoCampo(campo), etiqueta = comEtiqueta ? `{{${campo}}}` : undefined;
  if (tipo === 'tabela') return <div className="rd-campo"><span className="rd-campo__topo">{nome}{etiqueta && <span className="rd-campo__nome">{etiqueta}</span>}</span><GradeDaTabela id={id} nome={nome} valor={valor} aoMudar={aoMudar} /><span className="rd-campo__ajuda">Copie do Excel e cole em uma célula para preencher a tabela.</span></div>;
  if (tipo === 'lista' || tipo === 'barras') return <CampoLongo id={id} nome={nome} etiqueta={etiqueta} valor={valor} ajuda={AJUDA[tipo]} aoMudar={aoMudar} />;
  if (tipo === 'codigo') return <CampoLongo id={id} nome={nome} etiqueta={etiqueta} valor={valor} codigo ajuda="Código de exemplo. No documento, cada uso tem o seu." aoMudar={aoMudar} />;
  if (tipo === 'imagem') return <CampoDeImagem id={id} nome={nome} valor={valor} aoMudar={aoMudar} />;
  return <CampoComFonte longo id={id} nome={nome} etiqueta={etiqueta} valor={valor} aoMudar={aoMudar} fonte={fonte} aoMudarFonte={aoMudarFonte} />;
}
