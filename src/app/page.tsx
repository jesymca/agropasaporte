import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { after } from 'next/server';
import { Navbar } from '@/components/Navbar';
import { InstitutionalFooter } from '@/components/InstitutionalFooter';
import { PassportSearchBox } from '@/components/PassportSearchBox';
import { AppleBotanicalShowcase } from '@/components/AppleBotanicalShowcase';
import { MazorcaCacaoSVG, GranoCafeSVG } from '@/components/BotanicalVectors';
import { VenezuelanFlagBadge, VenezuelanTricolorDivider } from '@/components/VenezuelanIdentity';
import { computePassportProof } from '@/lib/crypto-passport';
import { recordVisit } from '@/lib/visit-logger';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { lotes, empresas } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import {
  ShieldCheck,
  Sparkles,
  Award,
  QrCode,
  ArrowRight,
  Mountain,
  Globe,
  Sprout,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  await ensureDatabaseReady();
  const hdrsSnapshot = new Headers(await headers());
  after(async () => {
    try {
      await recordVisit({ headers: hdrsSnapshot, ruta: '/', canal: 'WEB' });
    } catch {
      // No interrumpir renderizado
    }
  });

  const recientes = await db
    .select({
      lote: lotes,
      empresa: empresas,
    })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .orderBy(desc(lotes.createdAt))
    .limit(8);

  const heroDemoCode = recientes[0]?.lote.codigoQr || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#120d0a] text-stone-100 relative overflow-x-clip">
      {/* Barra superior de progreso Scroll-Driven con el Tricolor Venezolano */}
      <div className="fixed top-0 left-0 right-0 h-1.5 z-50 bg-stone-900/70">
        <div className="h-full bg-gradient-to-r from-[#FFCC00] via-[#003893] to-[#CF142B] scroll-progress-bar" />
      </div>

      {/* Iluminación ambiental Tricolor Venezolano (CSS radial-gradient ligero, sin lag de blur en GPU) */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(620px 360px at 22% 8%, rgba(255,204,0,0.16), transparent 70%), radial-gradient(760px 420px at 50% 22%, rgba(0,56,147,0.24), transparent 72%), radial-gradient(620px 360px at 78% 14%, rgba(207,20,43,0.16), transparent 70%)',
        }}
      />

      <Navbar />

      {/* Elementos botánicos decorativos en bordes exteriores sin superponer texto */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 hidden xl:block opacity-25">
        <div className="absolute top-28 -left-10 scroll-botanical-cacao">
          <MazorcaCacaoSVG className="w-40 h-52" />
        </div>
        <div className="absolute top-1/2 -right-8 scroll-botanical-coffee">
          <GranoCafeSVG className="w-28 h-36" />
        </div>
      </div>

      <main className="relative z-10 flex-1">
        {/* HERO */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-12 text-center space-y-7">
          {/* Cinta superior del Tricolor Nacional con 8 estrellas */}
          <div className="flex flex-col items-center gap-3">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-stone-900/85 border border-amber-400/35 shadow-lg backdrop-blur-md">
              <VenezuelanFlagBadge className="w-9 h-6" />
              <span className="text-[11px] sm:text-xs font-extrabold tracking-wide text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFCC00] shrink-0" />
                INNOVA VENEZUELA 2026 • ORGULLO AGROTECH NACIONAL
              </span>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white p-2.5 shadow-[0_0_50px_-10px_rgba(245,158,11,0.45)] ring-4 ring-amber-500/20 flex items-center justify-center">
              <img src="/img/logo.png" alt="Logo AgroPasaporte VE" className="w-full h-full object-contain" />
            </div>
          </div>

          <div className="space-y-4 max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
              Trazabilidad Digital{' '}
              <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 bg-clip-text text-transparent">
                Del Grano a la Taza
              </span>
            </h1>
            <p className="text-sm sm:text-lg text-stone-300 leading-relaxed max-w-2xl mx-auto">
              Pasaportes digitales verificables por QR para el <strong>Cacao Fino de Aroma</strong> y{' '}
              <strong>Café de Especialidad</strong> de Venezuela. Respaldado por el sello{' '}
              <strong>CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE</strong>.
            </p>
          </div>

          <PassportSearchBox />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-extrabold text-sm shadow-lg shadow-amber-500/25 transition"
            >
              Registrar Finca / Emitir Pasaporte
              <ArrowRight className="w-4 h-4" />
            </Link>
            {heroDemoCode && (
              <Link
                href={`/p/${encodeURIComponent(heroDemoCode)}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-100 font-semibold text-sm transition"
              >
                <QrCode className="w-4 h-4 text-amber-400" />
                Ver Experiencia QR en Vivo
              </Link>
            )}
            <a
              href="#stage-cacao"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-stone-950/80 hover:bg-stone-900 border border-amber-500/30 text-amber-300 font-semibold text-sm transition"
            >
              <Sparkles className="w-4 h-4" />
              Explorar Anatomía Botánica
            </a>
            <Link
              href="/tecnologia"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-violet-950/60 hover:bg-violet-900/60 border border-violet-400/40 text-violet-200 font-semibold text-sm transition"
            >
              <ShieldCheck className="w-4 h-4 text-violet-300" />
              PQC • IoT • EUDR • W3C
            </Link>
          </div>
        </section>

        {/* SEPARADOR TRICOLOR 8 ESTRELLAS */}
        <VenezuelanTricolorDivider />

        {/* ESCENARIO APPLE-STYLE SCROLL-DRIVEN (MAZORCA DE CACAO Y RAMITA DE CAFÉ) */}
        <AppleBotanicalShowcase />

        {/* PILARES SCROLL-DRIVEN */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="scroll-reveal-card rounded-3xl p-6 bg-stone-900/85 border border-stone-800 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <QrCode className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-white">Pasaporte Post-Cuántico (ML-DSA-87) &amp; NFC</h2>
              <p className="text-sm text-stone-400 leading-relaxed">
                Cada pasaporte QR/NFC integra huella <strong>SHA3-512</strong>, firma{' '}
                <strong>NIST FIPS 204 ML-DSA-87</strong> y <strong>Credenciales Verificables W3C</strong> resistentes a computación cuántica.
              </p>
            </div>

            <div className="scroll-reveal-card rounded-3xl p-6 bg-stone-900/85 border border-stone-800 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-white">IoT Fermentación &amp; Cumplimiento EUDR</h2>
              <p className="text-sm text-stone-400 leading-relaxed">
                Telemetría de sensores <strong>LoRaWAN / ESP32</strong> sellada con SHA3-512, polígonos satelitales <strong>EUDR (UE 2023/1115)</strong> y certificación <strong>AGROPASAPORTE-VE</strong>.
              </p>
            </div>

            <div className="scroll-reveal-card rounded-3xl p-6 bg-stone-900/85 border border-stone-800 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-yellow-500/15 text-yellow-400 flex items-center justify-center">
                <Globe className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-white">Conexión Directa al Productor</h2>
              <p className="text-sm text-stone-400 leading-relaxed">
                Cada productor gestiona su identidad, correos comerciales, página web y redes sociales para
                conectar directamente con compradores y tostadores internacionales.
              </p>
            </div>
          </div>
        </section>

        {/* LOTES CERTIFICADOS RECIENTES */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-16 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Catálogo Verificado
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Pasaportes Digitales Recientes
              </h2>
            </div>
            <p className="text-xs text-stone-400">
              Haz clic en cualquier lote para explorar su pasaporte completo
            </p>
          </div>

          {recientes.length === 0 ? (
            <div className="rounded-3xl p-8 bg-stone-900/75 border border-emerald-500/30 text-center space-y-3">
              <Sprout className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-lg font-bold text-white">Plataforma Activa en Modo Producción</h3>
              <p className="text-xs sm:text-sm text-stone-300 max-w-xl mx-auto">
                Los datos de demostración fueron depurados. Registra tu finca o empresa venezolana para emitir el primer pasaporte digital oficial.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs transition"
              >
                Emitir Primer Pasaporte <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {recientes.map(({ lote, empresa }) => {
                const proof = computePassportProof(
                  {
                    codigoQr: lote.codigoQr,
                    empresaId: empresa.id,
                    rif: empresa.rif,
                    rubro: lote.rubro,
                    variedad: lote.variedad,
                    fechaCosecha: lote.fechaCosecha,
                    pesoKg: lote.pesoKg,
                    humedadFinal: lote.humedadFinal,
                    notasCata: lote.notasCata,
                  },
                  { includeAsymmetric: false }
                );
                return (
                <Link
                  key={lote.id}
                  href={`/p/${encodeURIComponent(lote.codigoQr)}?sig=${proof.signature}`}
                  className="group rounded-3xl p-5 bg-stone-900/85 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/50 transition flex flex-col sm:flex-row items-start sm:items-center gap-4"
                >
                  <div className="w-16 h-16 rounded-2xl bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow">
                    {empresa.logoUrl ? (
                      <img
                        src={empresa.logoUrl}
                        alt={empresa.nombreFinca}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Sprout className="w-8 h-8 text-amber-700" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {lote.rubro}
                      </span>
                      <span className="text-xs font-mono text-stone-400">{lote.codigoQr}</span>
                      {lote.puntajeCata && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/20 text-amber-200 border border-amber-400/30">
                          {lote.puntajeCata} PTS
                        </span>
                      )}
                      {(empresa.selloNorven || lote.certificadoNorven) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <ShieldCheck className="w-3 h-3" />
                          CALIDAD AGROPASAPORTE-VE
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition truncate">
                      {empresa.nombreFinca} — {lote.variedad}
                    </h3>
                    <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate">
                      <Mountain className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      {empresa.nombreComercial} • {empresa.municipio}, {empresa.estado} ({empresa.altitudMsnm} m.s.n.m.)
                    </p>
                  </div>

                  <ArrowRight className="w-5 h-5 text-stone-500 group-hover:text-amber-400 transition shrink-0 self-end sm:self-center" />
                </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <InstitutionalFooter />
    </div>
  );
}
