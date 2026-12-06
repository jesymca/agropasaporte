'use client';

import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent } from 'framer-motion';
import { Sparkles, Sprout, Coffee } from 'lucide-react';

interface AnatomyPart {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  x: string;
  y: string;
}

const CACAO_PARTS: AnatomyPart[] = [
  {
    id: 'exocarpo',
    title: '01 • Exocarpo (Corteza Surcada)',
    subtitle: 'Protección y madurez en finca',
    description:
      'Cáscara dorada-ámbar con surcos profundos característicos del Cacao Criollo venezolano; indica el punto exacto de cosecha selectiva.',
    x: '24%',
    y: '66%',
  },
  {
    id: 'mesocarpo',
    title: '02 • Mesocarpo (Pared Interna)',
    subtitle: 'Reserva hídrica del fruto',
    description:
      'Capa esponjosa interior que protege los granos frente a cambios bruscos de temperatura y mantiene la hidratación natural.',
    x: '72%',
    y: '24%',
  },
  {
    id: 'mucilago',
    title: '03 • Mucílago Blanco Aromático',
    subtitle: 'Motor de la fermentación',
    description:
      'Pulpa dulce y cítrica que recubre cada semilla; durante 6 días en cajones de cedro genera los precursores de aroma fino.',
    x: '40%',
    y: '40%',
  },
  {
    id: 'placenta',
    title: '04 • Placenta Central',
    subtitle: 'Eje nutritivo del terroir',
    description:
      'Tejido central que une cada almendra durante su maduración, transfiriendo minerales propios del suelo y altitud de la hacienda.',
    x: '56%',
    y: '31%',
  },
  {
    id: 'semillas',
    title: '05 • Almendras y Granos Tostados',
    subtitle: 'Corazón del Cacao Fino de Aroma',
    description:
      'Semillas de cotiledón claro/violeta que tras el secado solar y tueste controlado expresan notas a panela, jazmín y frutas.',
    x: '51%',
    y: '50%',
  },
];

const CAFE_PARTS: AnatomyPart[] = [
  {
    id: 'hojas',
    title: '01 • Follaje del Cafeto',
    subtitle: 'Cultivo bajo sombra',
    description:
      'Hojas verde intenso que realizan fotosíntesis lenta en laderas de montaña, favoreciendo la concentración de azúcares en el fruto.',
    x: '26%',
    y: '44%',
  },
  {
    id: 'cereza',
    title: '02 • Cereza Madura (Exocarpo)',
    subtitle: 'Cosecha selectiva a mano',
    description:
      'Fruto rojo carmesí recolectado grano a grano únicamente cuando alcanza su nivel óptimo de maduración (°Brix).',
    x: '49%',
    y: '35%',
  },
  {
    id: 'pulpa',
    title: '03 • Pulpa y Mucílago Meloso',
    subtitle: 'Beneficio y fermentación',
    description:
      'Capa interna rica en pectinas y azúcares donde ocurren fermentaciones lavadas, honey o anaeróbicas controladas.',
    x: '68%',
    y: '74%',
  },
  {
    id: 'pergamino',
    title: '04 • Pergamino y Grano Oro',
    subtitle: 'Secado en camas elevadas',
    description:
      'Semillas gemelas protegidas por endocarpo pergamino, secadas suavemente hasta alcanzar 10.6% de humedad exportable.',
    x: '65%',
    y: '78%',
  },
  {
    id: 'tostado',
    title: '05 • Grano Tostado de Especialidad',
    subtitle: 'Perfil de taza certificado',
    description:
      'Tueste de precisión que despierta acidez cítrica brillante, cuerpo sedoso y notas dulces listas para métodos de especialidad.',
    x: '84%',
    y: '82%',
  },
];

export function AppleBotanicalShowcase() {
  return (
    <section className="relative z-10 w-full py-10 sm:py-16 space-y-20 sm:space-y-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" />
          Exploración Botánica Scroll-Driven
        </div>
        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
          Anatomía de Origen,{' '}
          <span className="bg-gradient-to-r from-amber-300 to-emerald-300 bg-clip-text text-transparent">
            Parte por Parte
          </span>
        </h2>
        <p className="text-xs sm:text-base text-stone-400 max-w-2xl mx-auto">
          Desliza suavemente la página para inspeccionar en alta definición la{' '}
          <strong>Mazorca de Cacao Criollo</strong> y la <strong>Ramita de Café de Especialidad</strong>{' '}
          que dan vida a cada Pasaporte QR.
        </p>
      </div>

      {/* ESCENARIO 1: MAZORCA DE CACAO */}
      <BotanicalStage
        id="stage-cacao"
        badge="Capítulo 01 • Cacao Fino de Aroma"
        badgeIcon={<Sprout className="w-4 h-4 text-amber-400" />}
        title="Mazorca de Cacao Criollo"
        subtitle="Cada capa anatómica determina el protocolo de fermentación y secado registrado en el pasaporte."
        imageSrc="/img/cacao-mazorca.webp"
        imageAlt="Mazorca de Cacao Criollo venezolano seccionada mostrando cáscara, mucílago, placenta y almendras"
        parts={CACAO_PARTS}
        accent="amber"
        reverseLayout={false}
      />

      {/* ESCENARIO 2: RAMITA DE CAFÉ */}
      <BotanicalStage
        id="stage-cafe"
        badge="Capítulo 02 • Café de Especialidad"
        badgeIcon={<Coffee className="w-4 h-4 text-emerald-400" />}
        title="Ramita de Café de Altura"
        subtitle="Desde la cereza madura en la rama hasta el grano oro y tostado de exportación."
        imageSrc="/img/cafe-ramita.webp"
        imageAlt="Ramita de café con hojas verdes, cerezas rojas, corte transversal mostrando pergamino y grano oro"
        parts={CAFE_PARTS}
        accent="emerald"
        reverseLayout={true}
      />
    </section>
  );
}

function BotanicalStage({
  id,
  badge,
  badgeIcon,
  title,
  subtitle,
  imageSrc,
  imageAlt,
  parts,
  accent,
  reverseLayout,
}: {
  id: string;
  badge: string;
  badgeIcon: React.ReactNode;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  parts: AnatomyPart[];
  accent: 'amber' | 'emerald';
  reverseLayout: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualLocked, setManualLocked] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.4,
  });

  // Transformaciones Apple-style vinculadas al scroll
  const rotate = useTransform(
    smoothProgress,
    [0, 0.35, 0.65, 1],
    reverseLayout ? [12, 2, -4, -12] : [-12, -2, 4, 12]
  );
  const scale = useTransform(smoothProgress, [0, 0.3, 0.65, 1], [0.84, 1.04, 1.06, 0.9]);
  const y = useTransform(smoothProgress, [0, 0.5, 1], [40, 0, -40]);
  const glowOpacity = useTransform(smoothProgress, [0.1, 0.5, 0.9], [0.25, 0.85, 0.25]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (manualLocked) return;
    // Mapea el tramo central [0.22 .. 0.78] del scroll a las 5 partes anatómicas
    const normalized = Math.min(0.999, Math.max(0, (latest - 0.22) / 0.56));
    const idx = Math.floor(normalized * parts.length);
    setActiveIndex(idx);
  });

  const activePart = parts[activeIndex] || parts[0];
  const accentRing =
    accent === 'amber'
      ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200';
  const dotColor = accent === 'amber' ? 'bg-amber-400' : 'bg-emerald-400';
  const glowColor =
    accent === 'amber'
      ? 'from-amber-500/25 via-yellow-500/10 to-transparent'
      : 'from-emerald-500/25 via-amber-500/10 to-transparent';

  return (
    <div id={id} ref={containerRef} className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:min-h-[175vh]">
      <div className="lg:sticky lg:top-20 rounded-[2rem] border border-stone-800/90 bg-stone-900/75 backdrop-blur-xl p-5 sm:p-8 lg:p-10 shadow-2xl">
        {/* Encabezado de etapa */}
        <div className="mb-6 lg:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-800/80 pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-stone-300">
              {badgeIcon}
              <span>{badge}</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-white">{title}</h3>
            <p className="text-xs sm:text-sm text-stone-400 max-w-2xl">{subtitle}</p>
          </div>
          <div className="text-xs font-mono text-stone-400 shrink-0">
            Parte {activeIndex + 1} / {parts.length}
          </div>
        </div>

        {/* Contenido en 2 columnas limpias (cero superposición de textos sobre la foto) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Columna Visual Sticky con Rotación y Zoom Scroll-Driven */}
          <div
            className={`lg:col-span-7 relative flex items-center justify-center py-4 sm:py-6 ${
              reverseLayout ? 'lg:order-2' : 'lg:order-1'
            }`}
          >
            <motion.div
              style={{ opacity: glowOpacity }}
              className={`pointer-events-none absolute inset-4 rounded-full bg-radial ${glowColor} blur-3xl`}
            />

            <motion.div
              style={{ rotate, scale, y }}
              className="relative w-full max-w-md sm:max-w-lg mx-auto will-change-transform"
            >
              <img
                src={imageSrc}
                alt={imageAlt}
                className="w-full h-auto object-contain select-none drop-shadow-[0_28px_36px_rgba(0,0,0,0.85)]"
              />

              {/* Pines indicadores sobre las partes anatómicas (solo puntos compactos, sin texto superpuesto) */}
              {parts.map((part, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={part.id}
                    type="button"
                    aria-label={part.title}
                    onClick={() => {
                      setManualLocked(true);
                      setActiveIndex(idx);
                    }}
                    style={{ left: part.x, top: part.y }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300 focus:outline-none ${
                      isActive
                        ? 'w-7 h-7 ring-4 ring-white/80 shadow-[0_0_20px_rgba(245,158,11,0.9)] z-20 scale-110'
                        : 'w-4 h-4 opacity-70 hover:opacity-100 hover:scale-125 ring-2 ring-white/60 z-10'
                    } ${dotColor} flex items-center justify-center`}
                  >
                    <span className="text-[10px] font-black text-stone-950">
                      {isActive ? idx + 1 : ''}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          </div>

          {/* Columna de Partes Anatómicas */}
          <div
            className={`lg:col-span-5 space-y-2.5 ${
              reverseLayout ? 'lg:order-1' : 'lg:order-2'
            }`}
          >
            {parts.map((part, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => {
                    setManualLocked(true);
                    setActiveIndex(idx);
                  }}
                  className={`w-full text-left rounded-2xl p-3.5 sm:p-4 border transition-all duration-300 ${
                    isActive
                      ? `${accentRing} shadow-lg`
                      : 'bg-stone-950/60 border-stone-800/80 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs sm:text-sm font-extrabold ${isActive ? 'text-white' : ''}`}>
                      {part.title}
                    </span>
                    <span className="text-[10px] font-semibold opacity-80 shrink-0">
                      {part.subtitle}
                    </span>
                  </div>
                  {isActive && (
                    <p className="mt-2 text-xs leading-relaxed text-stone-200">
                      {part.description}
                    </p>
                  )}
                </button>
              );
            })}

            {manualLocked && (
              <div className="pt-1 text-right">
                <button
                  type="button"
                  onClick={() => setManualLocked(false)}
                  className="text-[11px] font-semibold text-amber-400 hover:underline"
                >
                  Sincronizar nuevamente con el scroll ↻
                </button>
              </div>
            )}

            <div className="pt-2 text-[11px] text-stone-500">
              Parte activa: <span className="text-stone-300 font-semibold">{activePart.title}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
