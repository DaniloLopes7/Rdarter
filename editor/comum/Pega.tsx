/** Desenho da alça ⠿, que arrasta o bloco na página em fluxo. */
export function Pega() {
  return (
    <svg aria-hidden="true" width="12" height="18" viewBox="0 0 12 18" fill="currentColor">
      {[3, 9, 15].flatMap(y => [3, 9].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
    </svg>
  );
}
