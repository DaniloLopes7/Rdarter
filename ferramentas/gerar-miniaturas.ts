// Na raiz do projeto, rode npx jiti ferramentas/gerar-miniaturas.ts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { MODELOS } from '../nucleo/modelos';
import { medidaDoGrafico } from '../nucleo/json-para-qmd';
import { todosOsBlocos } from '../nucleo/blocos';

const pasta = 'editor/projetos/graficos';
const indice: Record<string, string> = {};
for (const modelo of MODELOS) {
  const projeto = modelo.criar();
  const soma = createHash('sha256');
  let roteiro = 'source("r/grafico.R")\noptions(warn=2)\n';
  const arquivos = new Map<string, string>();
  for (const b of todosOsBlocos(projeto)) {
    if (b.tipo !== 'codigo') continue;
    const [w, h] = medidaDoGrafico(b, projeto.pagina);
    const nome = modelo.chave + '-' + b.id;
    soma.update(JSON.stringify([b.r, w, h]));
    const arquivo = nome + '-' + soma.copy().digest('hex').slice(0, 16) + '.png';
    arquivos.set(nome, arquivo);
    roteiro += `png("${pasta}/${arquivo}",width=${w},height=${h},units="in",res=${modelo.chave === "onda" ? 23 : modelo.chave === "poster" ? 18 : 30},pointsize=letra_do_grafico(${w},${h}))
margens_do_grafico()
inicio_bloco <- proc.time()[[3]]
${b.r}
invisible(dev.off())
if (proc.time()[[3]] - inicio_bloco >= 3) stop("Bloco ${nome} demorou 3 segundos ou mais")
`;
  }
  if (!arquivos.size) continue;
  execFileSync('Rscript', ['--vanilla', '-e', roteiro], {
    stdio: 'inherit',
    timeout: 10000,
    env: { ...process.env, LANGUAGE: 'pt_BR', LC_ALL: 'C.UTF-8' },
  });
  for (const [nome, arquivo] of arquivos) if (existsSync(pasta + '/' + arquivo)) indice[nome] = arquivo;
}
writeFileSync(pasta + '/indice.json', JSON.stringify(indice, null, 2) + '\n');
