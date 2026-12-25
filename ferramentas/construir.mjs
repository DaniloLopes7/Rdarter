import { build } from 'esbuild';
import { cp, chmod, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { textoDasLicencas } from './gerar-licencas.mjs';

export async function construirProcessos() {
  const comum = { bundle:true, target:'node22', platform:'node', external:['electron'] };
  await Promise.all([
    build({ ...comum, entryPoints:['app/main.ts','app/ponte.ts'], outdir:'dist/app',
      format:'cjs', outExtension:{'.js':'.cjs'} }),
    build({ ...comum, entryPoints:['agentes/servidor.ts'], outfile:'dist/agentes/servidor.cjs', format:'cjs' }),
    build({ entryPoints:['app/filtro.ts'], bundle:true, platform:'browser', format:'iife',
      globalName:'filtro', outfile:'dist/app/filtro.js', define:{'process.env.NODE_ENV':'"production"'} }),
    build({ entryPoints:['app/medidas.ts'], bundle:true, platform:'browser', format:'iife', target:'chrome131', globalName:'medidas', outfile:'dist/app/medidas.js' }),
    build({ entryPoints:['app/desenho.ts'], bundle:true, platform:'browser', format:'iife', minify:true, target:'chrome131',
      globalName:'desenho', outfile:'dist/app/desenho.js', define:{'import.meta.url':'""'} }),
    build({ ...comum, entryPoints:['cli/rdarter.ts'], format:'esm', outfile:'dist/cli/rdarter.mjs',
      banner:{js:"#!/usr/bin/env node\nimport { createRequire as criarRequire } from 'node:module';const require=criarRequire(import.meta.url);"} })
      .then(()=>chmod('dist/cli/rdarter.mjs',0o755)),
    mkdir('dist',{recursive:true}).then(()=>writeFile('dist/LICENCAS.txt',textoDasLicencas())),
    cp('recursos/modelos','dist/modelos',{recursive:true}),
    ...['r','estilos'].map(pasta=>cp(pasta,'dist/'+pasta,{recursive:true})),
  ]);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {build:editor} = await import('vite');
  await Promise.all([construirProcessos(),editor({base:'./',build:{outDir:'dist/editor'}})]);
}
