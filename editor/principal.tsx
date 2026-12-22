import { createRoot } from 'react-dom/client';
import './fontes.css';
import './tema.css';
import './componentes.css';
import { App } from './App';
import { iniciar } from './iniciar';
import { usarPonte } from './ponte';

async function comecar() {
  const raiz = document.getElementById('raiz')!;
  // Na primeira abertura o app confere o R, e a janela ficaria em branco por alguns segundos.
  const espera = setTimeout(() => {
    raiz.textContent = 'Abrindo o RDarter…';
    raiz.style.cssText = 'display: grid; height: 100vh; place-items: center; color: var(--tinta-suave)';
  }, 300);
  // No app instalado este bloco não existe: a construção de produção remove o `if` e o arquivo importado.
  if (import.meta.env.MODE !== 'production' && !window.rdarter) {
    const { criarPonteDeMemoria } = await import('./dev/ponte-de-memoria');
    usarPonte(criarPonteDeMemoria());
    const { abrirTelaPedida } = await import('./dev/telas');
    await iniciar();
    await abrirTelaPedida(new URLSearchParams(location.search).get('tela'));
  } else await iniciar();
  clearTimeout(espera);
  raiz.removeAttribute('style');
  createRoot(raiz).render(<App />);
}
void comecar();
