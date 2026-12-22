import { spawn } from 'node:child_process';
import electron from 'electron';
import { createServer } from 'vite';
import { construirProcessos } from './construir.mjs';

const [servidor] = await Promise.all([createServer({server:{host:'127.0.0.1'}}),construirProcessos()]);
await servidor.listen();
const endereco = servidor.resolvedUrls.local[0];
const filho = spawn(electron,['.'], { stdio:'inherit',env:{...process.env,RDARTER_DEV:endereco} });
filho.on('exit',async codigo=>{
  await servidor.close();
  process.exitCode=codigo ?? 1;
});
