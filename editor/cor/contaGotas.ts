interface ContaGotas { open(): Promise<{ sRGBHex: string }> }
declare global { interface Window { EyeDropper?: new () => ContaGotas } }

export const temContaGotas = () => typeof window.EyeDropper === 'function';
/** `null` quando a pessoa desiste com Esc. */
export async function capturarCor(): Promise<string | null> {
  if (!window.EyeDropper) return null;
  try { return (await new window.EyeDropper().open()).sRGBHex; } catch { return null; }
}
