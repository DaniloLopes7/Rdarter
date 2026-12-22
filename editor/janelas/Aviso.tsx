import { clicarNoAviso, usarInterface } from '../estado/interface';

export function Aviso() {
  const aviso = usarInterface((s) => s.aviso);
  // A região existe sempre: assim o leitor de tela anuncia o texto quando ele chega.
  return (
    <div role="status" className="rd-lugar-do-aviso">
      {aviso && (
        <div key={aviso.numero} className="rd-aviso">
          <span tabIndex={aviso.persistente ? 0 : undefined}>{aviso.texto}</span>
          <button type="button" onClick={clicarNoAviso}>
            {aviso.botao}
          </button>
        </div>
      )}
    </div>
  );
}
