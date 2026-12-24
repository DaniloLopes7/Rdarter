import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// O documento é gravado sozinho e a janela gera cinco tipos de arquivo: "Gerar PDF" e "Salvar" diriam outra coisa.
it('o botão, o aviso e a janela dizem Exportar', () => {
  const ler = (a: string) => readFileSync(a, 'utf8');
  expect(ler('editor/cabecalhos/CabecalhoDoPainel.tsx')).toMatch(/>Exportar<\/Botao>/);
  expect(ler('editor/estado/navegacao.ts')).toContain("'Todos os blocos rodaram sem erro', 'Exportar'");
  const janela = ler('editor/janelas/EscolhaDoArquivo.tsx');
  expect(janela).toContain('>Exportar documento</h2>');
  expect(janela).toContain("{existe ? 'Substituir' : 'Exportar'}");
  for (const a of ['editor/cabecalhos/CabecalhoDoPainel.tsx', 'editor/estado/navegacao.ts', 'editor/janelas/EscolhaDoArquivo.tsx']) expect(ler(a)).not.toMatch(/'Gerar PDF'|>Gerar PDF</);
});
