import { soLivre } from '../../nucleo/blocos';
import { temRodape } from '../../nucleo/geometria';
import { alinhar, arredondar, distribuir } from '../../nucleo/livre';
import type { Bloco } from '../../nucleo/tipos';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Cartao } from '../comum/Cartao';
import { Chave } from '../comum/Chave';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { Icone, type NomeDeIcone } from '../comum/Icone';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { duplicarBlocos } from '../estado/acoes';
import { mudarDocumento, usarDocumento } from '../estado/documento';
import { medidasDosLivres, usarMedidas } from '../estado/medidas';
import { usarCortes } from '../estado/problemas';
import { agruparBlocos, deslocar, desagruparBlocos, estaoAgrupados, excluir, mudarMoldura, paraCamada, travar, uniao, voltarA100 } from '../livre/acoes';
import { caixaDe } from '../livre/caixa';
import '../livre/livre.css';
import { ConsertoDeCorte } from './ConsertoDeCorte';

const ALINHAR = [['esquerda', 'Alinhar à esquerda'], ['centro', 'Centralizar na horizontal'], ['direita', 'Alinhar à direita'], ['topo', 'Alinhar ao topo'], ['meio', 'Centralizar na vertical'], ['base', 'Alinhar à base']] as const;
const DISTRIBUIR = [['x', 'Distribuir na horizontal', 'distribuir-horizontal'], ['y', 'Distribuir na vertical', 'distribuir-vertical']] as const;

/** Lugar exato, alinhamento, altura e camada dos blocos selecionados, todos da mesma página livre. */
export function PosicaoETamanho({ secao, blocos }: { secao: string; blocos: readonly Bloco[] }) {
  const alturas = usarMedidas(s => s.alturas), cortes = usarCortes(), comRodape = usarDocumento(s => !!s.projeto && temRodape(s.projeto.pagina, s.projeto.secoes.find(q => q.id === secao) ?? {}));
  const livres = blocos.filter(b => b.moldura);
  if (!livres.length) return null;
  const ids = livres.map(b => b.id), um = livres.length === 1 ? livres[0]! : null, U = uniao(livres.map(b => caixaDe(b, alturas)));
  const travado = livres.every(b => b.travado), agrupados = estaoAgrupados(livres), partes = new Set(livres.filter(b => !b.travado).map(b => b.grupo ?? b.id)).size;
  const minimo = um?.tipo === 'forma' ? 0.3 : 5, corte = um && cortes.find(c => c.bloco === um.id), etiqueta = (campo: string) => `${ids.join()}:${campo}`;
  const botao = (nome: string, icone: NomeDeIcone, desligado: boolean, aoClicar: () => void) => (
    <button key={icone} type="button" aria-label={nome} title={nome} aria-disabled={desligado || undefined} onClick={desligado ? undefined : aoClicar}><Icone nome={icone} tamanho={18} /></button>
  );
  return (
    <>
      {um && corte && <ConsertoDeCorte bloco={um} tipo={corte.tipo} comRodape={comRodape} />}
      <TituloDeSecao>Posição e tamanho</TituloDeSecao>
      <Cartao className="rd-posicao">
        <div className="rd-numeros">
          <CampoNumerico letra="X" nome="Distância da esquerda" valor={U.x} soLeitura={travado} aoMudar={v => mudarDocumento(p => deslocar(p, ids, v - U.x, 0), etiqueta('x'))} />
          <CampoNumerico letra="Y" nome="Distância do topo" valor={U.y} soLeitura={travado} aoMudar={v => mudarDocumento(p => deslocar(p, ids, 0, v - U.y), etiqueta('y'))} />
          <CampoNumerico letra="L" nome="Largura" valor={U.largura} minimo={minimo} soLeitura={!um || travado} aoMudar={v => mudarDocumento(p => mudarMoldura(p, ids[0]!, { largura: v }), etiqueta('largura'))} />
          <CampoNumerico letra="A" nome="Altura" valor={U.altura} minimo={minimo} soLeitura={!um || travado} aoMudar={v => mudarDocumento(p => mudarMoldura(p, ids[0]!, { altura: v, alturaAutomatica: false }), etiqueta('altura'))} />
        </div>
        <div className="rd-posicao__alinhar" role="group" aria-label="Alinhar e distribuir">
          {ALINHAR.map(([como, nome]) => botao(partes > 1 ? nome : `${nome} na página`, `bloco-${como}`, travado, () => mudarDocumento(p => alinhar(p, secao, ids, como, medidasDosLivres(p)))))}
          {DISTRIBUIR.map(([eixo, nome, icone]) => botao(nome, icone, partes < 3, () => mudarDocumento(p => distribuir(p, secao, ids, eixo, medidasDosLivres(p)))))}
        </div>
        {um && !soLivre(um.tipo) && um.tipo !== 'imagem' && (
          <div className="rd-posicao__linha">
            <span id="altura-automatica">Altura automática</span>
            <Chave tamanho="media" rotuladaPor="altura-automatica" ligada={um.moldura!.alturaAutomatica} aoMudar={sim => { if (!travado) mudarDocumento(p => mudarMoldura(p, um.id, sim ? { alturaAutomatica: true } : { alturaAutomatica: false, altura: arredondar(U.altura) })); }} />
          </div>
        )}
        {um?.escala !== undefined && um.escala < 1 && (
          <div className="rd-posicao__linha rd-posicao__linha--escala">
            <span>Conteúdo reduzido a {Math.round(um.escala * 100)}%</span>
            <button type="button" className="rd-ligacao" onClick={() => voltarA100(um.id)}>Voltar a 100%</button>
          </div>
        )}
      </Cartao>
      <Ferramentas className="rd-posicao__acoes">
        <Ferramenta nome="Frente" icone="frente" aoClicar={() => paraCamada(ids, 'frente')} />
        <Ferramenta nome="Trás" icone="tras" aoClicar={() => paraCamada(ids, 'tras')} />
        {um ? <Ferramenta nome="Duplicar" icone="duplicar" aoClicar={() => duplicarBlocos(ids)} />
          : <Ferramenta nome={agrupados ? 'Desagrupar' : 'Agrupar'} icone="agrupar" ligada={agrupados} aoClicar={() => (agrupados ? desagruparBlocos : agruparBlocos)(ids)} />}
        <Ferramenta nome="Travar" icone="travar" ligada={travado} aoClicar={() => travar(ids, !travado)} />
        <Ferramenta nome="Excluir" icone="excluir" aoClicar={() => excluir(ids)} />
      </Ferramentas>
      <Separador />
    </>
  );
}
