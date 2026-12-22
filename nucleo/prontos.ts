import type { Elemento } from './tipos';
import { camposDoHtml, nomeDoElemento, blocoParaElemento } from './elemento';
function pronto(rotulo: string, html: string, css: string, exemplo: Record<string, string>): Elemento {
  return {
    formato: 'rdarter/elemento',
    versao: 2,
    nome: nomeDoElemento(rotulo, []),
    rotulo,
    tipo: 'html',
    html,
    css,
    campos: camposDoHtml(html),
    exemplo,
  };
}
export const ELEMENTOS_DO_APP: Elemento[] = [
  pronto(
    'Caixa de destaque',
    '<div class="destaque">\n  <strong>{{titulo}}</strong>\n  <p>{{texto}}</p>\n</div>',
    '.destaque {\n  background: #fff4e5;\n  color: #6d3510;\n  border-left: 5px solid #e07a2f;\n  border-radius: 10px;\n  padding: 14px 18px;\n}\n.destaque p {\n  margin: 4px 0 0;\n}',
    { titulo: 'Atenção', texto: 'Valores provisórios.' },
  ),
  pronto(
    'Cartão de indicador',
    '<section class="indicador">\n  <span class="rotulo">{{rotulo}}</span>\n  <strong class="valor">{{valor}}</strong>\n  <p>{{descricao}}</p>\n</section>',
    '.indicador {\n  background: #f3f5f7;\n  color: #17181a;\n  padding: 20px;\n  border-radius: 16px;\n  font-family: Inter, sans-serif;\n}\n.rotulo {\n  font-size: 14px;\n}\n.valor {\n  display: block;\n  margin: 6px 0;\n  font-size: 44px;\n  font-weight: 600;\n  line-height: 1;\n  letter-spacing: -0.03em;\n}\n.indicador p {\n  margin: 0;\n  font-size: 14px;\n  opacity: 0.85;\n}',
    { rotulo: 'Total do trimestre', valor: '65', descricao: 'unidades vendidas' },
  ),
  pronto(
    'Faixa de abertura',
    '<header class="faixa">\n  <span>{{etiqueta}}</span>\n  <h2>{{titulo}}</h2>\n</header>',
    '.faixa {\n  background: #17181a;\n  color: #ffffff;\n  padding: 26px 24px;\n  border-radius: 16px;\n  font-family: Inter, sans-serif;\n}\n.faixa span {\n  font-size: 14px;\n  color: #c3c8d0;\n}\n.faixa h2 {\n  margin: 6px 0 0;\n  font-size: 26px;\n  font-weight: 500;\n  line-height: 1.15;\n  letter-spacing: -0.02em;\n}',
    { etiqueta: 'Capítulo 1', titulo: 'Como os dados foram coletados' },
  ),
  blocoParaElemento(
    { tipo: 'codigo', id: 'b1', r: 'barplot(c(3, 5, 2, 6))', mostrarCodigo: true, tempoLimite: 10 },
    'Gráfico de barras',
    [],
  ),
  pronto(
    'Citação',
    '<blockquote class="citacao">\n  <p>{{frase}}</p>\n  <footer>{{autor}}</footer>\n</blockquote>',
    '.citacao {\n  margin: 0;\n  padding: 18px 22px;\n  background: #e0f8e4;\n  color: #1c6b2c;\n  border-radius: 16px;\n  font-style: italic;\n}\n.citacao p {\n  margin: 0 0 8px;\n}\n.citacao footer {\n  font-style: normal;\n  font-size: 14px;\n}',
    { frase: 'Escreva aqui o trecho citado.', autor: 'Autor, ano' },
  ),
];
