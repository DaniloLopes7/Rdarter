import { Icone } from './Icone';
import { classes } from './classes';

export interface Etapa { nome: string; situacao: 'esperando' | 'agora' | 'feita' | 'falhou'; detalhe?: string }

/** `grande` é a medida do primeiro uso; a menor é a da janela Gerar PDF. */
export function Etapas({ etapas, grande }: { etapas: Etapa[]; grande?: boolean }) {
  return (
    <ol className={classes('rd-etapas', grande && 'rd-etapas--grande')}>
      {etapas.map(e => (
        <li key={e.nome} className={classes('rd-etapa', e.situacao !== 'esperando' && `rd-etapa--${e.situacao}`)} aria-current={e.situacao === 'agora' ? 'step' : undefined}>
          <span className="rd-etapa__marca">{e.situacao === 'feita' && <Icone nome="certo" tamanho={15} />}{e.situacao === 'falhou' && <Icone nome="fechar" tamanho={15} />}</span>
          <span><strong>{e.nome}</strong>{e.detalhe && <small>{e.detalhe}</small>}</span>
        </li>
      ))}
    </ol>
  );
}
