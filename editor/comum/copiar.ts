import { avisar } from '../estado/interface';

export async function copiar(texto: string, pronto: string, falhou: string) {
  try { await navigator.clipboard.writeText(texto); avisar(pronto, 'Fechar'); }
  catch { avisar(falhou, 'Fechar'); }
}
