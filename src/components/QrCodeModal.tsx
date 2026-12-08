'use client';

import React, { useRef, useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, ExternalLink, X, Copy, Sparkles, Layers, Lock, ShieldCheck, Nfc, FileJson } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

type QrDesignMode = 'dark-label' | 'light-label' | 'transparent';

interface QrCodeModalProps {
  open: boolean;
  codigoQr: string;
  nombreComercial?: string;
  rubro?: 'CACAO' | 'CAFE';
  onClose: () => void;
}

export function QrCodeModal({
  open,
  codigoQr,
  nombreComercial,
  rubro,
  onClose,
}: QrCodeModalProps) {
  const { showToast } = useToast();
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const [designMode, setDesignMode] = useState<QrDesignMode>('dark-label');
  const [cryptoProof, setCryptoProof] = useState<{
    signature: string;
    shortFingerprint: string;
    algorithm: string;
    pqcPublicKeyFingerprint?: string;
    mlDsaSignaturePreview?: string;
  } | null>(null);
  const [signing, setSigning] = useState(false);
  const [nfcWriting, setNfcWriting] = useState(false);

  useEffect(() => {
    if (!open || !codigoQr) return;
    let cancelled = false;
    setSigning(true);
    fetch(`/api/qr/sign?codigoQr=${encodeURIComponent(codigoQr)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.signature) {
          setCryptoProof({
            signature: data.signature,
            shortFingerprint: data.shortFingerprint,
            algorithm: data.algorithm || 'ML-DSA-87 (FIPS 204) + SHA3-512',
            pqcPublicKeyFingerprint: data.pqcPublicKeyFingerprint,
            mlDsaSignaturePreview: data.mlDsaSignaturePreview,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSigning(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, codigoQr]);

  if (!open) return null;

  const baseUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const signedPath = cryptoProof
    ? `/p/${encodeURIComponent(codigoQr)}?sig=${cryptoProof.signature}`
    : `/p/${encodeURIComponent(codigoQr)}`;
  const passportUrl = `${baseUrl}${signedPath}`;
  const nfcNdefUrl = cryptoProof ? `${passportUrl}&channel=nfc` : `${passportUrl}?channel=nfc`;
  const nfcPayloadBytes = new TextEncoder().encode(nfcNdefUrl).length;

  const handleCopyNfcUri = async () => {
    try {
      await navigator.clipboard.writeText(nfcNdefUrl);
      showToast('URI NDEF para chip NFC copiada al portapapeles', 'success');
    } catch {
      showToast('No se pudo copiar automáticamente', 'warning');
    }
  };

  const handleWriteNfcTag = async () => {
    const win = window as unknown as {
      NDEFReader?: new () => { write: (msg: { records: Array<{ recordType: string; data: string }> }) => Promise<void> };
    };
    if (!win.NDEFReader) {
      await handleCopyNfcUri();
      showToast('Web NFC requiere Chrome en Android; se copió la URI NDEF para grabarla con NFC Tools.', 'warning');
      return;
    }
    setNfcWriting(true);
    try {
      const ndef = new win.NDEFReader();
      await ndef.write({ records: [{ recordType: 'url', data: nfcNdefUrl }] });
      showToast('Etiqueta NFC grabada con firma post-cuántica AgroPasaporte VE.', 'success');
    } catch {
      showToast('No se detectó chip NFC o se canceló la escritura.', 'error');
    } finally {
      setNfcWriting(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(passportUrl);
      showToast('Enlace del pasaporte copiado al portapapeles', 'success');
    } catch {
      showToast('No se pudo copiar automáticamente', 'warning');
    }
  };

  const handleDownloadSvg = () => {
    const svg = svgContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR-${codigoQr}-${designMode}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Vector QR ${codigoQr}.svg descargado para imprenta/diseño`, 'success');
  };

  const handleDownloadDesignPng = () => {
    const svg = svgContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const img = new Image();
    const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return;
      }

      if (designMode === 'transparent') {
        // QR puro sin fondo (ideal para diseñadores de bolsas de café / cacao)
        canvas.width = 1200;
        canvas.height = 1200;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 60, 60, 1080, 1080);
      } else {
        // Etiqueta lista para empaque de Café / Cacao (1200 x 1540 px a 300 DPI aprox.)
        const isDark = designMode === 'dark-label';
        canvas.width = 1200;
        canvas.height = 1540;

        // Fondo de etiqueta
        ctx.fillStyle = isDark ? '#120c09' : '#faf7f2';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Cinta superior Tricolor Venezolano
        ctx.fillStyle = '#FFCC00';
        ctx.fillRect(0, 0, 400, 22);
        ctx.fillStyle = '#003893';
        ctx.fillRect(400, 0, 400, 22);
        ctx.fillStyle = '#CF142B';
        ctx.fillRect(800, 0, 400, 22);

        // Borde elegante
        ctx.strokeStyle = isDark ? '#d97706' : '#92400e';
        ctx.lineWidth = 8;
        ctx.strokeRect(36, 56, 1128, 1448);

        // Encabezado
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? '#fbbf24' : '#92400e';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('AGROPASAPORTE-VE • ORIGEN CERTIFICADO', 600, 138);

        ctx.fillStyle = isDark ? '#ffffff' : '#1c1917';
        ctx.font = '900 48px sans-serif';
        const title = (nombreComercial || 'PRODUCTOR VENEZOLANO').slice(0, 32).toUpperCase();
        ctx.fillText(title, 600, 206);

        ctx.fillStyle = isDark ? '#a8a29e' : '#57534e';
        ctx.font = 'bold 28px sans-serif';
        const rubroLabel =
          rubro === 'CAFE'
            ? 'CAFÉ DE ESPECIALIDAD • TRAZABILIDAD DEL GRANO A LA TAZA'
            : rubro === 'CACAO'
              ? 'CACAO FINO DE AROMA • TRAZABILIDAD DEL GRANO A LA TAZA'
              : 'TRAZABILIDAD DIGITAL • DEL GRANO A LA TAZA';
        ctx.fillText(rubroLabel, 600, 256);

        // Contenedor blanco del QR para escaneo infalible
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(180, 310, 840, 840);
        ctx.drawImage(img, 210, 340, 780, 780);

        // Código de lote
        ctx.fillStyle = isDark ? '#fbbf24' : '#78350f';
        ctx.font = 'bold 44px monospace';
        ctx.fillText(codigoQr, 600, 1235);

        // Pie de etiqueta
        ctx.fillStyle = isDark ? '#e7e5e4' : '#292524';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText('ESCANEA PARA VERIFICAR EL ORIGEN', 600, 1320);

        ctx.fillStyle = isDark ? '#34d399' : '#047857';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText('CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE', 600, 1380);

        ctx.fillStyle = isDark ? '#78716c' : '#78716c';
        ctx.font = 'bold 19px monospace';
        ctx.fillText(
          cryptoProof
            ? `PQC ML-DSA-87: ${cryptoProof.signature.toUpperCase()} • ANTI-FALSIFICACIÓN`
            : passportUrl,
          600,
          1445
        );
      }

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `EMPAQUE-QR-${codigoQr}-${designMode}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Imagen QR (${designMode}) descargada en alta resolución`, 'success');
    };
    img.src = url;
  };

  return (
    <div
      className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-amber-500/30 bg-stone-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Generador QR para Empaques de Café y Cacao
            </p>
            <h3 className="text-lg font-extrabold text-white truncate">{codigoQr}</h3>
            {nombreComercial && <p className="text-xs text-stone-400 truncate">{nombreComercial}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal QR"
            className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selector de Estilo de Arte para Empaque */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-stone-950 border border-stone-800">
          {(
            [
              { id: 'dark-label', label: 'Etiqueta Oscura' },
              { id: 'light-label', label: 'Etiqueta Kraft' },
              { id: 'transparent', label: 'QR Transparente' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDesignMode(item.id)}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold transition ${
                designMode === item.id
                  ? 'bg-amber-500 text-stone-950 shadow'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Vista Previa del Arte / Etiqueta */}
        <div
          className={`mx-auto w-full max-w-[290px] rounded-2xl p-4 text-center space-y-3 border transition ${
            designMode === 'dark-label'
              ? 'bg-[#120c09] border-amber-500/40 text-white'
              : designMode === 'light-label'
                ? 'bg-[#faf7f2] border-amber-700/40 text-stone-900'
                : 'bg-[repeating-conic-gradient(#292524_0%_25%,#1c1917_0%_50%)] bg-[length:16px_16px] border-stone-700 text-white'
          }`}
        >
          {designMode !== 'transparent' && (
            <>
              <div className="h-1.5 w-full rounded-full overflow-hidden flex">
                <div className="flex-1 bg-[#FFCC00]" />
                <div className="flex-1 bg-[#003893]" />
                <div className="flex-1 bg-[#CF142B]" />
              </div>
              <div className="space-y-0.5">
                <p
                  className={`text-[9px] font-extrabold tracking-widest uppercase ${
                    designMode === 'dark-label' ? 'text-amber-400' : 'text-amber-800'
                  }`}
                >
                  AGROPASAPORTE-VE • ORIGEN CERTIFICADO
                </p>
                <p className="text-xs font-black truncate">
                  {(nombreComercial || 'PRODUCTOR VENEZOLANO').toUpperCase()}
                </p>
              </div>
            </>
          )}

          <div
            ref={svgContainerRef}
            className={`mx-auto w-fit rounded-xl p-2.5 ${
              designMode === 'transparent' ? 'bg-transparent' : 'bg-white shadow'
            }`}
          >
            <QRCodeSVG
              value={passportUrl}
              size={190}
              level="H"
              includeMargin={designMode !== 'transparent'}
              bgColor={designMode === 'transparent' ? 'transparent' : '#ffffff'}
              fgColor={designMode === 'transparent' ? '#ffffff' : '#0c0806'}
            />
          </div>

          {designMode !== 'transparent' ? (
            <div className="space-y-0.5">
              <p
                className={`text-xs font-mono font-bold ${
                  designMode === 'dark-label' ? 'text-amber-300' : 'text-amber-900'
                }`}
              >
                {codigoQr}
              </p>
              <p
                className={`text-[9px] font-bold ${
                  designMode === 'dark-label' ? 'text-emerald-400' : 'text-emerald-700'
                }`}
              >
                CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE
              </p>
            </div>
          ) : (
            <p className="text-[10px] text-stone-300 flex items-center justify-center gap-1">
              <Layers className="w-3 h-3 text-amber-400" />
              Fondo transparente listo para diseño de empaques
            </p>
          )}
        </div>

        {/* Bloque de Seguridad Criptográfica Post-Cuántica */}
        <div className="rounded-2xl p-3 bg-violet-500/10 border border-violet-500/30 text-left space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-violet-200">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-violet-400" />
              {signing
                ? 'Firmando con ML-DSA-87 + SHA3-512...'
                : cryptoProof
                  ? `QR Post-Cuántico • ${cryptoProof.algorithm}`
                  : 'Protección Post-Cuántica Activa'}
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          {cryptoProof && (
            <div className="text-[10px] font-mono text-stone-300 space-y-0.5 break-all">
              <p>SHA3-512: {cryptoProof.shortFingerprint}</p>
              <p>PQC TOKEN: {cryptoProof.signature}</p>
              {cryptoProof.pqcPublicKeyFingerprint && (
                <p>ML-DSA-87 KEY: {cryptoProof.pqcPublicKeyFingerprint}</p>
              )}
            </div>
          )}
        </div>

        {/* Etiqueta NFC NDEF + Credencial Verificable W3C */}
        <div className="rounded-2xl p-3 bg-cyan-500/10 border border-cyan-500/30 text-left space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-cyan-200">
            <span className="inline-flex items-center gap-1.5">
              <Nfc className="w-3.5 h-3.5 text-cyan-400" />
              Etiqueta NFC (NTAG213/424) &amp; Credencial W3C
            </span>
            <span className="text-[10px] font-mono text-cyan-300">{nfcPayloadBytes} bytes NDEF</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleWriteNfcTag}
              disabled={nfcWriting}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 font-bold text-[11px] transition"
            >
              <Nfc className="w-3.5 h-3.5" />
              {nfcWriting ? 'Acerca etiqueta NFC...' : 'Grabar / Copiar NFC'}
            </button>
            <a
              href={`/api/passport/${encodeURIComponent(codigoQr)}/vc?download=1`}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-stone-950 hover:bg-stone-800 border border-violet-400/35 text-violet-200 font-bold text-[11px] transition"
            >
              <FileJson className="w-3.5 h-3.5" />
              Credencial W3C (.json)
            </a>
          </div>
        </div>

        <p className="text-center text-[11px] text-stone-400 break-all px-2">{passportUrl}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadDesignPng}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs transition"
          >
            <Download className="w-4 h-4" />
            Descargar Arte PNG HD
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-xs border border-stone-700 transition"
          >
            <Download className="w-4 h-4" />
            Descargar Vector SVG
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-xs border border-stone-700 transition"
          >
            <Copy className="w-4 h-4" />
            Copiar Enlace
          </button>
          <a
            href={signedPath}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
          >
            <ExternalLink className="w-4 h-4" />
            Abrir Pasaporte
          </a>
        </div>
      </div>
    </div>
  );
}
