import React from 'react';

function Star5({ cx, cy, r = 5.5 }: { cx: number; cy: number; r?: number }) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.42;
    pts.push(`${(cx + rad * Math.cos(angle)).toFixed(2)},${(cy + rad * Math.sin(angle)).toFixed(2)}`);
  }
  return <polygon points={pts.join(' ')} fill="#FFFFFF" />;
}

/**
 * Bandera / Emblema Tricolor Venezolano con arco de 8 estrellas blancas.
 */
export function VenezuelanFlagBadge({ className = 'w-14 h-9' }: { className?: string }) {
  // 8 estrellas en arco centrado dentro de la franja azul (y=30..60)
  const cxCenter = 75;
  const cyCenter = 66;
  const radius = 28;
  const anglesDeg = [-146, -129, -112, -97, -83, -68, -51, -34];

  return (
    <svg
      viewBox="0 0 150 90"
      className={`${className} rounded-md shadow-md ring-1 ring-white/20 shrink-0`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Bandera de Venezuela con 8 estrellas"
    >
      {/* Franja Amarilla */}
      <rect x="0" y="0" width="150" height="30" fill="#FFCC00" />
      {/* Franja Azul */}
      <rect x="0" y="30" width="150" height="30" fill="#003893" />
      {/* Franja Roja */}
      <rect x="0" y="60" width="150" height="30" fill="#CF142B" />

      {/* Arco de 8 estrellas */}
      {anglesDeg.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const x = cxCenter + radius * Math.cos(rad);
        const y = cyCenter + radius * Math.sin(rad);
        return <Star5 key={idx} cx={x} cy={y} r={3.6} />;
      })}
    </svg>
  );
}

/**
 * Cinta horizontal sutil con el Tricolor Venezolano y 8 estrellas centradas.
 */
export function VenezuelanTricolorDivider() {
  return (
    <div className="w-full max-w-4xl mx-auto px-4">
      <div className="relative h-2.5 rounded-full overflow-hidden flex shadow-lg shadow-amber-500/10 border border-white/10">
        <div className="flex-1 bg-[#FFCC00]" />
        <div className="flex-1 bg-[#003893] flex items-center justify-center gap-1 px-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="text-[7px] leading-none text-white">
              ★
            </span>
          ))}
        </div>
        <div className="flex-1 bg-[#CF142B]" />
      </div>
    </div>
  );
}
