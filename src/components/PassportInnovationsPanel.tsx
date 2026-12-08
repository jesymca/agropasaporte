'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Cpu,
  Download,
  FileJson,
  TreePine,
  Nfc,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface PassportInnovationsPanelProps {
  codigoQr: string;
  pqcAlgorithm: string;
  nistLevel: string;
  hashSha3_512: string;
  publicKeyFingerprint: string;
  mlDsaSignaturePreview?: string;
  mlDsaVerified?: boolean;
  eudrStatus: string;
  eudrAreaHa: number;
  eudrCutoffDate: string;
  channel?: string;
}

export function PassportInnovationsPanel({
  codigoQr,
  pqcAlgorithm,
  nistLevel,
  hashSha3_512,
  publicKeyFingerprint,
  mlDsaSignaturePreview,
  mlDsaVerified,
  eudrStatus,
  eudrAreaHa,
  eudrCutoffDate,
  channel,
}: PassportInnovationsPanelProps) {
  const [pqcLiveResult, setPqcLiveResult] = useState<string | null>(null);
  const [checkingPqc, setCheckingPqc] = useState(false);

  const handleVerifyLiveNode = async () => {
    setCheckingPqc(true);
    try {
      const res = await fetch('/api/pqc/public-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: `${codigoQr}:${hashSha3_512}` }),
      });
      const data = await res.json();
      if (data?.ok) {
        setPqcLiveResult(
          `ML-DSA-87 OK (${data.mlDsa87.signatureBytes}B) • ML-KEM-1024 (${data.mlKem1024.sharedSecretBits}-bit OK)`
        );
      } else {
        setPqcLiveResult('No se pudo validar en el nodo PQC');
      }
    } catch {
      setPqcLiveResult('Error conectando con nodo PQC');
    } finally {
      setCheckingPqc(false);
    }
  };

  return (
    <section className="scroll-reveal-card rounded-3xl p-5 sm:p-6 bg-stone-900/95 border border-violet-500/35 shadow-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-widest text-violet-300 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-violet-400" />
          06 • Seguridad Post-Cuántica, EUDR &amp; Credencial W3C
        </span>
        {channel === 'nfc' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-bold text-cyan-200">
            <Nfc className="w-3 h-3" /> Leído vía Etiqueta NFC
          </span>
        )}
      </div>

      {/* Bloque Post-Cuántico */}
      <div className="rounded-2xl p-3.5 bg-stone-950/90 border border-violet-500/25 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-violet-200">{pqcAlgorithm}</span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
            {mlDsaVerified ? 'ML-DSA-87 VERIFICADO' : nistLevel}
          </span>
        </div>
        <div className="font-mono text-[10px] text-stone-400 space-y-1 break-all">
          <p>Seguridad: {nistLevel}</p>
          <p>Llave Pública ML-DSA-87: {publicKeyFingerprint}</p>
          <p>SHA3-512: {hashSha3_512.slice(0, 32).toUpperCase()}…</p>
          {mlDsaSignaturePreview && <p>Firma FIPS 204: {mlDsaSignaturePreview}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleVerifyLiveNode}
            disabled={checkingPqc}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600/30 hover:bg-violet-600/45 border border-violet-400/40 text-violet-100 text-[11px] font-bold transition"
          >
            {checkingPqc ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
            Verificar en Nodo PQC (ML-DSA-87 + ML-KEM-1024)
          </button>
          {pqcLiveResult && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {pqcLiveResult}
            </span>
          )}
        </div>
      </div>

      {/* Bloque EUDR */}
      <div className="rounded-2xl p-3.5 bg-emerald-950/35 border border-emerald-500/30 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
            <TreePine className="w-4 h-4" />
            Cumplimiento EUDR • Deforestación Cero (UE 2023/1115)
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[10px] font-bold">
            {eudrStatus.replaceAll('_', ' ')}
          </span>
        </div>
        <p className="text-[11px] text-stone-300">
          Parcela georreferenciada de <strong>{eudrAreaHa} ha</strong> (polígono GeoJSON RFC 7946 activo) sin pérdida de cobertura arbórea posterior a la fecha de corte <strong>{eudrCutoffDate}</strong>.
        </p>
      </div>

      {/* Descargas EUDR & W3C VC */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <a
          href={`/api/passport/${encodeURIComponent(codigoQr)}/vc?download=1`}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-violet-400/35 text-violet-200 text-xs font-bold transition"
        >
          <FileJson className="w-4 h-4 text-violet-400 shrink-0" />
          Credencial W3C (.vc.json)
        </a>
        <a
          href={`/api/eudr/dds?codigoQr=${encodeURIComponent(codigoQr)}&download=1`}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-emerald-400/35 text-emerald-200 text-xs font-bold transition"
        >
          <Download className="w-4 h-4 text-emerald-400 shrink-0" />
          Declaración EUDR (.geojson)
        </a>
      </div>
    </section>
  );
}
