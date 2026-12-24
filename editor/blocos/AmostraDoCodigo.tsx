import { CodigoR } from '../comum/CodigoR';

/** O código de exemplo na caixa que a pessoa está montando, ou na miniatura dela. */
export const AmostraDoCodigo = ({ codigo }: { codigo: string }) => <div className="rd-codigo-na-caixa"><CodigoR codigo={codigo} /></div>;
