import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { alternarTema, usarTema } from '../estado/tema';

export function BotaoDoTema() {
  const escuro = usarTema(s => s.escuro);
  return <BotaoDeIcone className="rd-botao-do-tema" icone={escuro ? 'sol' : 'lua'} nome={escuro ? 'Usar o tema claro' : 'Usar o tema escuro'} onClick={alternarTema} />;
}
