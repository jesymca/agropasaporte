import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { after } from 'next/server';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { lotes, empresas, loteOrigenes, configuracionSistema, iotLecturas } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import {
  ShieldCheck,
  MapPin,
  Mountain,
  Droplets,
  Flame,
  Award,
  Sprout,
  Sparkles,
  ArrowDown,
  Globe,
  Mail,
  Phone,
  ArrowLeft,
  BadgeCheck,
  Layers,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { MazorcaCacaoSVG, GranoCafeSVG } from '@/components/BotanicalVectors';
import { InstitutionalFooter } from '@/components/InstitutionalFooter';
import { GpsReadOnlyMap } from '@/components/GpsReadOnlyMap';
import { VenezuelanFlagBadge } from '@/components/VenezuelanIdentity';
import { verifyPassportSignature } from '@/lib/crypto-passport';
import { recordVisit } from '@/lib/visit-logger';
import { logSecurityAuditEvent } from '@/lib/security-audit';
import { resolveEmpresaEudrFeature } from '@/lib/eudr';
import { IotTelemetryChart } from '@/components/IotTelemetryChart';
import { PassportInnovationsPanel } from '@/components/PassportInnovationsPanel';

export const dynamic = 'force-dynamic';

export default async function PasaporteDigitalPage({
  params,
  searchParams,
}: {
  params: Promise<{ codigoLote: string }>;
  searchParams: Promise<{ sig?: string; channel?: string }>;
}) {
  await ensureDatabaseReady();
  const [{ codigoLote }, { sig, channel }, reqHeaders] = await Promise.all([
    params,
    searchParams,
    headers(),
  ]);
  const decodedCodigo = decodeURIComponent(codigoLote);
  const hdrsSnapshot = new Headers(reqHeaders);
  after(async () => {
    try {
      await recordVisit({
        headers: hdrsSnapshot,
        ruta: `/p/${decodedCodigo}`,
        canal: channel === 'nfc' ? 'NFC' : sig ? 'QR' : 'WEB',
        codigoLote: decodedCodigo,
      });
    } catch {
      // No interrumpir renderizado
    }
  });

  const resultado = await db
    .select({
      lote: lotes,
      empresa: empresas,
    })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .where(eq(lotes.codigoQr, decodeURIComponent(codigoLote)))
    .limit(1);

  if (!resultado.length) return notFound();
  const { lote, empresa } = resultado[0];
  const isCacao = lote.rubro === 'CACAO';

  const [origenesRaw, config, iotReadings] = await Promise.all([
    db
      .select({
        origen: loteOrigenes,
        empresa: empresas,
      })
      .from(loteOrigenes)
      .innerJoin(empresas, eq(loteOrigenes.empresaId, empresas.id))
      .where(eq(loteOrigenes.loteId, lote.id))
      .orderBy(asc(loteOrigenes.orden)),
    db.query.configuracionSistema.findFirst({
      where: eq(configuracionSistema.id, 'global'),
    }),
    db
      .select()
      .from(iotLecturas)
      .where(eq(iotLecturas.loteId, lote.id))
      .orderBy(asc(iotLecturas.recordedAt)),
  ]);

  const eudrInfo = resolveEmpresaEudrFeature({
    coordenadasGps: empresa.coordenadasGps,
    areaHectareas: empresa.areaHectareas,
    eudrGeoJson: empresa.eudrGeoJson,
    eudrEstado: empresa.eudrEstado,
    eudrFechaCorte: empresa.eudrFechaCorte,
    nombreFinca: empresa.nombreFinca,
  });

  const origenes =
    origenesRaw.length > 0
      ? origenesRaw
      : [
          {
            origen: {
              id: 'single-default',
              loteId: lote.id,
              empresaId: empresa.id,
              porcentaje: 100,
              aporteSensorial: null,
              orden: 1,
            },
            empresa,
          },
        ];

  const isMultiOrigen = origenes.length >= 2;
  const barColors = [
    'bg-amber-400',
    'bg-emerald-400',
    'bg-yellow-300',
    'bg-orange-400',
  ];

  const hasQualitySeal = empresa.selloNorven || lote.certificadoNorven;
  const sealDisplayName =
    config?.nombreSello && !/norven/i.test(config.nombreSello)
      ? config.nombreSello
      : 'CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE';

  const cryptoVerification = verifyPassportSignature(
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
    sig
  );

  if (cryptoVerification.status === 'TAMPERED') {
    after(async () => {
      try {
        await logSecurityAuditEvent({
          headers: hdrsSnapshot,
          evento: 'LIVE_QR_TAMPERED_SCAN',
          categoria: 'ATAQUE_FALSIFICACION',
          severidad: 'CRITICAL',
          resultado: 'BLOQUEADO',
          origen: 'VERIFICADOR_QR',
          endpoint: `/p/${lote.codigoQr}?sig=${sig || ''}`,
          codigoLote: lote.codigoQr,
          payloadEnviado: { codigoQr: lote.codigoQr, sigProvided: sig || null, channel: channel || 'qr' },
          detalleDefensa:
            'Escaneo público con firma QR/NFC adulterada bloqueado con Alerta Roja Anti-Falsificación.',
        });
      } catch {
        // No bloquear render
      }
    });
  }

  const socialLinks = [
    { label: 'Sitio Web', value: empresa.sitioWeb, href: empresa.sitioWeb },
    {
      label: 'Instagram',
      value: empresa.instagram,
      href: empresa.instagram?.startsWith('http')
        ? empresa.instagram
        : empresa.instagram
          ? `https://instagram.com/${empresa.instagram.replace(/^@/, '')}`
          : null,
    },
    { label: 'Facebook', value: empresa.facebook, href: empresa.facebook?.startsWith('http') ? empresa.facebook : null },
    {
      label: 'X / Twitter',
      value: empresa.xTwitter,
      href: empresa.xTwitter?.startsWith('http')
        ? empresa.xTwitter
        : empresa.xTwitter
          ? `https://x.com/${empresa.xTwitter.replace(/^@/, '')}`
          : null,
    },
    { label: 'TikTok', value: empresa.tiktok, href: empresa.tiktok?.startsWith('http') ? empresa.tiktok : null },
    { label: 'LinkedIn', value: empresa.linkedin, href: empresa.linkedin?.startsWith('http') ? empresa.linkedin : null },
    { label: 'YouTube', value: empresa.youtube, href: empresa.youtube?.startsWith('http') ? empresa.youtube : null },
  ].filter((s) => Boolean(s.value));

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0806] text-stone-100 relative overflow-x-clip">
      {/* Barra superior de progreso Scroll-Driven */}
      <div className="fixed top-0 left-0 right-0 h-1.5 z-50 bg-stone-900/80 backdrop-blur">
        <div className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 scroll-progress-bar" />
      </div>

      {/* Elementos Botánicos Flotantes únicamente en márgenes laterales en pantallas medianas/grandes para no superponer texto */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 hidden md:block opacity-25">
        <div className="absolute top-24 -left-8 scroll-botanical-cacao">
          {isCacao ? <MazorcaCacaoSVG className="w-40 h-52" /> : <GranoCafeSVG className="w-28 h-36" />}
        </div>
        <div className="absolute top-1/2 -right-6 scroll-botanical-coffee">
          <GranoCafeSVG className="w-24 h-32" />
        </div>
        <div className="absolute bottom-24 left-4 scroll-botanical-cacao">
          {isCacao ? <GranoCafeSVG className="w-20 h-28" /> : <MazorcaCacaoSVG className="w-36 h-48" />}
        </div>
      </div>

      <main className="relative z-10 flex-1 w-full max-w-lg mx-auto px-4 pt-8 pb-16 space-y-7">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-400 hover:text-amber-300 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Inicio
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Estado: <span className="text-emerald-400">{lote.estadoEmision}</span>
          </span>
        </div>

        {/* HERO: Identidad de la Finca + Logo */}
        <section className="relative rounded-[2rem] p-6 sm:p-7 text-center border border-amber-500/30 bg-gradient-to-b from-amber-950/80 via-stone-900/95 to-stone-950 shadow-[0_0_60px_-15px_rgba(245,158,11,0.35)] space-y-4">
          <div className="flex flex-col items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] sm:text-xs font-semibold tracking-wide">
              <VenezuelanFlagBadge className="w-6 h-4" />
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {empresa.verificadaPorAdmin
                  ? 'ORIGEN CERTIFICADO • VENEZUELA EXPORTA'
                  : 'TRAZABILIDAD VERIFICADA • AGROPASAPORTE VE'}
              </span>
            </div>

            {hasQualitySeal && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[11px] font-extrabold tracking-wide">
                <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{sealDisplayName}</span>
              </div>
            )}
          </div>

          <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl bg-white p-2.5 shadow-2xl ring-4 ring-amber-500/20 flex items-center justify-center overflow-hidden">
            {empresa.logoUrl ? (
              <img
                src={empresa.logoUrl}
                alt={empresa.nombreComercial}
                className="w-full h-full object-contain"
              />
            ) : (
              <Sprout className="w-12 h-12 text-amber-800" />
            )}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-amber-200 via-white to-amber-300 bg-clip-text text-transparent break-words">
              {empresa.nombreComercial}
            </h1>
            <p className="text-amber-400 font-semibold text-sm sm:text-base">{empresa.nombreFinca}</p>
            <p className="text-[11px] text-stone-400">RIF: {empresa.rif}</p>
          </div>

          <div className="inline-block px-3 py-1.5 rounded-xl bg-stone-950/90 border border-stone-800 text-xs font-mono text-stone-300 break-all">
            PASAPORTE LOTE: <span className="text-amber-400 font-bold">{lote.codigoQr}</span>
          </div>

          {/* Verificación Criptográfica Post-Cuántica en Tiempo Real (ML-DSA-87 + SHA3-512) */}
          <div
            className={`rounded-2xl p-3.5 border text-left space-y-1.5 ${
              cryptoVerification.status === 'VERIFIED' || cryptoVerification.status === 'LEGACY_VERIFIED'
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-100'
                : cryptoVerification.status === 'TAMPERED'
                  ? 'bg-red-500/15 border-red-400/50 text-red-100'
                  : 'bg-stone-950/85 border-violet-500/35 text-stone-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5">
                {cryptoVerification.status === 'TAMPERED' ? (
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                {cryptoVerification.status === 'VERIFIED'
                  ? `FIRMA POST-CUÁNTICA VERIFICADA • ML-DSA-87${channel === 'nfc' ? ' (NFC)' : ''}`
                  : cryptoVerification.status === 'LEGACY_VERIFIED'
                    ? 'FIRMA VERIFICADA (COMPATIBLE) • SELLO ML-DSA-87 ACTIVO'
                    : cryptoVerification.status === 'TAMPERED'
                      ? 'ALERTA DE SEGURIDAD • FIRMA QR/NFC INVÁLIDA O ALTERADA'
                      : 'INTEGRIDAD SHA3-512 • CERTIFICADO ML-DSA-87'}
              </span>
            </div>
            <p className="text-[11px] font-mono opacity-90 break-all">
              SHA3-512: {cryptoVerification.proof.shortFingerprint} • {cryptoVerification.proof.nistLevel}
            </p>
            <p className="text-[11px] opacity-85 leading-snug">
              {cryptoVerification.status === 'VERIFIED'
                ? 'Autenticidad confirmada con criptografía resistente a computación cuántica (NIST FIPS 204 ML-DSA-87 + HMAC-SHA3-512 en tiempo constante).'
                : cryptoVerification.status === 'LEGACY_VERIFIED'
                  ? 'QR clásico válido verificado en tiempo constante y respaldado por certificado asimétrico ML-DSA-87.'
                  : cryptoVerification.status === 'TAMPERED'
                    ? 'La firma digital del código QR o etiqueta NFC no coincide con los registros oficiales. Este empaque podría haber sido alterado o falsificado.'
                    : 'Escanea el código QR o etiqueta NFC del empaque físico para validar el token post-cuántico anti-falsificación.'}
            </p>
          </div>

          {/* Barra de Composición: Origen Único (100%) vs Mezcla Multi-Origen */}
          <div className="rounded-2xl p-4 bg-stone-950/85 border border-stone-800 text-left space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                <Layers className="w-3.5 h-3.5" />
                {isMultiOrigen
                  ? `MEZCLA MULTI-ORIGEN (${origenes.length} FINCAS)`
                  : 'ORIGEN ÚNICO (100%)'}
              </span>
              <span className="text-[11px] font-mono text-stone-400">100% Trazable</span>
            </div>

            <div className="h-3 w-full rounded-full overflow-hidden bg-stone-800 flex">
              {origenes.map((item, idx) => (
                <div
                  key={item.origen.id}
                  style={{ width: `${item.origen.porcentaje}%` }}
                  className={`${barColors[idx % barColors.length]} h-full transition-all`}
                  title={`${item.empresa.nombreFinca}: ${item.origen.porcentaje}%`}
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-300">
              {origenes.map((item, idx) => (
                <span key={item.origen.id} className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${barColors[idx % barColors.length]}`}
                  />
                  <strong className="text-white">{item.origen.porcentaje}%</strong>{' '}
                  {item.empresa.nombreFinca}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-col items-center text-stone-400 text-xs animate-bounce">
            <span>Desliza para explorar el viaje del grano</span>
            <ArrowDown className="w-4 h-4 mt-1 text-amber-400" />
          </div>
        </section>

        {/* ETAPA 1: Terroir y Microclima (Origen Único o Capas Multi-Origen Scroll-Driven) */}
        <section className="scroll-reveal-card rounded-3xl p-5 sm:p-6 bg-stone-900/95 border border-stone-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
              {isMultiOrigen
                ? `01 • Terroir Multi-Origen (${origenes.length} Fincas)`
                : '01 • Terroir & Altitud (100%)'}
            </span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>

          {isMultiOrigen ? (
            <div className="space-y-3">
              {origenes.map((item, idx) => (
                <div
                  key={item.origen.id}
                  className="scroll-reveal-card rounded-2xl p-4 bg-stone-950/85 border border-stone-800/90 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      {item.empresa.logoUrl ? (
                        <img
                          src={item.empresa.logoUrl}
                          alt={item.empresa.nombreComercial}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Sprout className="w-6 h-6 text-amber-800" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <h3 className="font-bold text-sm text-white truncate">
                          {item.empresa.nombreFinca}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-black text-stone-950 ${
                            barColors[idx % barColors.length]
                          }`}
                        >
                          {item.origen.porcentaje}%
                        </span>
                      </div>
                      <p className="text-xs text-stone-400 truncate">
                        {item.empresa.nombreComercial}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-stone-300">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                      {item.empresa.municipio}, {item.empresa.estado}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Mountain className="w-3.5 h-3.5 text-emerald-400" />
                      {item.empresa.altitudMsnm} m.s.n.m.
                    </span>
                  </div>

                  {item.origen.aporteSensorial && (
                    <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl leading-relaxed">
                      <strong>Aporte al sabor final:</strong> {item.origen.aporteSensorial}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-stone-950/80 p-4 rounded-2xl border border-stone-800/80">
                  <div className="flex items-center gap-1.5 text-stone-400 text-xs mb-1">
                    <MapPin className="w-4 h-4 text-amber-400 shrink-0" /> Denominación
                  </div>
                  <p className="font-bold text-sm text-white break-words">
                    {empresa.municipio}, {empresa.estado}
                  </p>
                </div>
                <div className="bg-stone-950/80 p-4 rounded-2xl border border-stone-800/80">
                  <div className="flex items-center gap-1.5 text-stone-400 text-xs mb-1">
                    <Mountain className="w-4 h-4 text-emerald-400 shrink-0" /> Elevación
                  </div>
                  <p className="font-bold text-sm text-white">{empresa.altitudMsnm} m.s.n.m.</p>
                </div>
              </div>

              {empresa.coordenadasGps && (
                <GpsReadOnlyMap
                  coordenadasGps={empresa.coordenadasGps}
                  nombreFinca={`${empresa.nombreFinca} (EUDR ${eudrInfo.areaHectareas} ha)`}
                  polygonLatLng={eudrInfo.polygonRingLatLng}
                />
              )}

              {empresa.historiaFinca && (
                <p className="text-xs sm:text-sm leading-relaxed text-stone-300 bg-stone-950/50 p-3.5 rounded-xl border border-stone-800/60">
                  {empresa.historiaFinca}
                </p>
              )}
            </>
          )}
        </section>

        {/* ETAPA 2: Genética y Cosecha */}
        <section className="scroll-reveal-card rounded-3xl p-5 sm:p-6 bg-stone-900/95 border border-stone-800 shadow-xl space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
            02 • Genética &amp; Cosecha
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-white break-words">
            {isCacao ? 'Cacao Fino de Aroma' : 'Café de Especialidad'} — {lote.variedad}
          </h2>
          <div className="divide-y divide-stone-800 text-sm">
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-stone-400">Fecha de Cosecha</span>
              <span className="font-semibold text-stone-100">{lote.fechaCosecha}</span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-stone-400">Volumen Certificado</span>
              <span className="font-semibold text-stone-100">{lote.pesoKg} kg netos</span>
            </div>
          </div>
        </section>

        {/* ETAPA 3: Beneficio Post-Cosecha */}
        <section className="scroll-reveal-card rounded-3xl p-5 sm:p-6 bg-stone-900/95 border border-stone-800 shadow-xl space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
            <Flame className="w-4 h-4" /> 03 • Fermentación y Secado
          </span>
          <div className="space-y-3 text-sm">
            <div className="p-3.5 rounded-2xl bg-stone-950/80 border border-stone-800">
              <p className="text-xs text-stone-400 mb-0.5">Protocolo de Fermentación</p>
              <p className="font-medium text-stone-100 leading-snug">{lote.metodoFermentacion}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-stone-950/80 border border-stone-800">
              <p className="text-xs text-stone-400 mb-0.5">Curva de Secado</p>
              <p className="font-medium text-stone-100 leading-snug">{lote.metodoSecado}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 rounded-xl">
            <Droplets className="w-4 h-4 shrink-0" />
            <span>Humedad controlada de exportación: {lote.humedadFinal}%</span>
          </div>
          <IotTelemetryChart readings={iotReadings} />
        </section>

        {/* ETAPA 4: Perfil Sensorial */}
        <section className="scroll-reveal-card rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-amber-500/20 via-stone-900 to-stone-950 border border-amber-400/40 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
              <Award className="w-4 h-4" /> 04 • Perfil Sensorial
            </span>
            {lote.puntajeCata !== null && lote.puntajeCata !== undefined && (
              <span className="px-3 py-1 rounded-full bg-amber-400 text-stone-950 font-black text-xs shadow-lg shrink-0">
                {lote.puntajeCata} PTS
              </span>
            )}
          </div>

          <blockquote className="text-base sm:text-lg font-semibold text-white italic leading-snug">
            “{lote.notasCata}”
          </blockquote>

          {lote.notasMaestroTostador && (
            <p className="text-xs sm:text-sm text-amber-200/85 border-t border-amber-500/20 pt-3 leading-relaxed">
              <strong>Nota del Maestro:</strong> {lote.notasMaestroTostador}
            </p>
          )}

          {lote.notasIntegracionBlend && (
            <p className="text-xs sm:text-sm text-emerald-200/90 border-t border-amber-500/20 pt-3 leading-relaxed">
              <strong>Integración del Blend:</strong> {lote.notasIntegracionBlend}
            </p>
          )}
        </section>

        {/* ETAPA 5: Contacto Estratégico & Redes Sociales del Productor */}
        {(empresa.emailContacto || empresa.telefono || socialLinks.length > 0) && (
          <section className="scroll-reveal-card rounded-3xl p-5 sm:p-6 bg-stone-900/95 border border-stone-800 shadow-xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
              <Globe className="w-4 h-4" /> 05 • Contacto Directo &amp; Redes
            </span>

            <div className="space-y-2.5 text-xs sm:text-sm">
              {empresa.emailContacto && (
                <a
                  href={`mailto:${empresa.emailContacto}`}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-stone-950/80 border border-stone-800 hover:border-amber-500/40 transition break-all"
                >
                  <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-stone-200">{empresa.emailContacto}</span>
                </a>
              )}
              {empresa.telefono && (
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-stone-950/80 border border-stone-800">
                  <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-stone-200">{empresa.telefono}</span>
                </div>
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socialLinks.map((item) =>
                  item.href ? (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-stone-950 border border-stone-700 hover:border-amber-400 text-xs font-semibold text-amber-300 transition"
                    >
                      {item.label}: {item.value}
                    </a>
                  ) : (
                    <span
                      key={item.label}
                      className="px-3 py-1.5 rounded-xl bg-stone-950 border border-stone-800 text-xs font-semibold text-stone-300"
                    >
                      {item.label}: {item.value}
                    </span>
                  )
                )}
              </div>
            )}
          </section>
        )}

        {/* ETAPA 6: Seguridad Post-Cuántica, EUDR & Credencial Verificable W3C */}
        <PassportInnovationsPanel
          codigoQr={lote.codigoQr}
          pqcAlgorithm={cryptoVerification.proof.algorithm}
          nistLevel={cryptoVerification.proof.nistLevel}
          hashSha3_512={cryptoVerification.proof.hashSha3_512}
          publicKeyFingerprint={cryptoVerification.proof.pqcPublicKeyFingerprint}
          mlDsaSignaturePreview={cryptoVerification.proof.mlDsaSignaturePreview}
          mlDsaVerified={cryptoVerification.proof.mlDsaVerified}
          eudrStatus={eudrInfo.status}
          eudrAreaHa={eudrInfo.areaHectareas}
          eudrCutoffDate={eudrInfo.cutoffDate}
          channel={channel}
        />
      </main>

      <InstitutionalFooter />
    </div>
  );
}
