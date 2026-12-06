'use client';

import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, ExternalLink, X, Copy } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface QrCodeModalProps {
  open: boolean;
  codigoQr: string;
  nombreComercial?: string;
  onClose: () => void;
}

export function QrCodeModal({ open, codigoQr, nombreComercial, onClose }: QrCodeModalProps) {
  const { showToast } = useToast();
  const svgContainerRef = useRef<HTMLDivElement>(null);

  if (!open) return null;

  const baseUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const passportUrl = `${baseUrl}/p/${encodeURIComponent(codigoQr)}`;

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
    a.download = `QR-${codigoQr}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Código QR ${codigoQr}.svg descargado`, 'success');
  };

  const handleDownloadPng = () => {
    const svg = svgContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const img = new Image();
    const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 64, 64, 896, 896);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `QR-${codigoQr}.png`;
        a.click();
        showToast(`Código QR ${codigoQr}.png (1024x1024) descargado`, 'success');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div
      className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-3xl border border-amber-500/30 bg-stone-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Pasaporte Digital QR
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

        <div
          ref={svgContainerRef}
          className="mx-auto w-fit rounded-3xl bg-white p-5 shadow-xl border-4 border-amber-500/20"
        >
          <QRCodeSVG value={passportUrl} size={220} level="H" includeMargin />
        </div>

        <p className="text-center text-xs text-stone-400 break-all px-2">{passportUrl}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs transition"
          >
            <Download className="w-4 h-4" />
            Descargar PNG HD
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-xs border border-stone-700 transition"
          >
            <Download className="w-4 h-4" />
            Descargar SVG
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
            href={`/p/${encodeURIComponent(codigoQr)}`}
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
