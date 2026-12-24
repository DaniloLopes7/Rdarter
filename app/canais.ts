import type { PonteRDarter } from '../nucleo/contrato';

type Grupo = Exclude<keyof PonteRDarter, 'aoFechar'>;
type Pedidos = { [G in Grupo]: `${G}:${Exclude<keyof PonteRDarter[G] & string, `ao${string}`>}` }[Grupo];
export type Canal = Pedidos | 'janela:pronto';
export type Servicos = { [G in Grupo]: Omit<PonteRDarter[G], `ao${string}`> };
export const canais = [
  'projeto:listar', 'projeto:abrir', 'projeto:marca', 'projeto:escolherArquivo', 'projeto:abrirArquivo',
  'projeto:criar', 'projeto:salvar', 'projeto:duplicar', 'projeto:excluir',
  'projeto:importarImagem', 'projeto:importarFonte',
  'modelo:listar', 'modelo:salvar', 'modelo:usar', 'modelo:excluir',
  'elemento:listar', 'elemento:salvar', 'elemento:excluir', 'elemento:importar', 'elemento:abrirPasta', 'elemento:exportar',
  'r:situacao', 'r:testar', 'r:cancelar', 'r:experimentar',
  'pdf:gerar', 'pdf:destino', 'pdf:escolherPasta', 'pdf:previa', 'pdf:cancelar', 'pdf:abrir', 'pdf:mostrarNaPasta',
  'ambiente:verificar', 'ambiente:instalar', 'ambiente:escolherR',
  'configuracoes:ler', 'configuracoes:salvar', 'configuracoes:escolherPasta', 'configuracoes:conexao', 'janela:pronto',
] as const satisfies readonly Canal[];
export const eventos = {
  situacao: 'r:situacao', resultado: 'r:resultado', pdf: 'pdf:etapa',
  instalacao: 'ambiente:andamento', fechar: 'janela:fechar',
} as const;
