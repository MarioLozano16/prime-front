/** Iconos de Lucide, en un solo archivo: /iconos.svg. Siempre decorativos: el nombre lo pone el texto o la etiqueta. */
export function Icono({ n, t = 18, className }: { n: string; t?: number; className?: string }) {
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <use href={`/iconos.svg#sv-${n}`} />
    </svg>
  );
}
