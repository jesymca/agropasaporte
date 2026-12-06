import React from 'react';

const INSTITUTIONAL_LOGOS = [
  {
    src: '/img/mincyt.png',
    alt: 'Ministerio del Poder Popular para Ciencia y Tecnología (MinCyT)',
    label: 'MinCyT',
    sublabel: 'Ministerio del Poder Popular para Ciencia y Tecnología',
  },
  {
    src: '/img/mppeu.png',
    alt: 'Ministerio del Poder Popular para Educación Universitaria (MPPEU)',
    label: 'MPPEU',
    sublabel: 'Ministerio del Poder Popular para Educación Universitaria',
  },
  {
    src: '/img/logo_universidad.png',
    alt: 'Universidad Politécnica Territorial de Puerto Cabello (UPTPC)',
    label: 'UPTPC',
    sublabel: 'Universidad Politécnica Territorial de Puerto Cabello',
  },
  {
    src: '/img/cyt.png',
    alt: 'Unidad de Ciencia y Tecnología de la UPTPC',
    label: 'CYT - UPTPC',
    sublabel: 'Unidad de Ciencia y Tecnología UPTPC',
  },
];

export function InstitutionalFooter() {
  return (
    <footer className="relative z-20 border-t border-stone-800/80 bg-stone-950/95 backdrop-blur-md">
      <div className="h-1 w-full bg-gradient-to-r from-[#FFCC00] via-[#003893] to-[#CF142B]" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            Respaldo Institucional &amp; Soberanía Tecnológica Agroalimentaria
          </p>
          <p className="text-xs text-stone-400">
            Proyecto de Transformación Digital AgroTech — Innova Venezuela 2026
          </p>
        </div>

        {/* Grid 100% responsive sin superposición de imágenes ni textos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {INSTITUTIONAL_LOGOS.map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center justify-between gap-2.5 rounded-2xl bg-white/95 p-4 shadow-md border border-stone-200/80 text-center"
            >
              <div className="h-16 w-full flex items-center justify-center overflow-hidden">
                <img
                  src={item.src}
                  alt={item.alt}
                  className="max-h-14 w-auto max-w-full object-contain"
                />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-extrabold text-stone-900 leading-tight">{item.label}</p>
                <p className="text-[11px] text-stone-600 leading-snug">{item.sublabel}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-stone-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <img src="/img/logo.png" alt="AgroPasaporte VE" className="w-6 h-6 object-contain rounded" />
            <span className="font-semibold text-stone-300">AgroPasaporte VE</span>
            <span>•</span>
            <span>Del Grano a la Taza</span>
          </div>
          <p>Estándar de Trazabilidad Exportable • Venezuela 2026</p>
        </div>
      </div>
    </footer>
  );
}
