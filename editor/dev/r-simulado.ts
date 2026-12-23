import { todosOsBlocos } from '../../nucleo/blocos';
import { escapar } from '../../nucleo/elemento';
import { SEM_FUNCAO, lerFuncao, valorDoAjuste } from '../../nucleo/item';
import type { BlocoItem, Projeto, ResultadoDeBloco } from '../../nucleo/tipos';

type Valor = (number | string)[];
const numeros = (v: Valor | undefined): number[] => (v ?? []).map(Number);

const FUNCOES: Record<string, (a: Valor[]) => Valor> = {
  c: a => a.flat(), length: ([v]) => [(v ?? []).length], rev: ([v]) => [...(v ?? [])].reverse(),
  sum: a => [numeros(a.flat()).reduce((s, n) => s + n, 0)], max: a => [Math.max(...numeros(a.flat()))], min: a => [Math.min(...numeros(a.flat()))],
  mean: ([v]) => [media(numeros(v))], sqrt: ([v]) => numeros(v).map(Math.sqrt), sort: ([v]) => numeros(v).sort((p, q) => p - q),
  median: ([v]) => { const s = numeros(v).sort((p, q) => p - q), m = s.length >> 1; return [s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2]; },
  sd: ([v]) => { const n = numeros(v), m = media(n); return [Math.sqrt(n.reduce((s, x) => s + (x - m) ** 2, 0) / (n.length - 1))]; },
  round: ([v, casas]) => numeros(v).map(n => Number(n.toFixed(numeros(casas)[0] ?? 0))),
};
const media = (v: number[]) => v.reduce((s, n) => s + n, 0) / v.length;

/** Mesmas barras do protótipo. HTML dentro do SVG, e sem `viewBox`, para ocupar qualquer moldura sem deformar os números. */
export function graficoDeBarras(valores: number[]): string {
  const maior = Math.max(...valores, 1);
  const barras = valores.map(v => `<div style="flex:1;position:relative;height:${Math.max(0, v / maior * 100)}%;background:#bebebe;border:1px solid #17181a;border-bottom:0"><span style="position:absolute;left:0;right:0;bottom:100%;text-align:center;font:500 13px/19px Inter,sans-serif">${v}</span></div>`);
  const caixa = `<div xmlns="http://www.w3.org/1999/xhtml" style="box-sizing:border-box;height:100%;display:flex;gap:14px;align-items:flex-end;padding:22px 14px 0;border-bottom:1.5px solid #17181a;color:#17181a">${barras.join('')}</div>`;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><style>*{box-sizing:border-box}</style><foreignObject width="100%" height="100%">${caixa}</foreignObject></svg>`)}`;
}

/** Desenha ou escreve conforme o que a função chama. O resto do R fica por conta do R de verdade. */
function rodarItem(b: BlocoItem): ResultadoDeBloco {
  const r: ResultadoDeBloco = { status: 'ok', saida: [], avisos: [], erros: [], graficos: [] }, f = lerFuncao(b.r);
  const falhar = (mensagem: string): ResultadoDeBloco => ({ ...r, status: 'erro', erros: [{ mensagem, linha: 0 }] });
  if (!f) return falhar(SEM_FUNCAO);
  const v = Object.fromEntries(f.ajustes.map(a => [a.nome, String(valorDoAjuste(a, b.valores))])), falta = f.ajustes.find(a => a.tipo === 'variavel' && !v[a.nome]);
  if (falta) return falhar(`Escolha no painel a variável do ajuste “${falta.rotulo}”.`);
  const erro = /\bstop\("([^"]*)"/.exec(b.r);
  if (erro) return falhar(erro[1]!);
  const textos = f.ajustes.filter(a => a.tipo === 'texto').map(a => v[a.nome]!), cor = f.ajustes.find(a => a.tipo === 'cor');
  if (/\bdata\.frame\(/.test(b.r)) return { ...r, partes: [{ tipo: 'tabela', linhas: [['Coluna', 'Média'], ['mpg', '20.1']], numericas: [false, true] }] };
  if (/\bcaixa\(/.test(b.r)) return { ...r, partes: [{ tipo: 'html', html: `<div class="caixa">${textos.map(t => `<p>${escapar(t)}</p>`).join('')}</div>`, css: `.caixa { padding: 14px 18px; border: 1px solid ${cor ? v[cor.nome] : '#1f5fbf'}; border-radius: 10px; }` }] };
  if (!/\b(plot|polygon|lines|barplot|segments)\(/.test(b.r)) return { ...r, partes: [{ tipo: 'texto', paragrafos: [textos.join(' ') || 'Texto do item'] }] };
  const n = 3 + Number(v['sorteio'] ?? 1) % 5, linhas = Array.from({ length: n }, (_, i) => `<path d="M0 ${20 + i * 20}q40-${10 + i * 4} 80 0t80 0" fill="none" stroke="${escapar(cor ? v[cor.nome]! : '#17181a')}" stroke-width="2"/>`);
  return { ...r, graficos: [`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 160 100">${linhas.join('')}</svg>`)}`] };
}

/** R de mentira, com o mesmo ambiente do protótipo: contas, vetores, algumas funções e `barplot`. */
export function rodarR(projeto: Projeto): Record<string, ResultadoDeBloco> {
  const ambiente = new Map<string, Valor>([['pi', [Math.PI]]]), resultados: Record<string, ResultadoDeBloco> = {};
  for (const b of todosOsBlocos(projeto)) {
    if (b.tipo === 'item') { resultados[b.id] = rodarItem(b); continue; }
    if (b.tipo !== 'codigo' || b.executar === false) continue;
    const r: ResultadoDeBloco = { status: 'ok', saida: [], avisos: [], erros: [], graficos: [] };
    b.r.split('\n').forEach((linha, i) => {
      const codigo = linha.replace(/#.*/, '').trim();
      if (!codigo) return;
      try {
        const atribuicao = codigo.match(/^([A-Za-z.][\w.]*)\s*(?:<-|=)\s*(.+)$/), v = calcular(atribuicao?.[2] ?? codigo, ambiente, g => r.graficos.push(g));
        if (atribuicao && v) ambiente.set(atribuicao[1]!, v);
        else if (v) r.saida.push(`[1] ${v.map(n => typeof n === 'number' ? String(Number(n.toPrecision(7))) : n).join(' ')}`);
      } catch (e) {
        r.status = 'erro';
        if (!r.erros.length) r.erros.push({ mensagem: e instanceof Error ? e.message : String(e), linha: i + 1 });
      }
    });
    resultados[b.id] = r;
  }
  return resultados;
}

function calcular(texto: string, ambiente: Map<string, Valor>, desenhar: (endereco: string) => void): Valor | null {
  const partes = texto.match(/\d+\.?\d*|[A-Za-z.][\w.]*|"[^"]*"|\S/g) ?? [];
  let p = 0;
  const recusar = (): never => { throw new Error('a ponte de memória simula só R básico'); };
  const exigir = (t: string) => { if (partes[p++] !== t) recusar(); };
  const zipar = (a: Valor, b: Valor, f: (x: number, y: number) => number) => Array.from({ length: Math.max(a.length, b.length) }, (_, k) => f(Number(a[k % a.length]), Number(b[k % b.length])));
  const cheio = (v: Valor | null): Valor => v ?? recusar();
  const atomo = (): Valor | null => {
    const t = partes[p++] ?? recusar();
    if (t === '-') return numeros(cheio(atomo())).map(n => -n);
    if (t === '(') { const v = soma(); exigir(')'); return v; }
    if (/^\d/.test(t)) return [Number(t)];
    if (/^"/.test(t)) return [t];
    if (!/^[A-Za-z.]/.test(t)) return recusar();
    if (partes[p] !== '(') return ambiente.get(t) ?? (() => { throw new Error(`objeto '${t}' não encontrado`); })();
    p++;
    const argumentos: Valor[] = [];
    while (partes[p] !== ')') { argumentos.push(cheio(soma())); if (partes[p] === ',') p++; else if (partes[p] !== ')') recusar(); }
    p++;
    if (t === 'barplot') { desenhar(graficoDeBarras(numeros(argumentos[0]))); return null; }
    if (!Object.hasOwn(FUNCOES, t)) throw new Error(`não foi possível encontrar a função "${t}"`);
    return FUNCOES[t]!(argumentos);
  };
  const faixa = (): Valor | null => {
    const a = atomo();
    if (partes[p] !== ':') return a;
    p++;
    const de = Number(cheio(a)[0]), ate = Number(cheio(atomo())[0]);
    return Array.from({ length: Math.min(1000, Math.abs(ate - de) + 1) }, (_, k) => de + k * Math.sign(ate - de || 1));
  };
  const produto = (): Valor | null => {
    let a = faixa();
    while (partes[p] === '*' || partes[p] === '/') { const o = partes[p++]; a = zipar(cheio(a), cheio(faixa()), (x, y) => o === '*' ? x * y : x / y); }
    return a;
  };
  const soma = (): Valor | null => {
    let a = produto();
    while (partes[p] === '+' || partes[p] === '-') { const o = partes[p++]; a = zipar(cheio(a), cheio(produto()), (x, y) => o === '+' ? x + y : x - y); }
    return a;
  };
  const v = soma();
  if (p < partes.length) recusar();
  return v;
}
