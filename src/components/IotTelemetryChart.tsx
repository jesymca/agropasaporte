import React from 'react';
import { Activity, Cpu, Thermometer, Droplets, ShieldCheck } from 'lucide-react';

export interface IotReadingItem {
  id: string;
  deviceId: string;
  protocolo: string;
  etapa: string;
  temperaturaC: number;
  humedadRelativaPct: number | null;
  humedadGranoPct: number | null;
  ph: number | null;
  bateriaPct: number | null;
  sha3Hash: string;
  recordedAt: Date | string | null;
}

export function IotTelemetryChart({ readings }: { readings: IotReadingItem[] }) {
  if (!readings || readings.length === 0) return null;

  const temps = readings.map((r) => r.temperaturaC);
  const maxTemp = Math.max(...temps);
  const minTemp = Math.min(...temps);
  const phValues = readings.map((r) => r.ph).filter((v): v is number => v !== null && v !== undefined);
  const lastPh = phValues.length > 0 ? phValues[phValues.length - 1] : null;
  const moistValues = readings
    .map((r) => r.humedadGranoPct)
    .filter((v): v is number => v !== null && v !== undefined);
  const lastMoisture = moistValues.length > 0 ? moistValues[moistValues.length - 1] : null;

  const devices = Array.from(new Set(readings.map((r) => `${r.deviceId} (${r.protocolo})`)));
  const lastHash = readings[readings.length - 1]?.sha3Hash || '';

  // Normalizar curva de temperatura en SVG (320x96)
  const w = 320;
  const h = 96;
  const padX = 12;
  const padY = 12;
  const spanTemp = Math.max(4, maxTemp - minTemp);

  const tempPoints = readings.map((r, idx) => {
    const x =
      readings.length === 1
        ? w / 2
        : padX + (idx / (readings.length - 1)) * (w - padX * 2);
    const y = h - padY - ((r.temperaturaC - minTemp) / spanTemp) * (h - padY * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), r };
  });

  const polylineTemp = tempPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaTemp = `${padX},${h - padY} ${polylineTemp} ${tempPoints[tempPoints.length - 1].x},${h - padY}`;

  return (
    <div className="rounded-2xl p-4 bg-stone-950/90 border border-cyan-500/30 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">
          <Cpu className="w-3.5 h-3.5" />
          Telemetría IoT Fermentación &amp; Secado
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-bold text-cyan-200">
          <Activity className="w-3 h-3" />
          {readings.length} lecturas selladas SHA3-512
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2 rounded-xl bg-stone-900 border border-stone-800">
          <p className="text-[10px] text-stone-400 flex items-center justify-center gap-1">
            <Thermometer className="w-3 h-3 text-amber-400" /> Pico Térmico
          </p>
          <p className="text-sm font-black text-amber-300">{maxTemp.toFixed(1)} °C</p>
        </div>
        <div className="p-2 rounded-xl bg-stone-900 border border-stone-800">
          <p className="text-[10px] text-stone-400">pH Final</p>
          <p className="text-sm font-black text-emerald-300">
            {lastPh !== null ? lastPh.toFixed(1) : 'N/A'}
          </p>
        </div>
        <div className="p-2 rounded-xl bg-stone-900 border border-stone-800">
          <p className="text-[10px] text-stone-400 flex items-center justify-center gap-1">
            <Droplets className="w-3 h-3 text-cyan-400" /> Humedad Grano
          </p>
          <p className="text-sm font-black text-cyan-300">
            {lastMoisture !== null ? `${lastMoisture.toFixed(1)}%` : 'N/A'}
          </p>
        </div>
      </div>

      {/* Curva SVG de Temperatura (°C) en Beneficio */}
      <div className="rounded-xl bg-stone-900/90 border border-stone-800 p-2.5">
        <div className="flex items-center justify-between text-[10px] text-stone-400 mb-1">
          <span>Curva Térmica en Cajón / Secador ({minTemp.toFixed(1)}°C – {maxTemp.toFixed(1)}°C)</span>
          <span className="text-cyan-300 font-mono">IoT Live</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-24 overflow-visible">
          <defs>
            <linearGradient id="iotTempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <polygon points={areaTemp} fill="url(#iotTempGrad)" />
          <polyline
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylineTemp}
          />
          {tempPoints.map((p) => (
            <circle
              key={p.r.id}
              cx={p.x}
              cy={p.y}
              r="3.2"
              fill={p.r.etapa === 'SECADO' ? '#fbbf24' : '#22d3ee'}
              stroke="#0c0806"
              strokeWidth="1.2"
            >
              <title>{`${p.r.etapa}: ${p.r.temperaturaC}°C | pH: ${p.r.ph ?? '-'} | Humedad: ${p.r.humedadGranoPct ?? '-'}%`}</title>
            </circle>
          ))}
        </svg>
        <div className="flex items-center justify-between text-[10px] text-stone-400 pt-1">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400" /> Fermentación
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Secado
          </span>
        </div>
      </div>

      <div className="text-[10px] font-mono text-stone-400 space-y-0.5 break-all">
        <p className="text-stone-300">Nodo Sensor: {devices.join(', ')}</p>
        <p className="inline-flex items-center gap-1 text-emerald-300/90">
          <ShieldCheck className="w-3 h-3 shrink-0" />
          Último sello SHA3-512: {lastHash.slice(0, 20).toUpperCase()}…
        </p>
      </div>
    </div>
  );
}
