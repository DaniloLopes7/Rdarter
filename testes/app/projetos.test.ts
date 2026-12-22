import { expect, it, vi } from 'vitest';
import { mkdtemp, readdir, writeFile, readFile, symlink, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { criarDisco } from '../../app/projetos';
import { nomeSeguro } from '../../app/disco';
import { enderecoDeArquivo, type Resposta } from '../../nucleo/contrato';
import { codigo, projeto } from '../nucleo/base';

async function iniciar(){
  const dados=await mkdtemp(join(tmpdir(),'rdarter-'));
  const lixeira=vi.fn(async (_:string)=>{});
  const disco=await criarDisco({dados,documentos:dados,lixeira,escolher:async()=>[],abrirPasta:async()=>{},
    limpar:async html=>html,separar:async html=>({html,titulo:null,css:''})});
  return { ...disco,dados,lixeira,raiz:(await disco.configuracoes.ler()).pastas.projetos };
}
function valor<T>(r:Resposta<T>){
  if(!r.ok) throw Error(r.mensagem);
  return r.valor;
}
it('reserva pastas únicas no disco e evita nomes inválidos',async()=>{
  const {projeto:p}=await iniciar();
  for(const titulo of ['CON','aux.md','NUL ','COM1','LPT9','..','../a?/😀']){
    expect(nomeSeguro(titulo)).not.toMatch(/^(?:con|aux|nul|com1|lpt9)(?:\.|$)|[/?]|\.\.|^$/i);
  }
  const [a,b]=await Promise.all([p.criar(projeto()),p.criar(projeto())]);
  expect(valor(a).pasta).not.toBe(valor(b).pasta);
  expect(valor(await p.listar())).toHaveLength(2);
});
it('preserva JSON truncado, detecta conflito e limita histórico',async()=>{
  const {projeto:p}=await iniciar();
  const {pasta,marca}=valor(await p.criar(projeto()));
  const arquivo=join(pasta,'projeto.json');
  await writeFile(arquivo,'{');
  expect(await p.abrir(pasta)).toMatchObject({ok:false,codigo:'nao-e-projeto'});
  expect(await p.salvar(pasta,projeto(),marca)).toMatchObject({ok:false,codigo:'conflito'});
  expect(await readFile(arquivo,'utf8')).toBe('{');
  await p.criar(projeto());
  expect(valor(await p.listar())).toHaveLength(1);
  let atual=marca;
  const agora=vi.spyOn(Date,'now');
  try{
    for(let i=0;i<25;i++){
      agora.mockReturnValue(1700000000000+i*160000);
      atual=valor(await p.salvar(pasta,{...projeto(),titulo:String(i)},atual,true)).marca;
      if(i===1) expect(await readdir(join(pasta,'.rdarter/historico'))).toHaveLength(1);
    }
    expect(await readdir(join(pasta,'.rdarter/historico'))).toHaveLength(10);
  }finally{agora.mockRestore()}
});
it('só migra ao abrir e guarda o original',async()=>{
  const {raiz,projeto:p}=await iniciar();
  const pasta=join(raiz,'antigo');
  const v1=JSON.stringify({titulo:'Original',blocos:[codigo('a')]});
  await mkdir(pasta);
  await writeFile(join(pasta,'projeto.json'),v1);
  expect(valor(await p.listar())).toHaveLength(1);
  expect(await readdir(pasta)).toEqual(['projeto.json']);
  expect(valor(await p.abrir(pasta))).toMatchObject({situacao:'aberto',aberto:{projeto:{versao:2}}});
  expect(await readFile(join(pasta,'projeto.v1.json'),'utf8')).toBe(v1);
});
it('sem confiança não roda R; sem abrir não salva; e não permite enviar pastas externas à lixeira',async()=>{
  const {dados,projeto:p,exigir,lixeira}=await iniciar();
  const arquivo=join(dados,'projeto.json');
  await writeFile(arquivo,JSON.stringify(projeto(codigo('a'))));
  expect(valor(await p.abrirArquivo(arquivo,'perguntar')).situacao).toBe('precisa-confirmar');
  await expect(exigir(dados,true)).rejects.toThrow();
  expect(await p.salvar(dados,projeto(),'',true)).toMatchObject({ok:false});
  expect(valor(await p.abrirArquivo(arquivo,'sem-rodar'))).toMatchObject({aberto:{semRodar:true}});
  await expect(exigir(dados,true)).rejects.toMatchObject({codigo:'nao-confiavel'});
  expect(await p.salvar(dados,projeto(codigo('a')),'',true)).toMatchObject({ok:true});
  await expect(exigir(dados,true)).rejects.toThrow();
  expect(await p.duplicar(dados)).toMatchObject({ok:false,codigo:'nao-confiavel'});
  expect(await p.excluir(dados)).toMatchObject({ok:false});
  expect(lixeira).not.toHaveBeenCalled();
  expect(valor(await p.abrirArquivo(arquivo,'confiar')).situacao).toBe('aberto');
  await exigir(dados,true);
});
it('confere imagem pelo conteúdo e recusa atalhos, pasta desconhecida e travessia',async()=>{
  const {dados,projeto:p,servir,garantirFiguras}=await iniciar();
  const {pasta}=valor(await p.criar(projeto()));
  const dadosPng=Buffer.from('89504e470d0a1a0a','hex');
  const imagem=valor(await p.importarImagem(pasta,{nome:'a.png',dados:dadosPng}))!;
  expect((await servir(enderecoDeArquivo(pasta,imagem.arquivo)+'?1')).status).toBe(200);
  expect(await p.importarImagem(pasta,{nome:'a.png',dados:Buffer.from('texto')})).toMatchObject({ok:false});
  await writeFile(join(dados,'a.png'),dadosPng);
  await symlink(join(pasta,"imagens"),join(pasta,"atalho"),"junction");
  expect((await servir(enderecoDeArquivo(pasta,imagem.arquivo.replace("imagens/","atalho/")))).status).toBe(200);
  await symlink(dados,join(pasta,'link'),'junction');
  for(const url of [enderecoDeArquivo(dados,'a.png'),enderecoDeArquivo(pasta,'link/a.png'),enderecoDeArquivo(pasta,'projeto.json'),enderecoDeArquivo(pasta,'a.png').replace('a.png','..%2Fa.png')]){
    expect((await servir(url)).ok).toBe(false);
  }
  await mkdir(join(pasta,'.rdarter'),{recursive:true});
  await symlink(dados,join(pasta,'.rdarter/figuras'),'junction');
  await expect(garantirFiguras(pasta)).rejects.toThrow();
});
it('importa HTML junto do CSS avulso, JSON antigo e relata falhas isoladas',async()=>{
  const {elemento:e}=await iniciar();
  const lote=[['um.html','<p>{{ola}}</p>'],['dois.css','p{color:red}'],['t.json','[{"html":"Oi"}]'],['x.txt','?']] as const;
  const r=valor(await e.importar(lote.map(([nome,t])=>({nome,dados:Buffer.from(t)}))));
  expect(r.importados).toHaveLength(2);
  expect(r.importados[0]).toMatchObject({campos:['ola'],css:expect.stringContaining('red')});
  expect(r.falhas).toHaveLength(1);
});
