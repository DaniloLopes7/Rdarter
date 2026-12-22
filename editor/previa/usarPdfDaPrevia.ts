import { useEffect, useRef, useState } from 'react';
import type { Projeto, ResultadoDeBloco } from '../../nucleo/tipos';
import { usarBiblioteca } from '../estado/biblioteca';
import { usarDocumento } from '../estado/documento';
import { registrarAlturas } from '../estado/medidas';
import { usarResultados } from '../estado/resultados';
import { medirNoPapel } from '../folhas/medir-no-papel';
import { pedir, ponte } from '../ponte';
import type { LeitorDePdf, PdfAberto } from './leitor-de-pdf';

export interface EstadoDaPrevia {
  /** O último PDF pronto. Continua aqui enquanto o próximo não chega. */
  pdf: PdfAberto | null;
  resultadosDoPdf: object | null;
  atualizando: boolean;
  falha: { mensagem: string; detalhes?: string } | null;
  /** Blocos em fluxo mais altos que a página. */
  altos: readonly string[];
}

/** Tempo sem mudanças antes de pedir outro PDF. */
export const ESPERA_DA_PREVIA = 700;

type Foto = { projeto: Projeto; porBloco: object; alterados: object };
/** O último PDF, para voltar de Montar sem gerar de novo quando nada mudou. */
let guardado: { foto: Foto; dados: Uint8Array; altos: readonly string[] } | null = null;
const mesma = (a: Foto, b: Foto) => a.projeto === b.projeto && a.porBloco === b.porBloco && a.alterados === b.alterados;
let numero = 0;

/** Resultado de um código que já mudou não vai para a Prévia. */
export const semAlterados = (porBloco: Readonly<Record<string, ResultadoDeBloco>>, alterados: Readonly<Record<string, true>>) =>
  Object.fromEntries(Object.entries(porBloco).filter(([id]) => !alterados[id]));

export function usarPdfDaPrevia(): EstadoDaPrevia & { resultadosAntigos: boolean; tentarDeNovo: () => void } {
  const [estado, setEstado] = useState<EstadoDaPrevia>({ pdf: null, resultadosDoPdf: null, atualizando: true, falha: null, altos: [] }), tentar = useRef(() => {});
  const { pdf, resultadosDoPdf } = estado;
  const resultadosAntigos = usarResultados(s => !!pdf && resultadosDoPdf !== s.porBloco);
  // Roda depois que as folhas cancelaram os desenhos do PDF anterior.
  useEffect(() => () => pdf?.fechar(), [pdf]);

  useEffect(() => {
    let vivo = true, ocupado = false, denovo = false, temPdf = false, mostrada: Foto | null = null, emCurso: Foto | null = null, leitor: LeitorDePdf | null = null, relogio: ReturnType<typeof setTimeout> | undefined;
    const carregando = import('./leitor-de-pdf').then(m => { if (vivo) leitor = m.criarLeitor(); });

    async function gerar(): Promise<void> {
      const { projeto, pasta } = usarDocumento.getState(), { porBloco, alterados } = usarResultados.getState();
      if (!projeto || !pasta) return;
      const foto: Foto = { projeto, porBloco, alterados };
      emCurso = foto;
      if (!guardado || !mesma(guardado.foto, foto)) {
        const resultados = semAlterados(porBloco, alterados);
        const { alturas, altos } = await medirNoPapel({ projeto, resultados, pasta, elementos: usarBiblioteca.getState().elementos });
        if (!vivo) return;
        registrarAlturas(alturas);
        const r = await pedir(ponte().pdf.previa(++numero, pasta, projeto, resultados));
        if (!r.ok) { if (vivo && r.codigo !== 'cancelado') setEstado(s => ({ ...s, falha: r })); return; }
        guardado = { foto, dados: r.valor, altos };
      }
      const { dados, altos } = guardado;
      await carregando;
      if (!vivo || !leitor) return;
      // O leitor transfere os bytes para o processo auxiliar: vai uma cópia.
      const novo = await leitor.abrir(dados.slice());
      if (!vivo) return novo.fechar();
      temPdf = true; mostrada = foto;
      setEstado(s => ({ ...s, pdf: novo, resultadosDoPdf: foto.porBloco, falha: null, altos }));
    }
    async function atualizar() {
      clearTimeout(relogio);
      if (ocupado) { denovo = true; return; }
      ocupado = true;
      setEstado(s => s.atualizando ? s : { ...s, atualizando: true });
      try { await gerar(); } catch (e) {
        if (vivo) setEstado(s => ({ ...s, falha: { mensagem: 'Não foi possível mostrar a prévia.', detalhes: e instanceof Error ? e.message : String(e) } }));
      }
      ocupado = false; emCurso = null;
      if (!vivo) return;
      if (denovo) { denovo = false; return void atualizar(); }
      setEstado(s => ({ ...s, atualizando: false }));
    }
    const aoMudar = () => {
      const { projeto } = usarDocumento.getState(), { porBloco, alterados, testando } = usarResultados.getState();
      clearTimeout(relogio);
      // Durante a montagem, vale o PDF que está chegando, e não o que ainda está na tela.
      const ultima = emCurso ?? mostrada;
      // No meio de um teste cada bloco muda os resultados: espera o fim, que também passa por aqui.
      if (!projeto || (testando && temPdf) || (ultima && mesma(ultima, { projeto, porBloco, alterados }))) return;
      relogio = setTimeout(() => void atualizar(), ESPERA_DA_PREVIA);
    };
    const parar = [
      usarDocumento.subscribe((s, a) => { if (s.projeto !== a.projeto) aoMudar(); }),
      usarResultados.subscribe((s, a) => { if (s.porBloco !== a.porBloco || s.alterados !== a.alterados || s.testando !== a.testando) aoMudar(); }),
    ];
    tentar.current = () => { setEstado(s => ({ ...s, falha: null })); void atualizar(); };
    void atualizar();
    return () => {
      vivo = false;
      clearTimeout(relogio);
      for (const f of parar) f();
      // Depois da limpeza das folhas e do PDF, que ainda falam com o processo auxiliar.
      setTimeout(() => leitor?.fechar());
    };
  }, []);
  return { ...estado, resultadosAntigos, tentarDeNovo: () => tentar.current() };
}
