import { useLayoutEffect } from 'react';
import type { Ambiente } from '../../nucleo/contrato';
import { MODELOS } from '../../nucleo/modelos';
import { Botao } from '../comum/Botao';
import { Detalhes } from '../comum/Detalhes';
import { Etapas, type Etapa } from '../comum/Etapas';
import { Faixa } from '../comum/Faixa';
import { Marca } from '../comum/Marca';
import { escolherR, instalar, pendenciaDe, usarAmbiente, verificarAmbiente, type EstadoDoAmbiente, type Pendencia } from '../estado/ambiente';
import { criarProjeto, irPara } from '../estado/navegacao';
import marcaGrande from '../marca/rdarter-completo-fundo-escuro.svg';
import './primeiro-uso.css';

const PASSOS = ['r', 'pacotes', 'sessao'] as const;
const PACOTES = 'knitr, evaluate, callr e jsonlite';
const juntar = (nomes: string[]) => nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0] ?? '';

/** As três etapas, a partir do que existe no computador. Fechar e abrir de novo retoma do passo que faltava. */
export function etapasDaPreparacao({ ambiente, instalando, falha, verificando }: Pick<EstadoDoAmbiente, 'ambiente' | 'instalando' | 'falha' | 'verificando'>): Etapa[] {
  const falta = pendenciaDe(ambiente), atual = instalando?.passo ?? falta, ordem = atual === null || atual === 'pandoc' ? 3 : PASSOS.indexOf(atual);
  const pacotes = ambiente?.pacotes.filter(p => !p.versao).map(p => p.nome) ?? [];
  const textos = {
    r: ambiente?.r ? 'Instalado' : verificando && !ambiente ? 'Procurando…' : 'Não encontrado neste computador',
    pacotes: ordem > 1 ? 'Instalados' : ambiente?.r && pacotes.length ? juntar(pacotes) : PACOTES,
    sessao: ordem > 2 ? 'O R respondeu' : 'Confere se o R responde',
  };
  return PASSOS.map((passo, i) => {
    const nome = { r: 'R', pacotes: 'Pacotes', sessao: 'Teste da sessão' }[passo];
    if (instalando?.passo === passo) return { nome, situacao: 'agora', detalhe: instalando.texto };
    if (falha?.passo === passo && !instalando && ordem <= i) return { nome, situacao: 'falhou', detalhe: falha.mensagem };
    // Tudo instalado e ainda assim sem resposta: o teste já aconteceu e não passou.
    if (falta === 'sessao' && passo === 'sessao' && !verificando && !instalando) return { nome, situacao: 'falhou', detalhe: 'O R não respondeu' };
    return { nome, situacao: i < ordem ? 'feita' : i === ordem ? 'agora' : 'esperando', detalhe: textos[passo] };
  });
}

interface Acoes { principal: string; aoClicar: () => void; outra: string; aoClicarNaOutra: () => void }
function acoesDe(falta: Pendencia, ambiente: Ambiente | null, falhou: boolean): Acoes {
  const sair = () => irPara('projetos');
  if (falta === null) return { principal: 'Criar o primeiro documento', aoClicar: () => void criarProjeto(MODELOS[0]!.criar()), outra: 'Ver projetos', aoClicarNaOutra: sair };
  if (falta === 'r') return { principal: falhou ? 'Tentar de novo' : 'Instalar o R', aoClicar: () => void (ambiente ? instalar('r') : verificarAmbiente()), outra: 'Já tenho o R', aoClicarNaOutra: () => void escolherR() };
  if (falta === 'pacotes') return { principal: falhou ? 'Tentar de novo' : 'Instalar os pacotes', aoClicar: () => void instalar('pacotes'), outra: 'Agora não', aoClicarNaOutra: sair };
  return { principal: 'Tentar de novo', aoClicar: () => void verificarAmbiente(), outra: 'Agora não', aoClicarNaOutra: sair };
}

export default function PrimeiroUso() {
  const estado = usarAmbiente(), { ambiente, instalando, falha, verificando } = estado, falta = pendenciaDe(ambiente), pronto = falta === null && !instalando && !verificando;
  // Quem chega aqui com tudo certo na última verificação pode ter perdido o R depois dela. Antes do primeiro desenho, para não dizer “Tudo pronto” à toa.
  useLayoutEffect(() => { const a = usarAmbiente.getState().ambiente; if (!a || pendenciaDe(a) === null) void verificarAmbiente(); }, []);
  const ocupado = !!instalando || verificando, acoes = acoesDe(instalando && instalando.passo !== 'sessao' ? instalando.passo : falta, ambiente, !!falha);
  return (
    <main className="rd-tela-inteira rd-inicio">
      <div className="rd-inicio__texto">
        <div className="rd-inicio__marca"><Marca tamanho={38} />RDarter</div>
        <div className="rd-inicio__miolo">
          <h1 className="titulo-inicio">{pronto ? 'Tudo pronto' : 'Vamos preparar o R'}</h1>
          <p>{pronto ? 'O R e os pacotes estão instalados. Você já pode montar o primeiro documento.' : 'O RDarter usa o R do seu computador para rodar os códigos e gerar o PDF. É preciso fazer isto só uma vez.'}</p>
          {instalando && (
            <div className="rd-progresso" role="progressbar" aria-label={instalando.texto} aria-valuenow={instalando.fracao === null ? undefined : Math.round(instalando.fracao * 100)}>
              <div className={instalando.fracao === null ? 'rd-progresso__sem-medida' : undefined} style={instalando.fracao === null ? undefined : { width: `${instalando.fracao * 100}%` }} />
            </div>
          )}
          <Etapas grande etapas={etapasDaPreparacao(estado)} />
          {falha && !instalando && <Detalhes partes={[falha.comando, falha.detalhes]} />}
          {falta === 'pandoc' && !instalando && <Faixa tom="aviso">Falta o Pandoc, que monta o PDF e vem com o RDarter. Instale o app de novo para recuperá-lo.</Faixa>}
          <div className="rd-inicio__acoes">
            <Botao variante="principal" indisponivel={ocupado} onClick={acoes.aoClicar}>{instalando ? 'Instalando…' : verificando ? 'Verificando…' : acoes.principal}</Botao>
            <Botao variante="texto" onClick={acoes.aoClicarNaOutra}>{acoes.outra}</Botao>
            {falta === 'r' && <Botao variante="texto" title="Você monta e salva documentos. Testar e gerar o PDF ficam para quando o R estiver instalado." onClick={() => irPara('projetos')}>Continuar sem o R</Botao>}
          </div>
        </div>
        <p className="rd-inicio__pe">Para Linux e Windows</p>
      </div>
      <div className="rd-inicio__arte" aria-hidden="true"><img src={marcaGrande} alt="" draggable={false} /></div>
    </main>
  );
}
