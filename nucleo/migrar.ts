import type { Elemento } from './tipos';
import { PAGINA_PADRAO } from './blocos';
import { copiaDoElemento } from './elemento';
import { objeto } from './validar';
function converterBloco(valor: unknown, elementos: Elemento[]) {
  if (!objeto(valor)) return valor;
  const b: Record<string, unknown> =
    valor.tipo === 'codigo'
      ? { executar: true, mostrarCodigo: true, mostrarResultado: true, tempoLimite: 10, ...valor }
      : { ...valor };
  if (objeto(b.estilo)) {
    const { background, color, padding, ...estilo } = b.estilo;
    if (background !== undefined) estilo.fundo ??= background;
    if (color !== undefined) estilo.cor ??= color;
    if (padding !== undefined) estilo.recuo ??= parseFloat(String(padding));
    b.estilo = estilo;
  }
  if (b.tipo === 'elemento' && !b.copia) {
    const e = elementos.find((e) => e.nome === b.modelo);
    if (e?.tipo === 'html') b.copia = copiaDoElemento(e);
  }
  return b;
}
export function migrarProjeto(x: unknown, elementos: Elemento[] = []): { projeto: unknown; migrou: boolean } {
  if (
    !objeto(x) ||
    x.secoes !== undefined ||
    !Array.isArray(x.blocos) ||
    ![undefined, 1, 2].includes(x.versao as number)
  )
    return { projeto: x, migrou: false };
  const { blocos, ...resto } = x;
  const { margens, ...dados } = objeto(x.pagina) ? x.pagina : {};
  const pagina = { ...structuredClone(PAGINA_PADRAO), ...dados };
  if (typeof margens === 'string') {
    const [v, l] = margens.trim().split(/\s+/).map(parseFloat);
    pagina.margemVertical = v ?? 20;
    pagina.margemLateral = l ?? v ?? 18;
  }
  const secoes = [{ id: 's1', modo: 'fluxo', blocos: [] as unknown[] }];
  for (const b of blocos) {
    if (objeto(b) && b.tipo === 'quebra')
      secoes.push({ id: 's' + (secoes.length + 1), modo: 'fluxo', blocos: [] });
    else secoes.at(-1)!.blocos.push(converterBloco(b, elementos));
  }
  return { projeto: { formato: 'rdarter/projeto', ...resto, versao: 2, pagina, secoes }, migrou: true };
}
