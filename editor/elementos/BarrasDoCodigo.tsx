export function BarrasDoCodigo({ valores }: { valores: readonly number[] }) {
  const maior = Math.max(...valores, 1);
  return (
    <div className="rd-barras" role="img" aria-label={`Gráfico de barras: ${valores.join(', ')}`}>
      {valores.map((v, i) => <div key={i} style={{ height: `${v / maior * 100}%` }}><span>{v}</span></div>)}
    </div>
  );
}
