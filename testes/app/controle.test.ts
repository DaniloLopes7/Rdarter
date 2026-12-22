import { it, expect, vi } from 'vitest';
import { criarControle } from '../../app/controle';
import { projeto, codigo } from '../nucleo/base';
import type { SituacaoDoR } from '../../nucleo/contrato';

function preparar() {
  const autorizar = vi.fn(async (_pasta:string)=>{});
  const emitir = vi.fn();
  const definirR = vi.fn();
  const controle = criarControle({
    autorizar, emitir, situacao:(_s:SituacaoDoR)=>{}, instalar:vi.fn(),
    servidor:'servidor.R', versao:'1', salvo:async()=>null, definirR,
    escolher:async()=>null, tempo:async()=>10, localizar:async()=>null,
    guardar:vi.fn(), ler:async()=>({}),
  });
  return {controle,autorizar,emitir,definirR};
}
it('R ausente não inicia sessão nem muda instalação', async()=>{
  const {controle,definirR} = preparar();
  expect(await controle.r.situacao()).toEqual({estado:'ausente'});
  expect(await controle.r.testar({pasta:'/a',pedido:1,projeto:projeto(codigo('a'))}))
    .toMatchObject({ok:false,mensagem:expect.stringContaining('R')});
  expect(await controle.ambiente.escolherR()).toEqual({ok:true,valor:null});
  expect(definirR).not.toHaveBeenCalled();
});
it('cancelar durante a preparação impede iniciar o supervisor',async()=>{
  const {controle,emitir}=preparar();
  const resultado=controle.r.testar({pasta:'/a',pedido:1,projeto:projeto(codigo('a'))});
  await controle.r.cancelar();
  expect(await resultado).toMatchObject({ok:false,codigo:'cancelado'});
  expect(emitir).not.toHaveBeenCalled();
});
