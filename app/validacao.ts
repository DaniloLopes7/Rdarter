import { validarConfiguracoes } from './configuracoes';
import type { ResultadoDeBloco } from '../nucleo/tipos';
import { isAbsolute } from 'node:path';
import { PAGINA_PADRAO } from '../nucleo/blocos';
import { TIPOS_DE_ARQUIVO } from '../nucleo/contrato';
import { nomeDeModeloValido, objeto, validarElemento, validarModeloDePagina, validarProjeto } from '../nucleo/validar';
import type { Canal } from './canais';
import { partesValidas } from '../nucleo/item';

export function origemPermitida(quadro: {url:string} | null, principal: object, endereco: string) {
  return quadro === principal && quadro.url === endereco;
}
const texto = (v:unknown): v is string => typeof v === 'string' && !v.includes('\0');
const caminho = (v:unknown) => texto(v) && isAbsolute(v);
const numero = (v:unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const projeto = (v:unknown) => validarProjeto(v).ok;
const arquivo = (v:unknown) => objeto(v) && texto(v.nome) && !!v.nome && !/[/\\:]/.test(v.nome)
  && v.dados instanceof Uint8Array;
const escolha = (...valores: unknown[]) => (v:unknown) => valores.includes(v);
const lista = (teste: (v:unknown)=>boolean) => (v:unknown) => Array.isArray(v) && v.every(teste);
const mensagens = lista(v => objeto(v) && texto(v.mensagem) && numero(v.linha));
export function validarResultados(v:unknown): v is Record<string, ResultadoDeBloco> {
  return objeto(v) && Object.entries(v).every(([id,r]) =>
    /^[a-z][a-z0-9-]*$/.test(id) && objeto(r) && escolha('ok','erro','tempo')(r.status)
    && lista(texto)(r.saida) && opcional(lista(numero))(r.linhas) && mensagens(r.erros) && mensagens(r.avisos)
    && lista(x => texto(x) && x.startsWith('rdarter://projeto/'))(r.graficos) && opcional(partesValidas)(r.partes));
}
type Teste = (v:unknown)=>boolean;
const pedido:Teste = v => objeto(v) && numero(v.pedido) && caminho(v.pasta) && projeto(v.projeto)
  && (v.desde === undefined || texto(v.desde)) && (v.so === undefined || lista(texto)(v.so));
const opcional = (teste:Teste) => (v:unknown) => v === undefined || teste(v);
const blocoDeItem:Teste = v => objeto(v) && v.tipo === 'item' && projeto({formato:'rdarter/projeto',versao:2,titulo:'',pagina:PAGINA_PADRAO,secoes:[{id:'s',modo:v.moldura?'livre':'fluxo',blocos:[v]}]});
const destino:Teste = v => objeto(v) && caminho(v.pasta) && texto(v.nome) && !!v.nome.trim() && v.nome.length <= 200
  && escolha(...TIPOS_DE_ARQUIVO)(v.tipo) && opcional(escolha(true,false))(v.substituir);
const regras:Record<Canal,Teste[]> = {
  'projeto:listar':[], 'projeto:abrir':[caminho], 'projeto:marca':[caminho], 'projeto:escolherArquivo':[],
  'projeto:abrirArquivo':[caminho,escolha('perguntar','confiar','sem-rodar')],
  'projeto:criar':[projeto], 'projeto:salvar':[caminho,projeto,texto,opcional(escolha(true,false))],
  'projeto:duplicar':[caminho], 'projeto:excluir':[caminho],
  'projeto:importarImagem':[caminho,opcional(arquivo)], 'projeto:importarFonte':[caminho,opcional(arquivo)],
  'modelo:listar':[], 'modelo:salvar':[caminho,v => validarModeloDePagina(v).ok], 'modelo:usar':[caminho,nomeDeModeloValido], 'modelo:excluir':[nomeDeModeloValido],
  'elemento:listar':[], 'elemento:salvar':[v => validarElemento(v).ok],
  'elemento:excluir':[v => texto(v) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)],
  'elemento:importar':[opcional(lista(arquivo))], 'elemento:abrirPasta':[], 'elemento:exportar':[v => texto(v) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)],
  'r:situacao':[], 'r:testar':[pedido], 'r:cancelar':[], 'r:experimentar':[blocoDeItem],
  'pdf:gerar':[numero,caminho,projeto,opcional(destino)], 'pdf:destino':[caminho,projeto], 'pdf:escolherPasta':[caminho], 'pdf:previa':[numero,caminho,projeto,validarResultados],
  'pdf:cancelar':[], 'pdf:abrir':[caminho], 'pdf:mostrarNaPasta':[caminho],
  'ambiente:verificar':[], 'ambiente:instalar':[escolha('r','pacotes')], 'ambiente:escolherR':[],
  'configuracoes:ler':[], 'configuracoes:salvar':[validarConfiguracoes],
  'configuracoes:escolherPasta':[escolha('projetos','elementos')], 'configuracoes:conexao':[], 'janela:pronto':[],
};
export function validar(canal:Canal, args:unknown[]) {
  const testes = regras[canal];
  return args.length <= testes.length && testes.every((teste,i) => teste(args[i]));
}
