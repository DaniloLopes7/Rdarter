export const PECAS = [
  {
    nome: 'Título',
    html: '<h3>{{titulo}}</h3>',
    seletor: 'h3',
    css: 'h3 {\n  margin: 0 0 8px;\n  font-size: 22px;\n}',
  },
  { nome: 'Parágrafo', html: '<p>{{texto}}</p>', seletor: null, css: null },
  {
    nome: 'Número grande',
    html: '<strong class="numero">{{numero}}</strong>',
    seletor: '.numero',
    css: '.numero {\n  display: block;\n  font-size: 48px;\n  line-height: 1.1;\n}',
  },
  {
    nome: 'Etiqueta',
    html: '<span class="etiqueta">{{etiqueta}}</span>',
    seletor: '.etiqueta',
    css: '.etiqueta {\n  display: inline-block;\n  padding: 3px 12px;\n  border-radius: 99px;\n  background: #17181a;\n  color: #ffffff;\n  font-size: 14px;\n}',
  },
  {
    nome: 'Duas colunas',
    html: '<div class="colunas">\n    <div>{{esquerda}}</div>\n    <div>{{direita}}</div>\n  </div>',
    seletor: '.colunas',
    css: '.colunas {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 16px;\n}',
  },
  {
    nome: 'Lista',
    html: '<ul>\n    <li>{{item1}}</li>\n    <li>{{item2}}</li>\n  </ul>',
    seletor: null,
    css: null,
  },
  {
    nome: 'Linha divisória',
    html: '<hr>',
    seletor: 'hr',
    css: 'hr {\n  border: 0;\n  border-top: 2px dotted currentColor;\n  margin: 14px 0;\n}',
  },
];
