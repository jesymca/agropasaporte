'use client';

import React, { useState } from 'react';
import { Upload, Loader2, ImageIcon } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface LogoUploaderProps {
  currentUrl?: string | null;
  onUploaded: (url: string) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen inválido'));
      img.onload = () => {
        const maxSize = 400;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas no disponible'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function LogoUploader({ currentUrl, onUploaded }: LogoUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Selecciona un archivo de imagen válido (PNG, JPG, WEBP, SVG).', 'error');
      return;
    }

    setUploading(true);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, contentType: file.type }),
      });

      if (!res.ok) {
        throw new Error('Error solicitando autorización de subida');
      }

      const data = await res.json();

      if (data.mode === 'r2' && data.signedUrl) {
        const putRes = await fetch(data.signedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        if (!putRes.ok) throw new Error('Error subiendo archivo a Cloudflare R2');
        onUploaded(data.publicUrl);
        showToast('Logotipo subido exitosamente a Cloudflare R2.', 'success');
      } else {
        const dataUrl = await compressImageToDataUrl(file);
        onUploaded(dataUrl);
        showToast('Logotipo optimizado y cargado correctamente.', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir logotipo', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-stone-950/70 border border-stone-800">
      <div className="w-20 h-20 rounded-2xl bg-white p-1.5 flex items-center justify-center overflow-hidden shrink-0 border border-stone-700">
        {currentUrl ? (
          <img src={currentUrl} alt="Logo de Finca" className="w-full h-full object-contain" />
        ) : (
          <ImageIcon className="w-8 h-8 text-stone-400" />
        )}
      </div>
      <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
        <p className="text-xs font-semibold text-stone-200">
          Logotipo de Marca / Finca (Cloudflare R2 / Optimizado)
        </p>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-300 border border-stone-700 cursor-pointer transition">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>{uploading ? 'Subiendo...' : 'Seleccionar Logotipo'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}
