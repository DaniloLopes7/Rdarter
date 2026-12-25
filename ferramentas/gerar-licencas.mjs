// Junta as licenças do que vai dentro do instalador. A MIT e as outras exigem que o aviso acompanhe o app.
// Sozinho, escreve o texto na saída: node ferramentas/gerar-licencas.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const PANDOC = '3.7.0.2';

export function textoDasLicencas() {
  const pacotes = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages;
  const partes = [
    'LICENÇAS DOS PROGRAMAS QUE ACOMPANHAM O RDARTER',
    'RDarter\n\n' + readFileSync('LICENSE', 'utf8').trim(),
    `Pandoc ${PANDOC} (GPL, versão 2 ou posterior)\n\nO RDarter usa o Pandoc como programa separado, sem alterações. A licença está em pandoc/COPYING.rtf e os avisos em pandoc/COPYRIGHT.\nCódigo-fonte desta versão: https://github.com/jgm/pandoc/archive/refs/tags/${PANDOC}.tar.gz`,
    'Electron e Chromium\n\nAs licenças estão em LICENSE.electron.txt e LICENSES.chromium.html, na pasta do programa.',
    'Newsreader (SIL Open Font License 1.1)\n\n' + readFileSync('estilos/fontes/OFL-Newsreader.txt', 'utf8').trim(),
    readFileSync('recursos/modelos/ORIGEM.md', 'utf8').replace(/^# /, '').trim(),
    'Logotipo do R\n\n(c) The R Foundation, licença Creative Commons Atribuição-CompartilhaIgual 4.0 (CC BY-SA 4.0).\nOrigem: https://www.r-project.org/logo/\nTexto da licença: https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br\nO RDarter mostra o logotipo sem alterações, na barra do cartão de código.',
  ];
  for (const [pasta, pacote] of Object.entries(pacotes)) {
    // Os opcionais são programas de cada sistema, que não entram no instalador.
    if (!pasta || pacote.dev || pacote.optional || !existsSync(pasta)) continue;
    const nome = pasta.split('node_modules/').at(-1);
    const avisos = readdirSync(pasta).filter(a => /^(licen[cs]e|copying|notice)/i.test(a)).sort();
    if (!avisos.length) throw new Error(`Falta o texto da licença de ${nome}.`);
    partes.push(`${nome} ${pacote.version} (${pacote.license})\n\n` + avisos.map(a => readFileSync(`${pasta}/${a}`, 'utf8').trim()).join('\n\n'));
  }
  return partes.join(`\n\n${'='.repeat(78)}\n\n`) + '\n';
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) process.stdout.write(textoDasLicencas());
