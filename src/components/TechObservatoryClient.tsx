'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Cpu,
  TreePine,
  Nfc,
  FileJson,
  Download,
  Lock,
  Play,
  Loader2,
  CheckCircle2,
  ArrowRight,
  Satellite,
  KeyRound,
} from 'lucide-react';

interface PqcBundleSummary {
  did: string;
  institution: string;
  nistStandards: string[];
  securityLevel: string;
  signatureSuite: {
    id: string;
    algorithm: string;
    fips: string;
    context: string;
    publicKeyBytes: number;
    signatureBytes: number;
    fingerprintSha3_256: string;
  };
  keyEncapsulationSuite: {
    id: string;
    algorithm: string;
    fips: string;
    publicKeyBytes: number;
    ciphertextBytes: number;
    sharedSecretBytes: number;
    fingerprintSha3_256: string;
  };
}

export function TechObservatoryClient({ pqcBundle }: { pqcBundle: PqcBundleSummary }) {
  const [testInput, setTestInput] = useState('VE-CACAO-2026-001|Criollo Porcelana|Patanemo');
  const [runningPqc, setRunningPqc] = useState(false);
  const [pqcResult, setPqcResult] = useState<{
    mlDsa87: {
      algorithm: string;
      securityLevel: string;
      digestSha3_512: string;
      publicKeyFingerprint: string;
      signatureBytes: number;
      signaturePreview: string;
      verified: boolean;
    };
    mlKem1024: {
      algorithm: string;
      kemFingerprint: string;
      ciphertextBytes: number;
      sharedSecretBits: number;
      sharedSecretFingerprint: string;
      decapsulationMatch: boolean;
    };
  } | null>(null);

  const handleRunPqcTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunningPqc(true);
    try {
      const res = await fetch('/api/pqc/public-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: testInput }),
      });
      const data = await res.json();
      if (data?.ok) {
        setPqcResult({ mlDsa87: data.mlDsa87, mlKem1024: data.mlKem1024 });
      }
    } finally {
      setRunningPqc(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Encabezado */}
      <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-violet-950/60 via-stone-900 to-stone-950 border border-violet-500/35 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-bold">
          <Lock className="w-3.5 h-3.5" />
          ARQUITECTURA DE PRÓXIMA GENERACIÓN • AGROPASAPORTE VE
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
          Observatorio Tecnológico:{' '}
          <span className="bg-gradient-to-r from-violet-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
            Criptografía Post-Cuántica, IoT, EUDR &amp; Credenciales W3C
          </span>
        </h1>
        <p className="text-sm sm:text-base text-stone-300 max-w-3xl leading-relaxed">
          AgroPasaporte VE integra estándares criptográficos resistentes a computación cuántica (NIST FIPS 204 / 203 / 202), ingesta de sensores IoT para beneficio post-cosecha, georreferenciación satelital para el Reglamento Europeo de Deforestación Cero (EUDR) y credenciales verificables W3C listas para chips NFC.
        </p>
      </section>

      {/* Pilar 1: Prueba en Vivo Post-Cuántica */}
      <section className="rounded-3xl p-6 bg-stone-900/90 border border-violet-500/35 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-violet-300 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4" />
              01 • Criptografía Post-Cuántica Híbrida (Activa)
            </span>
            <h2 className="text-xl font-extrabold text-white mt-1">
              NIST FIPS 204 (ML-DSA-87) + FIPS 203 (ML-KEM-1024) + SHA3-512
            </h2>
          </div>
          <a
            href="/api/pqc/public-key"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-950 hover:bg-stone-800 border border-violet-400/40 text-xs font-bold text-violet-200 shrink-0"
          >
            <FileJson className="w-4 h-4" />
            Ver Llave Pública DID / PQC
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 space-y-1">
            <p className="text-stone-400 font-semibold">Firma Digital Asimétrica</p>
            <p className="text-sm font-black text-violet-300">{pqcBundle.signatureSuite.algorithm}</p>
            <p className="font-mono text-[11px] text-stone-400">
              PK: {pqcBundle.signatureSuite.publicKeyBytes}B • Sig: {pqcBundle.signatureSuite.signatureBytes}B
            </p>
            <p className="font-mono text-[10px] text-emerald-300 truncate">
              FP: {pqcBundle.signatureSuite.fingerprintSha3_256}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 space-y-1">
            <p className="text-stone-400 font-semibold">Encapsulación de Claves</p>
            <p className="text-sm font-black text-cyan-300">{pqcBundle.keyEncapsulationSuite.algorithm}</p>
            <p className="font-mono text-[11px] text-stone-400">
              PK: {pqcBundle.keyEncapsulationSuite.publicKeyBytes}B • CT: {pqcBundle.keyEncapsulationSuite.ciphertextBytes}B
            </p>
            <p className="font-mono text-[10px] text-emerald-300 truncate">
              FP: {pqcBundle.keyEncapsulationSuite.fingerprintSha3_256}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 space-y-1">
            <p className="text-stone-400 font-semibold">Token QR / NFC Compacto</p>
            <p className="text-sm font-black text-amber-300">pq1.&lt;HMAC-SHA3-512&gt;</p>
            <p className="text-[11px] text-stone-400">
              Retrocompatible con firmas HMAC-SHA256 heredadas y apto para NTAG213 (144B).
            </p>
          </div>
        </div>

        <form onSubmit={handleRunPqcTest} className="rounded-2xl p-4 bg-stone-950/90 border border-stone-800 space-y-3">
          <label className="block text-xs font-bold text-stone-200">
            Prueba en vivo contra el nodo criptográfico institucional:
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              className="flex-1 rounded-xl bg-stone-900 border border-stone-700 px-3.5 py-2.5 text-xs font-mono text-white"
              placeholder="Texto o carga útil del lote a firmar..."
            />
            <button
              type="submit"
              disabled={runningPqc}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-stone-950 font-extrabold text-xs transition shrink-0"
            >
              {runningPqc ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Firmar ML-DSA-87 + Intercambiar ML-KEM-1024
            </button>
          </div>

          {pqcResult && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-[11px] font-mono">
              <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-1">
                <p className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {pqcResult.mlDsa87.algorithm} — Verificado: {String(pqcResult.mlDsa87.verified)}
                </p>
                <p className="text-stone-300 break-all">SHA3-512: {pqcResult.mlDsa87.digestSha3_512.slice(0, 48)}…</p>
                <p className="text-stone-400 break-all">Firma ({pqcResult.mlDsa87.signatureBytes}B): {pqcResult.mlDsa87.signaturePreview}</p>
              </div>
              <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 space-y-1">
                <p className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {pqcResult.mlKem1024.algorithm} — Match: {String(pqcResult.mlKem1024.decapsulationMatch)}
                </p>
                <p className="text-stone-300">
                  Ciphertext: {pqcResult.mlKem1024.ciphertextBytes}B • Secreto Compartido: {pqcResult.mlKem1024.sharedSecretBits}-bit
                </p>
                <p className="text-stone-400">Secret FP: {pqcResult.mlKem1024.sharedSecretFingerprint}</p>
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Pilares 2, 3 y 4 */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* IoT */}
        <div className="rounded-3xl p-6 bg-stone-900/90 border border-cyan-500/30 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              02 • Telemetría IoT
            </p>
            <h3 className="text-lg font-extrabold text-white">
              Sensores de Fermentación y Secado
            </h3>
            <p className="text-xs text-stone-300 leading-relaxed">
              Endpoint <code className="text-cyan-300">/api/iot/telemetry</code> listo para pasarelas <strong>ESP32, MQTT-HTTP y LoRaWAN (The Things Network)</strong>. Registra temperatura de masa, pH y humedad de grano con sello de integridad <code className="text-cyan-300">SHA3-512</code> en cada lectura y gráfica térmica en el pasaporte.
            </p>
          </div>
          <Link
            href="/p/VE-CACAO-2026-001"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300 hover:underline"
          >
            Ver curva IoT en pasaporte demo <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* EUDR */}
        <div className="rounded-3xl p-6 bg-stone-900/90 border border-emerald-500/30 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Satellite className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              03 • Normativa UE 2023/1115
            </p>
            <h3 className="text-lg font-extrabold text-white">
              Cumplimiento EUDR (Deforestación Cero)
            </h3>
            <p className="text-xs text-stone-300 leading-relaxed">
              Genera y renderiza el polígono geodésico <strong>GeoJSON RFC 7946</strong> de cada parcela sobre imagen satelital (requerido para fincas ≥ 4 ha), verifica la fecha de corte <strong>31-12-2020</strong> y emite la Declaración de Debida Diligencia (<strong>DDS</strong>) firmada con ML-DSA-87.
            </p>
          </div>
          <a
            href="/api/eudr/dds?codigoQr=VE-CACAO-2026-001&download=1"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:underline"
          >
            <Download className="w-3.5 h-3.5" /> Descargar DDS EUDR (.geojson)
          </a>
        </div>

        {/* NFC & VC */}
        <div className="rounded-3xl p-6 bg-stone-900/90 border border-amber-500/30 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Nfc className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              04 • NFC &amp; Identidad Descentralizada
            </p>
            <h3 className="text-lg font-extrabold text-white">
              Etiquetas NFC + Credenciales W3C
            </h3>
            <p className="text-xs text-stone-300 leading-relaxed">
              Grabación directa <strong>Web NFC (NDEF)</strong> en empaques gourmet con chips NTAG213/NTAG424 y emisión de <strong>Credenciales Verificables W3C v2.0</strong> (<code className="text-amber-300">DataIntegrityProof</code> con suite <code className="text-amber-300">mldsa87-sha3-512-2026</code>) verificables por aduanas y compradores internacionales.
            </p>
          </div>
          <a
            href="/api/passport/VE-CACAO-2026-001/vc?download=1"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:underline"
          >
            <TreePine className="w-3.5 h-3.5" /> Descargar Credencial W3C (.vc.json)
          </a>
        </div>
      </section>
    </div>
  );
}
