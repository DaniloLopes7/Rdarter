import marca from '../marca/rdarter-simplificado.svg';

/** Vai ao lado do nome. O dardo sai por cima da placa: sobe a imagem para o centro da placa ficar na altura do nome. */
export function Marca({ tamanho = 34 }: { tamanho?: number }) {
  return <img src={marca} width={tamanho} height={tamanho} alt="" draggable={false} style={{ transform: 'translateY(-19.5%)' }} />;
}
