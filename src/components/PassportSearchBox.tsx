'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, QrCode } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

export function PassportSearchBox() {
  const [codigo, setCodigo] = useState('');
  const router = useRouter();
  const { showToast } = useToast();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = codigo.trim();
    if (!trimmed) {
      showToast('Ingresa un código de lote, por ejemplo VE-CACAO-2026-001', 'warning');
      return;
    }
    router.push(`/p/${encodeURIComponent(trimmed)}`);
  };

  return (
    <form onSubmit={handleSearch} className="w-full max-w-xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-stone-900/90 border border-amber-500/30 shadow-xl backdrop-blur-md">
        <div className="relative flex-1 flex items-center">
          <QrCode className="w-4 h-4 text-amber-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej: VE-CACAO-2026-001 o VE-CAFE-2026-001"
            className="w-full bg-transparent pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-stone-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition shrink-0"
        >
          <Search className="w-4 h-4" />
          Verificar Pasaporte
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-stone-400">
        <span>Pruebas rápidas:</span>
        <button
          type="button"
          onClick={() => router.push('/p/VE-CACAO-2026-001')}
          className="px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-700 hover:border-amber-500/50 text-amber-300 font-mono transition"
        >
          VE-CACAO-2026-001
        </button>
        <button
          type="button"
          onClick={() => router.push('/p/VE-CAFE-2026-001')}
          className="px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-700 hover:border-amber-500/50 text-amber-300 font-mono transition"
        >
          VE-CAFE-2026-001
        </button>
        <button
          type="button"
          onClick={() => router.push('/p/VE-BLEND-2026-001')}
          className="px-2.5 py-1 rounded-lg bg-stone-900 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 font-mono transition"
        >
          VE-BLEND-2026-001 (Blend)
        </button>
      </div>
    </form>
  );
}
