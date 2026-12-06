'use client';

import React from 'react';
import { Plus, Trash2, Layers, Sprout } from 'lucide-react';

export interface OrigenRow {
  empresaId: string;
  porcentaje: number;
  aporteSensorial: string;
}

interface EmpresaOption {
  id: string;
  nombreComercial: string;
  nombreFinca: string;
  altitudMsnm: number;
}

interface LoteOrigenesSelectorProps {
  empresas: EmpresaOption[];
  mode: 'single' | 'blend';
  onModeChange: (mode: 'single' | 'blend') => void;
  origenes: OrigenRow[];
  onOrigenesChange: (rows: OrigenRow[]) => void;
  notasIntegracionBlend: string;
  onNotasIntegracionChange: (val: string) => void;
}

export function LoteOrigenesSelector({
  empresas,
  mode,
  onModeChange,
  origenes,
  onOrigenesChange,
  notasIntegracionBlend,
  onNotasIntegracionChange,
}: LoteOrigenesSelectorProps) {
  const totalPorcentaje = origenes.reduce((acc, r) => acc + (Number(r.porcentaje) || 0), 0);
  const isSumValid = Math.abs(totalPorcentaje - 100) <= 0.01;

  const handleAddRow = () => {
    const usedIds = new Set(origenes.map((o) => o.empresaId));
    const nextEmpresa = empresas.find((e) => !usedIds.has(e.id)) || empresas[0];
    const remaining = Math.max(0, Number((100 - totalPorcentaje).toFixed(1)));
    onOrigenesChange([
      ...origenes,
      {
        empresaId: nextEmpresa?.id || '',
        porcentaje: remaining > 0 ? remaining : 20,
        aporteSensorial: '',
      },
    ]);
  };

  const handleRemoveRow = (idx: number) => {
    if (origenes.length <= 2) return;
    onOrigenesChange(origenes.filter((_, i) => i !== idx));
  };

  const handleUpdateRow = (idx: number, patch: Partial<OrigenRow>) => {
    onOrigenesChange(origenes.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  return (
    <div className="rounded-2xl p-4 bg-stone-950/70 border border-stone-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
          Composición de Origen
        </span>
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-900 border border-stone-800">
          <button
            type="button"
            onClick={() => onModeChange('single')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === 'single'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            <Sprout className="w-3.5 h-3.5" />
            Una sola finca (100%)
          </button>
          <button
            type="button"
            disabled={empresas.length < 2}
            onClick={() => onModeChange('blend')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition disabled:opacity-40 ${
              mode === 'blend'
                ? 'bg-emerald-500 text-stone-950'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Mezcla / Blend
          </button>
        </div>
      </div>

      {empresas.length < 2 && mode === 'single' && (
        <p className="text-[11px] text-stone-400">
          Registra al menos 2 fincas/empresas para habilitar mezclas Multi-Origen (Blend).
        </p>
      )}

      {mode === 'single' ? (
        <div>
          <label className="block text-xs font-semibold text-stone-300 mb-1.5">
            Finca de Origen Único (100%) *
          </label>
          <select
            value={origenes[0]?.empresaId || ''}
            onChange={(e) =>
              onOrigenesChange([
                {
                  empresaId: e.target.value,
                  porcentaje: 100,
                  aporteSensorial: origenes[0]?.aporteSensorial || '',
                },
              ])
            }
            className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
          >
            {empresas.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.nombreComercial} — {emp.nombreFinca} ({emp.altitudMsnm} m.s.n.m.)
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-300 font-semibold">
              Fincas participantes ({origenes.length})
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold ${
                isSumValid
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              Total: {totalPorcentaje.toFixed(0)}% {isSumValid ? '✓' : '(Debe sumar 100%)'}
            </span>
          </div>

          <div className="space-y-2.5">
            {origenes.map((row, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-stone-900 border border-stone-800 space-y-2"
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={row.empresaId}
                    onChange={(e) => handleUpdateRow(idx, { empresaId: e.target.value })}
                    className="flex-1 rounded-xl bg-stone-950 border border-stone-700 px-3 py-2 text-xs sm:text-sm text-white"
                  >
                    {empresas.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.nombreComercial} ({emp.nombreFinca} • {emp.altitudMsnm} m)
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <div className="relative w-24">
                      <input
                        type="number"
                        min={1}
                        max={99}
                        step={1}
                        value={row.porcentaje}
                        onChange={(e) =>
                          handleUpdateRow(idx, { porcentaje: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3 py-2 pr-7 text-xs sm:text-sm text-white font-bold"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">
                        %
                      </span>
                    </div>
                    {origenes.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        aria-label="Quitar finca"
                        className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={row.aporteSensorial}
                  onChange={(e) => handleUpdateRow(idx, { aporteSensorial: e.target.value })}
                  placeholder="Aporte al sabor final (ej. notas cítricas y florales / cuerpo achocolatado)"
                  className="w-full rounded-xl bg-stone-950 border border-stone-800 px-3 py-1.5 text-xs text-stone-200 placeholder:text-stone-500"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleAddRow}
              disabled={origenes.length >= empresas.length}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-300 disabled:opacity-40 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Agregar Finca a la Mezcla
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Integración en Beneficio / Tueste del Blend
            </label>
            <textarea
              rows={2}
              value={notasIntegracionBlend}
              onChange={(e) => onNotasIntegracionChange(e.target.value)}
              placeholder="Ej: Fermentación separada por origen y tueste dual antes del conchado conjunto..."
              className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white placeholder:text-stone-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}
