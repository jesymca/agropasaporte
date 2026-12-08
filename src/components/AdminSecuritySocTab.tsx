'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Play,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Search,
  Lock,
  Skull,
  Bug,
  Cpu,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface SecurityLogItem {
  id: string;
  evento: string;
  categoria: string;
  severidad: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  resultado: 'VERIFICADO' | 'BLOQUEADO' | 'MITIGADO' | 'DETECTADO';
  origen: string;
  ipAddress: string;
  endpoint: string;
  codigoLote: string | null;
  payloadEnviado: string;
  detalleDefensa: string;
  sha3Hash: string;
  createdAt: string | null;
}

interface ApiExample {
  id: string;
  title: string;
  method: string;
  path: string;
  body?: Record<string, unknown>;
  curl: string;
  description: string;
}

interface SocSummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
  blockedOrMitigated: number;
}

const SEVERITY_BADGE: Record<SecurityLogItem['severidad'], string> = {
  CRITICAL: 'bg-red-500/20 text-red-300 border-red-500/60 shadow-[0_0_12px_rgba(239,68,68,0.25)]',
  HIGH: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
  MEDIUM: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
  LOW: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50',
  INFO: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
};

const ROW_TINT: Record<SecurityLogItem['severidad'], string> = {
  CRITICAL: 'bg-red-950/20 hover:bg-red-950/35 border-l-2 border-l-red-500',
  HIGH: 'bg-orange-950/15 hover:bg-orange-950/30 border-l-2 border-l-orange-500',
  MEDIUM: 'bg-amber-950/10 hover:bg-amber-950/25 border-l-2 border-l-amber-500',
  LOW: 'hover:bg-cyan-950/20 border-l-2 border-l-cyan-500',
  INFO: 'hover:bg-emerald-950/20 border-l-2 border-l-emerald-500',
};

const OUTCOME_BADGE: Record<SecurityLogItem['resultado'], string> = {
  BLOQUEADO: 'bg-rose-500/20 text-rose-200 border-rose-500/45',
  MITIGADO: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/45',
  DETECTADO: 'bg-amber-500/20 text-amber-200 border-amber-500/45',
  VERIFICADO: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/45',
};

export function AdminSecuritySocTab({
  lotesCodes,
}: {
  lotesCodes: Array<{ codigoQr: string; variedad: string; pesoKg: number }>;
}) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [runningScenario, setRunningScenario] = useState<string | null>(null);
  const [logs, setLogs] = useState<SecurityLogItem[]>([]);
  const [summary, setSummary] = useState<SocSummary>({
    total: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
    blockedOrMitigated: 0,
  });
  const [apiExamples, setApiExamples] = useState<ApiExample[]>([]);
  const [apiResponsePreview, setApiResponsePreview] = useState<{
    title: string;
    status: number;
    json: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [targetCode, setTargetCode] = useState(lotesCodes[0]?.codigoQr || 'VE-CACAO-2026-001');
  const [alteredPeso, setAlteredPeso] = useState(1250);
  const [alteredVariedad, setAlteredVariedad] = useState('Grano Genérico Adulterado');
  const [forgedSig, setForgedSig] = useState('pq1.deadbeef00001337cafe99990000');

  const [sevFilter, setSevFilter] = useState<'ALL' | SecurityLogItem['severidad']>('ALL');
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState<{
    open: boolean;
    endpoint: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSoc = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (sevFilter !== 'ALL') params.set('severidad', sevFilter);
      if (query.trim()) params.set('q', query.trim());
      const res = await fetch(`/api/security/simulator?${params.toString()}`);
      if (!res.ok) throw new Error('Error consultando CiberSOC');
      const data = await res.json();
      setLogs(data.logs || []);
      if (data.summary) setSummary(data.summary);
      if (data.apiExamples) setApiExamples(data.apiExamples);
    } catch {
      showToast('Error cargando registro de ciberseguridad', 'error');
    } finally {
      setLoading(false);
    }
  }, [sevFilter, query, showToast]);

  useEffect(() => {
    loadSoc();
  }, [loadSoc]);

  useEffect(() => {
    if (lotesCodes.length > 0 && !lotesCodes.some((l) => l.codigoQr === targetCode)) {
      setTargetCode(lotesCodes[0].codigoQr);
    }
  }, [lotesCodes, targetCode]);

  const runSimulation = async (
    scenario: string,
    extra: Record<string, unknown> = {}
  ) => {
    setRunningScenario(scenario);
    try {
      const res = await fetch('/api/security/simulator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario, codigoQr: targetCode, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error ejecutando simulación');
      showToast(
        `Evento registrado en CiberSOC (${scenario} → ${data.verificationStatus})`,
        scenario.startsWith('ATTACK_') ? 'warning' : 'success'
      );
      await loadSoc();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error en simulador', 'error');
    } finally {
      setRunningScenario(null);
    }
  };

  const executeApiExample = async (ex: ApiExample) => {
    setRunningScenario(ex.id);
    try {
      const res = await fetch(ex.path, {
        method: ex.method,
        headers: ex.body ? { 'Content-Type': 'application/json' } : undefined,
        body: ex.body ? JSON.stringify(ex.body) : undefined,
      });
      const json = await res.json();
      setApiResponsePreview({
        title: `${ex.method} ${ex.path}`,
        status: res.status,
        json: JSON.stringify(json, null, 2),
      });
      await loadSoc();
    } catch {
      showToast('No se pudo ejecutar la petición de prueba', 'error');
    } finally {
      setRunningScenario(null);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
      showToast('Comando cURL copiado al portapapeles', 'success');
    } catch {
      showToast('No se pudo copiar', 'warning');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmClear) return;
    setDeleting(true);
    try {
      const res = await fetch(confirmClear.endpoint, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error eliminando');
      showToast('Registro SOC actualizado.', 'success');
      setConfirmClear(null);
      await loadSoc();
    } catch {
      showToast('No se pudo eliminar', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado estilo SOC */}
      <div className="rounded-3xl p-5 bg-[#060b12] border border-emerald-500/35 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_0_40px_-15px_rgba(16,185,129,0.25)]">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-400">
            <Terminal className="w-4 h-4" /> SOC / SIEM • CENTRO DE CIBERSEGURIDAD AGROPASAPORTE-VE
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-white">
            Despliegue API, Simulador de Ataques &amp; Registro Forense PQC
          </h2>
          <p className="text-xs text-stone-400">
            Ejecuta ejemplos reales de API o simula ataques de falsificación QR, alteración de volumen/variedad, inyección SQL y manipulación IoT con auditoría SHA3-512.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadSoc}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-emerald-500/35 text-xs font-bold text-emerald-300"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refrescar SIEM
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmClear({
                open: true,
                endpoint: '/api/security/simulator?scope=all',
                label: 'todos los eventos del CiberSOC',
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-xs font-bold text-red-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Vaciar Logs
          </button>
        </div>
      </div>

      {/* KPIs de Ciberseguridad */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl p-4 bg-[#070b11] border border-stone-800">
          <p className="text-[11px] font-mono text-stone-400 uppercase">Eventos Totales</p>
          <p className="text-2xl font-black text-white mt-1">{summary.total}</p>
        </div>
        <div className="rounded-2xl p-4 bg-red-950/30 border border-red-500/50">
          <p className="text-[11px] font-mono text-red-400 uppercase">CRITICAL</p>
          <p className="text-2xl font-black text-red-300 mt-1">{summary.critical}</p>
        </div>
        <div className="rounded-2xl p-4 bg-orange-950/25 border border-orange-500/45">
          <p className="text-[11px] font-mono text-orange-400 uppercase">HIGH</p>
          <p className="text-2xl font-black text-orange-300 mt-1">{summary.high}</p>
        </div>
        <div className="rounded-2xl p-4 bg-cyan-950/25 border border-cyan-500/40">
          <p className="text-[11px] font-mono text-cyan-400 uppercase">Bloqueados / Mitigados</p>
          <p className="text-2xl font-black text-cyan-300 mt-1">{summary.blockedOrMitigated}</p>
        </div>
        <div className="rounded-2xl p-4 bg-emerald-950/25 border border-emerald-500/40">
          <p className="text-[11px] font-mono text-emerald-400 uppercase">INFO / Verificados</p>
          <p className="text-2xl font-black text-emerald-300 mt-1">{summary.info + summary.low}</p>
        </div>
      </div>

      {/* Simulador de Ataques y Alteración de Datos */}
      <div className="rounded-3xl p-5 bg-[#070b12] border border-red-500/35 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-red-300 flex items-center gap-2">
              <Skull className="w-5 h-5 text-red-400" />
              Simulador de Ataques &amp; Alteración de Datos en Tiempo Real
            </h3>
            <p className="text-xs text-stone-400">
              Selecciona un pasaporte objetivo y dispara vectores reales contra el motor ML-DSA-87 + SHA3-512 para auditar su respuesta defensiva.
            </p>
          </div>
          <div className="min-w-[210px]">
            <label className="block text-[10px] font-mono text-stone-400 uppercase mb-1">
              Pasaporte Objetivo
            </label>
            <select
              value={targetCode}
              onChange={(e) => setTargetCode(e.target.value)}
              className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3 py-2 text-xs font-mono text-amber-300"
            >
              {lotesCodes.length === 0 ? (
                <option value="VE-CACAO-2026-001">VE-CACAO-2026-001</option>
              ) : (
                lotesCodes.map((l) => (
                  <option key={l.codigoQr} value={l.codigoQr}>
                    {l.codigoQr} ({l.pesoKg}kg)
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Botones rápidos de vectores */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={Boolean(runningScenario)}
            onClick={() => runSimulation('ATTACK_TAMPER_SIGNATURE', { customSig: forgedSig })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-xs font-bold text-red-200 transition"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Simular Firma QR Falsificada (CRITICAL)
          </button>
          <button
            type="button"
            disabled={Boolean(runningScenario)}
            onClick={() =>
              runSimulation('ATTACK_ALTER_AGRONOMIC_DATA', {
                alteredPesoKg: alteredPeso,
                alteredVariedad,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-xs font-bold text-red-200 transition"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Simular Alteración de Peso/Variedad (CRITICAL)
          </button>
          <button
            type="button"
            disabled={Boolean(runningScenario)}
            onClick={() => runSimulation('ATTACK_SQLI_INPUT')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/50 text-xs font-bold text-orange-200 transition"
          >
            <Bug className="w-3.5 h-3.5" />
            Probar Inyección SQLi (HIGH)
          </button>
          <button
            type="button"
            disabled={Boolean(runningScenario)}
            onClick={() => runSimulation('ATTACK_IOT_TELEMETRY_TAMPER')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/50 text-xs font-bold text-orange-200 transition"
          >
            <Cpu className="w-3.5 h-3.5" />
            Adulterar Sensor IoT (HIGH)
          </button>
          <button
            type="button"
            disabled={Boolean(runningScenario)}
            onClick={() => runSimulation('ATTACK_PRIVILEGE_ESCALATION')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-xs font-bold text-amber-200 transition"
          >
            <Lock className="w-3.5 h-3.5" />
            Escalamiento Privilegios (MEDIUM)
          </button>
          <button
            type="button"
            disabled={Boolean(runningScenario)}
            onClick={() => runSimulation('TEST_ML_KEM_HANDSHAKE')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-xs font-bold text-cyan-200 transition"
          >
            <Play className="w-3.5 h-3.5" />
            Handshake ML-KEM-1024 (LOW)
          </button>
          <button
            type="button"
            disabled={Boolean(runningScenario)}
            onClick={() => runSimulation('VALID_PQC_VERIFY')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-xs font-bold text-emerald-200 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Verificación Legítima PQC (INFO)
          </button>
        </div>

        {/* Laboratorio de payload personalizado */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-stone-950/90 border border-stone-800 text-xs">
          <div>
            <label className="block text-[11px] font-mono text-stone-400 mb-1">
              Peso Alterado Simulado (kg)
            </label>
            <input
              type="number"
              value={alteredPeso}
              onChange={(e) => setAlteredPeso(Number(e.target.value) || 0)}
              className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs font-mono text-red-300"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-stone-400 mb-1">
              Variedad Adulterada Simulada
            </label>
            <input
              value={alteredVariedad}
              onChange={(e) => setAlteredVariedad(e.target.value)}
              className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs font-mono text-red-300"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-stone-400 mb-1">
              Firma QR Falsificada
            </label>
            <input
              value={forgedSig}
              onChange={(e) => setForgedSig(e.target.value)}
              className="w-full rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs font-mono text-red-300"
            />
          </div>
        </div>
      </div>

      {/* Despliegue de API & Ejemplos de Uso */}
      <div className="rounded-3xl p-5 bg-[#070b12] border border-cyan-500/30 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-cyan-300 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            Despliegue API Pública de Verificación &amp; Ejemplos de Uso
          </h3>
          <p className="text-xs text-stone-400">
            Endpoints listos para integradores, aduanas europeas (EUDR), tostadores e importadores. Cada verificación o intento de alteración queda auditado abajo.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {apiExamples.map((ex) => (
            <div
              key={ex.id}
              className="rounded-2xl p-3.5 bg-stone-950 border border-stone-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{ex.title}</span>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                    ex.method === 'POST'
                      ? 'bg-orange-500/20 text-orange-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {ex.method}
                </span>
              </div>
              <p className="text-[11px] text-stone-400">{ex.description}</p>
              <pre className="p-2.5 rounded-xl bg-black/70 border border-stone-800 text-[10px] font-mono text-cyan-200 overflow-x-auto">
                {ex.curl}
              </pre>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(runningScenario)}
                  onClick={() => executeApiExample(ex)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-[11px] font-bold text-cyan-200"
                >
                  {runningScenario === ex.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Play className="w-3 h-3" />
                  )}
                  Probar en Vivo
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(ex.id, ex.curl)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-[11px] text-stone-300"
                >
                  {copiedId === ex.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedId === ex.id ? 'Copiado' : 'Copiar cURL'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {apiResponsePreview && (
          <div className="rounded-2xl p-4 bg-black/80 border border-emerald-500/40 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-emerald-300 font-bold">
                Respuesta en vivo: {apiResponsePreview.title}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold ${
                  apiResponsePreview.status >= 400
                    ? 'bg-red-500/20 text-red-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                HTTP {apiResponsePreview.status}
              </span>
            </div>
            <pre className="text-[11px] font-mono text-emerald-200/90 max-h-48 overflow-auto">
              {apiResponsePreview.json}
            </pre>
          </div>
        )}
      </div>

      {/* Filtros de tabla forense */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar eventos SOC por evento, IP, lote, payload o defensa..."
            className="w-full rounded-xl bg-[#070b12] border border-stone-700 pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-stone-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#070b12] border border-stone-800">
          {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSevFilter(s)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold transition ${
                sevFilter === s
                  ? 'bg-emerald-500 text-stone-950'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla Forense con colores SOC */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-700 p-10 text-center text-xs text-stone-400">
          No hay eventos de seguridad registrados con el filtro actual.
        </div>
      ) : (
        <div className="rounded-3xl bg-[#06090f] border border-stone-800 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-black/70 border-b border-stone-800 text-[10px] font-mono uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Severidad</th>
                  <th className="px-4 py-3">Estado Defensa</th>
                  <th className="px-4 py-3">Evento &amp; Categoría</th>
                  <th className="px-4 py-3">IP &amp; Endpoint</th>
                  <th className="px-4 py-3">Payload / Evidencia</th>
                  <th className="px-4 py-3">Respuesta &amp; SHA3-512</th>
                  <th className="px-3 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {logs.map((log) => (
                  <tr key={log.id} className={`transition ${ROW_TINT[log.severidad]}`}>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-stone-300">
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleString('es-VE', {
                            dateStyle: 'short',
                            timeStyle: 'medium',
                          })
                        : '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-extrabold ${SEVERITY_BADGE[log.severidad]}`}
                      >
                        {log.severidad === 'CRITICAL' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                        )}
                        {log.severidad}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md border font-mono text-[10px] font-bold ${OUTCOME_BADGE[log.resultado]}`}
                      >
                        {log.resultado}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-white text-[11px]">{log.evento}</p>
                      <p className="text-[10px] font-mono text-stone-400">
                        {log.categoria} • {log.origen}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-cyan-300 text-[11px]">
                        {log.ipAddress}
                      </p>
                      <p className="font-mono text-[10px] text-stone-400 break-all max-w-[200px]">
                        {log.endpoint}
                      </p>
                    </td>
                    <td className="px-4 py-3 max-w-[240px]">
                      <pre className="p-1.5 rounded-lg bg-black/60 border border-stone-800 text-[10px] font-mono text-amber-200/90 overflow-x-auto max-h-20">
                        {log.payloadEnviado}
                      </pre>
                    </td>
                    <td className="px-4 py-3 max-w-[260px] space-y-1">
                      <p className="text-[11px] text-stone-200 leading-snug">{log.detalleDefensa}</p>
                      <p className="text-[10px] font-mono text-emerald-400/90">
                        SHA3: {log.sha3Hash.slice(0, 16).toUpperCase()}…
                      </p>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmClear({
                            open: true,
                            endpoint: `/api/security/simulator?id=${encodeURIComponent(log.id)}`,
                            label: `evento ${log.evento}`,
                          })
                        }
                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                        aria-label="Eliminar evento SOC"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmClear?.open)}
        title="Confirmar Eliminación en CiberSOC"
        description={`¿Eliminar ${confirmClear?.label}?`}
        confirmLabel="Eliminar"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmClear(null)}
      />
    </div>
  );
}
