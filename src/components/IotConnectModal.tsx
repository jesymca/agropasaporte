'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Cpu, X, Plus, Copy, Check, Loader2, Activity } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface IotReading {
  id: string;
  deviceId: string;
  protocolo: string;
  etapa: 'FERMENTACION' | 'SECADO' | 'ALMACENAMIENTO';
  temperaturaC: number;
  humedadGranoPct: number | null;
  ph: number | null;
  sha3Hash: string;
  recordedAt: string;
}

export function IotConnectModal({
  open,
  loteId,
  codigoQr,
  onClose,
}: {
  open: boolean;
  loteId: string;
  codigoQr: string;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [readings, setReadings] = useState<IotReading[]>([]);
  const [form, setForm] = useState({
    deviceId: 'ESP32-FINCA-01',
    protocolo: 'LORAWAN',
    etapa: 'FERMENTACION' as 'FERMENTACION' | 'SECADO' | 'ALMACENAMIENTO',
    temperaturaC: 44.5,
    humedadRelativaPct: 86,
    humedadGranoPct: 26.5,
    ph: 5.1,
  });

  const loadReadings = useCallback(async () => {
    if (!loteId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/iot/telemetry?loteId=${encodeURIComponent(loteId)}`);
      const data = await res.json();
      setReadings(data.readings || []);
    } catch {
      showToast('Error consultando telemetría IoT', 'error');
    } finally {
      setLoading(false);
    }
  }, [loteId, showToast]);

  useEffect(() => {
    if (open && loteId) {
      loadReadings();
    }
  }, [open, loteId, loadReadings]);

  if (!open) return null;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://agropasaporte.vercel.app';
  const curlSnippet = `curl -X POST "${origin}/api/iot/telemetry" \\
  -H "Content-Type: application/json" \\
  -H "x-iot-api-key: TU_IOT_INGEST_KEY" \\
  -d '{"codigoQr":"${codigoQr}","deviceId":"${form.deviceId}","protocolo":"${form.protocolo}","etapa":"${form.etapa}","temperaturaC":${form.temperaturaC},"humedadGranoPct":${form.humedadGranoPct},"ph":${form.ph}}'`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/iot/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loteId,
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error enviando lectura');
      showToast('Lectura IoT sellada con SHA3-512 y guardada en el pasaporte.', 'success');
      await loadReadings();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error IoT', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(curlSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast('Webhook IoT copiado para ESP32 / LoRaWAN', 'success');
    } catch {
      showToast('No se pudo copiar', 'warning');
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-cyan-500/35 bg-stone-900 p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
              <Cpu className="w-4 h-4" /> Telemetría IoT Fermentación &amp; Secado
            </p>
            <h3 className="text-lg font-extrabold text-white">{codigoQr}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl p-4 bg-stone-950/80 border border-stone-800">
          <p className="text-xs font-bold text-stone-200">Registrar lectura manual / prueba de sensor</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] text-stone-400 mb-1">ID Sensor</label>
              <input
                value={form.deviceId}
                onChange={(e) => setForm({ ...form, deviceId: e.target.value })}
                className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] text-stone-400 mb-1">Protocolo</label>
              <select
                value={form.protocolo}
                onChange={(e) => setForm({ ...form, protocolo: e.target.value })}
                className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white"
              >
                <option value="LORAWAN">LoRaWAN</option>
                <option value="ESP32_MQTT">ESP32 / MQTT</option>
                <option value="WIFI_HTTP">WiFi HTTP</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-stone-400 mb-1">Etapa</label>
              <select
                value={form.etapa}
                onChange={(e) =>
                  setForm({ ...form, etapa: e.target.value as 'FERMENTACION' | 'SECADO' | 'ALMACENAMIENTO' })
                }
                className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white"
              >
                <option value="FERMENTACION">Fermentación</option>
                <option value="SECADO">Secado</option>
                <option value="ALMACENAMIENTO">Almacenamiento</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-stone-400 mb-1">Temp (°C)</label>
              <input
                type="number"
                step="0.1"
                value={form.temperaturaC}
                onChange={(e) => setForm({ ...form, temperaturaC: Number(e.target.value) })}
                className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] text-stone-400 mb-1">Humedad Grano (%)</label>
              <input
                type="number"
                step="0.1"
                value={form.humedadGranoPct}
                onChange={(e) => setForm({ ...form, humedadGranoPct: Number(e.target.value) })}
                className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-stone-400 mb-1">pH Masa</label>
              <input
                type="number"
                step="0.1"
                value={form.ph}
                onChange={(e) => setForm({ ...form, ph: Number(e.target.value) })}
                className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-stone-950 font-extrabold text-xs transition"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Registrar Lectura IoT
          </button>
        </form>

        {/* Webhook para hardware real */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-300">
              Endpoint Webhook para Gateway ESP32 / The Things Network (LoRaWAN)
            </span>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-[11px] text-cyan-300 font-semibold"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copiado' : 'Copiar cURL'}
            </button>
          </div>
          <pre className="p-3 rounded-xl bg-stone-950 border border-stone-800 text-[10px] font-mono text-cyan-200/90 overflow-x-auto">
            {curlSnippet}
          </pre>
        </div>

        {/* Últimas lecturas */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            Lecturas registradas ({readings.length})
          </p>
          {loading ? (
            <p className="text-xs text-stone-400">Cargando telemetría...</p>
          ) : readings.length === 0 ? (
            <p className="text-xs text-stone-500">Aún no hay lecturas de sensores para este lote.</p>
          ) : (
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {readings.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-950 border border-stone-800 text-[11px]"
                >
                  <span className="font-mono text-cyan-300">{r.etapa}</span>
                  <span className="text-white font-semibold">
                    {r.temperaturaC}°C • pH {r.ph ?? '-'} • Hum {r.humedadGranoPct ?? '-'}%
                  </span>
                  <span className="text-[10px] font-mono text-stone-500">
                    {r.deviceId} • {r.sha3Hash.slice(0, 10)}…
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
