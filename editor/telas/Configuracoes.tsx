import { useEffect } from 'react';
import type { Configuracoes as Dados } from '../../nucleo/tipos';
import { BarraDoApp } from '../barra/BarraDoApp';
import { CabecalhoLargo } from '../cabecalhos/CabecalhoLargo';
import { Botao } from '../comum/Botao';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { LIMITES } from '../blocos/mensagens-do-r';
import { AgentesDeIA } from '../configuracoes/AgentesDeIA';
import { AmbienteR } from '../configuracoes/AmbienteR';
import { caminhoCurto } from '../configuracoes/caminho-curto';
import { EscolhaDoTema } from '../configuracoes/EscolhaDoTema';
import { LinhaDeChave } from '../configuracoes/LinhaDeChave';
import { LinhaDeEscolha } from '../configuracoes/LinhaDeEscolha';
import { Secao } from '../configuracoes/Secao';
import { usarAmbiente, verificarAmbiente } from '../estado/ambiente';
import { carregarBiblioteca, importarElementos, usarBiblioteca } from '../estado/biblioteca';
import { mudarConfiguracoes, usarConfiguracoes } from '../estado/configuracoes';
import { avisar } from '../estado/interface';
import { irPara } from '../estado/navegacao';
import { pedir, ponte } from '../ponte';
import './configuracoes.css';

const ESPERAS = [{ valor: 1.5, rotulo: '1,5 segundo' }, { valor: 3, rotulo: '3 segundos' }, { valor: 5, rotulo: '5 segundos' }];

const execucao = (m: Partial<Dados['execucao']>) => void mudarConfiguracoes(c => ({ ...c, execucao: { ...c.execucao, ...m } }));

async function escolherPasta(qual: 'projetos' | 'elementos') {
  const r = await pedir(ponte().configuracoes.escolherPasta(qual));
  if (!r.ok) { if (r.codigo !== 'cancelado') avisar(r.mensagem, 'Fechar'); return; }
  if (!r.valor) return;
  usarConfiguracoes.setState(r.valor, true);
  if (qual === 'elementos') await carregarBiblioteca();
}
async function abrirPasta() {
  const r = await pedir(ponte().elemento.abrirPasta());
  if (!r.ok) avisar(r.mensagem, 'Fechar');
}

export default function Configuracoes() {
  const c = usarConfiguracoes(), quantos = usarBiblioteca(s => s.elementos.length), ambiente = usarAmbiente(s => s.ambiente);
  useEffect(() => { if (!usarAmbiente.getState().ambiente) void verificarAmbiente(); }, []);
  return <>
    <BarraDoApp />
    <Coluna larga aria-label="Configurações">
      <CabecalhoLargo titulo="Configurações" />
      <Corpo tipo="largo">
        <div><div className="rd-tela-de-ajustes">
          <AmbienteR />
          <Secao titulo="Aparência" texto="Muda só a interface. O papel e o PDF ficam como estão."><EscolhaDoTema /></Secao>
          <Secao titulo="Execução" texto="Quando o código roda e o que pede a sua confirmação.">
            <LinhaDeChave nome="Testar enquanto escrevo" texto="Roda o bloco quando você para de digitar." ligada={c.execucao.testarEnquantoEscrevo} aoMudar={testarEnquantoEscrevo => execucao({ testarEnquantoEscrevo })} />
            <LinhaDeChave nome="Avisar sobre projetos desconhecidos" texto="Pede confirmação antes de rodar o R de um arquivo aberto." ligada={c.seguranca.avisarProjetoDesconhecido}
              aoMudar={avisarProjetoDesconhecido => void mudarConfiguracoes(a => ({ ...a, seguranca: { ...a.seguranca, avisarProjetoDesconhecido } }))} />
            <LinhaDeEscolha nome="Espera depois de digitar" valor={c.execucao.esperaSegundos} opcoes={ESPERAS} aoMudar={esperaSegundos => execucao({ esperaSegundos })} />
          </Secao>
          <Secao titulo="Elementos" texto={`${quantos} ${quantos === 1 ? 'elemento' : 'elementos'} na barra lateral do editor.`} className="rd-ajustes__pasta">
            <div><strong>Pasta dos elementos</strong><code title={c.pastas.elementos}>{caminhoCurto(c.pastas.elementos)}</code></div>
            <Botao onClick={() => void abrirPasta()}>Abrir</Botao>
            <Botao icone="importar" onClick={() => void importarElementos(() => irPara('elementos'))}>Importar assets</Botao>
          </Secao>
          <Secao titulo="Pastas" texto="Onde ficam os projetos e os elementos. O que já existe continua na pasta antiga.">
            {(['projetos', 'elementos'] as const).map(qual => (
              <div key={qual} className="rd-ajustes__pasta">
                <div><strong>{qual === 'projetos' ? 'Projetos' : 'Elementos'}</strong><code title={c.pastas[qual]}>{caminhoCurto(c.pastas[qual])}</code></div>
                <Botao aria-label={`Escolher a pasta dos ${qual}`} onClick={() => void escolherPasta(qual)}>Escolher</Botao>
              </div>
            ))}
          </Secao>
          <AgentesDeIA />
          <Secao titulo="Limites" texto="Quanto um bloco novo pode demorar.">
            <LinhaDeEscolha nome="Tempo limite de cada bloco" valor={c.execucao.tempoLimitePadrao} opcoes={LIMITES} aoMudar={tempoLimitePadrao => execucao({ tempoLimitePadrao })} />
          </Secao>
          <Secao titulo="Sobre o app" texto="As versões, para quando você precisar pedir ajuda.">
            <dl className="rd-ajustes__versoes">
              <div><dt>Versão do app</dt><dd>{ambiente?.versaoDoApp ?? '…'}</dd></div>
              <div><dt>Pandoc</dt><dd>{ambiente ? ambiente.pandoc?.versao ?? 'Não encontrado' : '…'}</dd></div>
            </dl>
          </Secao>
        </div></div>
      </Corpo>
    </Coluna>
  </>;
}
