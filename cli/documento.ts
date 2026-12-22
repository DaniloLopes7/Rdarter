import { readFile, realpath } from 'node:fs/promises';
import { dirname } from 'node:path';
import { garantirFiguras } from '../app/disco';
import { migrarProjeto } from '../nucleo/migrar';
import { validarProjeto } from '../nucleo/validar';
import { ELEMENTOS_DO_APP } from '../nucleo/prontos';

export async function lerDocumento(arquivo:string) {
  const caminho=await realpath(arquivo).catch(()=>{throw Error('Não encontrei o arquivo '+arquivo)});
  const pasta=dirname(caminho);
  let dados:unknown;
  try{dados=JSON.parse(await readFile(caminho,'utf8'))}
  catch(e){throw Error('O arquivo não é um JSON válido. '+String(e))}
  const valido=validarProjeto(migrarProjeto(dados,ELEMENTOS_DO_APP).projeto);
  if(!valido.ok) throw Error(valido.mensagem);
  await garantirFiguras(pasta);
  return {pasta,projeto:valido.projeto};
}
