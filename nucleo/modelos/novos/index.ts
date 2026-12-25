import type { ModeloNovo } from './base';
import { anual } from './anual';
import { balanco } from './balanco';
import { financeiro } from './financeiro';
import { impacto } from './impacto';
import { mensal } from './mensal';
import { obra } from './obra';
import { panorama } from './panorama';
import { proposta } from './proposta';
import { resultados } from './resultados';
import { trimestral } from './trimestral';
import { vagas } from './vagas';
import { vendas } from './vendas';
import { projeto } from './projeto';
import { marketing } from './marketing';
import { negocio } from './negocio';
import { noventa } from './noventa';
import { orcamento } from './orcamento';
import { tecnica } from './tecnica';
import { caso } from './caso';
import { empresa } from './empresa';
import { investidores } from './investidores';
import { marca } from './marca';
import { diretoria } from './diretoria';
import { lancamento } from './lancamento';
import { cultura } from './cultura';
import { estrategia } from './estrategia';
import { indicadores } from './indicadores';
import { analise } from './analise';
import { series } from './series';
import { estados } from './estados';
import { satisfacao } from './satisfacao';
import { publico } from './publico';
import { boletim } from './boletim';
import { pesquisa } from './pesquisa';
import { mercado } from './mercado';
import { campo } from './campo';
import { opiniao } from './opiniao';
import { artigo } from './artigo';
import { ensaio } from './ensaio';
import { processo } from './processo';

export type { ModeloNovo, Paleta } from './base';
export const MODELOS_NOVOS: readonly ModeloNovo[] = [
  balanco, anual, trimestral, impacto, obra, vendas, financeiro, mensal,
  proposta, projeto, marketing, negocio, noventa, orcamento, tecnica, caso,
  resultados, empresa, investidores, marca, diretoria, lancamento, cultura, estrategia,
  panorama, vagas, indicadores, analise, series, estados, satisfacao, publico, boletim,
  pesquisa, mercado, campo, opiniao, artigo, ensaio, processo,
];
