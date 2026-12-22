type Tecla = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>;
/**
 * Teclas que o editor de texto deixa passar: Esc, desfazer, refazer, Testar (Ctrl+Enter) e mover o bloco (Alt+setas).
 * Sem isto o ProseMirror cancela Esc, Ctrl+Z e Ctrl+Y mesmo sem ter o que fazer com eles.
 */
export function ehTeclaDoApp({ key, ctrlKey, metaKey, altKey }: Tecla): boolean {
  if (key === 'Escape') return true;
  if (ctrlKey || metaKey) return !altKey && /^(z|y|enter)$/i.test(key);
  return altKey && /^Arrow(Up|Down)$/.test(key);
}
