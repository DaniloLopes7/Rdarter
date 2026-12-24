import type { FormEvent } from 'react';
import type { TipoDeArquivo } from '../../nucleo/contrato';
import { Botao } from '../comum/Botao';
import { Icone } from '../comum/Icone';
import type { JanelaDoPdf } from '../estado/interface';
import { gerarArquivo } from '../estado/navegacao';
import { escolherPastaDoArquivo, fecharPdf, mudarDestino } from '../estado/pdf';

export const TIPOS: Record<TipoDeArquivo, { nome: string; texto: string }> = {
  pdf: { nome: 'PDF', texto: 'Para imprimir ou entregar. Fica igual à Prévia.' },
  docx: { nome: 'Word (.docx)', texto: 'Para editar o texto. Páginas livres e elementos viram imagem.' },
  html: { nome: 'Página da web (.html)', texto: 'Um arquivo só, que abre em qualquer navegador.' },
  png: { nome: 'Imagens (.png)', texto: 'Uma imagem por página.' },
  qmd: { nome: 'Quarto (.qmd)', texto: 'Para continuar no RStudio. Vai com imagens, fontes e estilo.' },
};

/** Primeira parte da janela: nome, tipo e pasta. */
export function EscolhaDoArquivo({ pdf: { destino, existe } }: { pdf: JanelaDoPdf }) {
  const enviar = (e: FormEvent) => { e.preventDefault(); if (destino?.nome.trim()) gerarArquivo(); };
  return (
    <form className="rd-gerar__texto rd-salvar" onSubmit={enviar}>
      <h2 id="gerar-pdf-titulo" className="titulo-resultado">Exportar documento</h2>
      <label className="rd-campo"><span className="rd-salvar__nome">Nome</span>
        <span className="rd-salvar__entrada"><input className="rd-entrada" data-foco="" value={destino?.nome ?? ''} maxLength={120} spellCheck={false} readOnly={!destino} onChange={e => mudarDestino({ nome: e.target.value })} /><span aria-hidden="true">.{destino?.tipo ?? 'pdf'}</span></span>
      </label>
      <fieldset className="rd-salvar__tipos"><legend className="rd-salvar__nome">Tipo de arquivo</legend>
        {(Object.keys(TIPOS) as TipoDeArquivo[]).map(t => (
          <label key={t}><input type="radio" name="tipo" checked={(destino?.tipo ?? 'pdf') === t} disabled={!destino} onChange={() => mudarDestino({ tipo: t })} /><span><strong>{TIPOS[t].nome}</strong>{TIPOS[t].texto}</span></label>
        ))}
      </fieldset>
      <div className="rd-salvar__pasta">
        <Icone nome="projetos" tamanho={18} /><span><span className="rd-salvar__nome">Pasta</span><span title={destino?.pasta}>{destino?.pastaCurta ?? '…'}</span></span>
        <Botao type="button" onClick={() => void escolherPastaDoArquivo()}>Escolher pasta…</Botao>
      </div>
      {existe && <p role="alert" className="rd-salvar__existe"><Icone nome="aviso" />{existe} Clique em “Substituir” para trocar, ou mude o nome.</p>}
      <div className="rd-gerar__acoes">
        <Botao type="button" className="rd-gerar__outra" onClick={fecharPdf}>Cancelar</Botao>
        <Botao type="submit" variante={existe ? 'apaga' : 'principal'} indisponivel={!destino?.nome.trim()}>{existe ? 'Substituir' : 'Exportar'}</Botao>
      </div>
    </form>
  );
}
