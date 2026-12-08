'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Rocket, FlaskConical, AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface ModoProduccionState {
  modoProduccion: boolean;
  demoCounts: {
    users: number;
    empresas: number;
    lotes: number;
    emisiones: number;
  };
  realCounts: {
    empresas: number;
    lotes: number;
  };
}

export function ProductionSwitchBanner({ onChanged }: { onChanged: () => Promise<void> | void }) {
  const { showToast } = useToast();
  const [state, setState] = useState<ModoProduccionState | null>(null);
  const [modalMode, setModalMode] = useState<'to_prod' | 'to_demo' | null>(null);
  const [clearBitacora, setClearBitacora] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/modo-produccion');
      if (res.ok) {
        setState(await res.json());
      }
    } catch {
      // Silenciar fallo de lectura inicial
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  if (!state) return null;

  const isProd = state.modoProduccion;

  const handleConfirmSwitch = async () => {
    if (!modalMode) return;
    setSubmitting(true);
    try {
      const action = modalMode === 'to_prod' ? 'enable_production' : 'restore_demo';
      const res = await fetch('/api/admin/modo-produccion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          clearBitacora: modalMode === 'to_prod' ? clearBitacora : false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo cambiar el entorno');

      setState({
        modoProduccion: data.modoProduccion,
        demoCounts: data.demoCounts,
        realCounts: data.realCounts,
      });
      setModalMode(null);
      setClearBitacora(false);
      await onChanged();

      showToast(
        data.modoProduccion
          ? `Plataforma pasada a PRODUCCIÓN. Se eliminaron ${data.purged?.lotes ?? 0} lotes y ${data.purged?.empresas ?? 0} fincas demo.`
          : 'Modo Demo restaurado con 6 haciendas y 7 pasaportes de ejemplo.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error cambiando modo', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-2xl p-4 border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          isProd
            ? 'bg-emerald-950/35 border-emerald-500/40'
            : 'bg-amber-950/30 border-amber-500/40'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isProd ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
            }`}
          >
            {isProd ? <Rocket className="w-5 h-5" /> : <FlaskConical className="w-5 h-5" />}
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                {isProd ? 'ENTORNO: MODO PRODUCCIÓN ACTIVO' : 'ENTORNO: MODO DEMO / PRESENTACIÓN'}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isProd
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {isProd ? '0 datos demo' : `${state.demoCounts.empresas} haciendas • ${state.demoCounts.lotes} lotes demo`}
              </span>
            </div>
            <p className="text-xs text-stone-300">
              {isProd
                ? `Todos los ejemplos de demostración fueron eliminados. Registros reales activos: ${state.realCounts.empresas} fincas y ${state.realCounts.lotes} lotes.`
                : 'Activa el switch para eliminar todos los datos demo (productores, haciendas, lotes, IoT y emisiones de prueba) y pasar a Producción limpia.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isProd}
          onClick={() => setModalMode(isProd ? 'to_demo' : 'to_prod')}
          className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-stone-950/90 hover:bg-stone-900 border border-stone-700 shrink-0 transition"
        >
          <span className="text-xs font-bold text-stone-200">
            {isProd ? 'Producción ON' : 'Pasar a Producción'}
          </span>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition flex items-center ${
              isProd ? 'bg-emerald-500 justify-end' : 'bg-stone-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>
      </div>

      {modalMode && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-stone-700 bg-stone-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {modalMode === 'to_prod' ? (
                  <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                )}
                <h3 className="text-base font-extrabold text-white">
                  {modalMode === 'to_prod'
                    ? 'Confirmar Paso a Producción'
                    : 'Restaurar Ejemplos de Demostración'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMode === 'to_prod' ? (
              <div className="space-y-3 text-xs text-stone-300 leading-relaxed">
                <p>
                  Al activar el <strong>Modo Producción</strong> se eliminarán permanentemente los datos de prueba:
                </p>
                <ul className="rounded-2xl bg-stone-950 border border-stone-800 p-3.5 space-y-1 font-mono text-[11px] text-amber-200">
                  <li>• Productores demo: {state.demoCounts.users}</li>
                  <li>• Haciendas / Fincas demo: {state.demoCounts.empresas}</li>
                  <li>• Pasaportes / Lotes demo (+ IoT): {state.demoCounts.lotes}</li>
                  <li>• Emisiones demo: {state.demoCounts.emisiones}</li>
                </ul>
                <p className="text-emerald-300 font-semibold">
                  Se conservarán intactos los productores reales ({state.realCounts.empresas} fincas,{' '}
                  {state.realCounts.lotes} lotes), los planes y el Super Admin.
                </p>
                <label className="flex items-center gap-2 pt-1 text-stone-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clearBitacora}
                    onChange={(e) => setClearBitacora(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Limpiar también los registros actuales de Bitácora IP
                </label>
              </div>
            ) : (
              <p className="text-xs text-stone-300 leading-relaxed">
                Se desactivará el bloqueo de modo producción y se sembrarán nuevamente las 6 haciendas de ejemplo venezolanas con sus logotipos, polígonos EUDR, telemetría IoT y 7 pasaportes digitales recientes.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-800">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSwitch}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-stone-950 ${
                  modalMode === 'to_prod'
                    ? 'bg-emerald-500 hover:bg-emerald-400'
                    : 'bg-amber-500 hover:bg-amber-400'
                }`}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {modalMode === 'to_prod' ? 'Confirmar y Pasar a Producción' : 'Restaurar Demos'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
