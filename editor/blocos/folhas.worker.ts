import { desenharFolhas, type PedidoDeFolhas } from './desenhar-folhas';

self.onmessage = ({ data: { numero, pedido } }: MessageEvent<{ numero: number; pedido: PedidoDeFolhas }>) => {
  try { self.postMessage({ numero, desenho: desenharFolhas(pedido) }); } catch (e) { self.postMessage({ numero, erro: String(e) }); }
};
