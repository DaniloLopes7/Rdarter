import { useEffect, useSyncExternalStore } from 'react';

/**
 * Carrega um editor pesado só quando ele faz falta. Sem Suspense: enquanto o arquivo não chega, quem chama
 * continua mostrando o conteúdo parado, e a troca acontece em um quadro só.
 */
export function sobDemanda<T>(importar: () => Promise<{ default: T }>) {
  let pronto: T | null = null, pedido: Promise<void> | null = null;
  const ouvintes = new Set<() => void>();
  const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
  const carregar = () => pedido ??= importar().then(m => { pronto = m.default; for (const f of ouvintes) f(); }, () => { pedido = null; });
  return {
    carregar: () => { void carregar(); },
    /** Devolve o módulo, ou `null` enquanto não precisa dele ou ainda não chegou. */
    usar(quando: boolean): { modulo: T } | null {
      const temModulo = useSyncExternalStore(assinar, () => pronto !== null);
      useEffect(() => { if (quando) void carregar(); }, [quando]);
      return quando && temModulo ? { modulo: pronto! } : null;
    },
  };
}
