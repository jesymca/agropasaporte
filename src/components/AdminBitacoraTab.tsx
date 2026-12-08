'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Globe2,
  Search,
  RefreshCw,
  Download,
  Trash2,
  MapPin,
  ShieldCheck,
  QrCode,
  Nfc,
  Monitor,
  Smartphone,
  Bot,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface BitacoraLog {
  id: string;
  ipAddress: string;
  ipSource: string;
  ruta: string;
  metodo: string;
  canal: string;
  codigoLote: string | null;
  pais: string | null;
  region: string | null;
  ciudad: string | null;
  referer: string | null;
  userAgent: string | null;
  dispositivo: string | null;
  navegador: string | null;
  sistemaOperativo: string | null;
  usuarioId: string | null;
  usuarioEmail: string | null;
  usuarioRol: string | null;
  sha3Hash: string;
  createdAt: string | null;
}

interface BitacoraStats {
  totalVisitas: number;
  ipsUnicas: number;
  escaneosQrNfc: number;
  visitasHoy: number;
  topIps: Array<{ ip: string; count: number; pais: string | null; ciudad: string | null }>;
  topRutas: Array<{ ruta: string; count: number }>;
}

function isLocalIp(ip: string) {
  return (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  );
}

export function AdminBitacoraTab() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<BitacoraLog[]>([]);
  const [stats, setStats] = useState<BitacoraStats>({
    totalVisitas: 0,
    ipsUnicas: 0,
    escaneosQrNfc: 0,
    visitasHoy: 0,
    topIps: [],
    topRutas: [],
  });
  const [query, setQuery] = useState('');
  const [canalFilter, setCanalFilter] = useState<'ALL' | 'WEB' | 'QR' | 'NFC' | 'LOGIN'>('ALL');
  const [geoLoadingId, setGeoLoadingId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState<{
    open: boolean;
    endpoint: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadBitacora = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (canalFilter !== 'ALL') params.set('canal', canalFilter);
      params.set('limit', '200');
      const res = await fetch(`/api/admin/bitacora?${params.toString()}`);
      if (!res.ok) throw new Error('Error consultando bitácora');
      const data = await res.json();
      setLogs(data.logs || []);
      if (data.stats) setStats(data.stats);
    } catch {
      showToast('No se pudo cargar la bitácora de visitas', 'error');
    } finally {
      setLoading(false);
    }
  }, [query, canalFilter, showToast]);

  useEffect(() => {
    loadBitacora();
  }, [loadBitacora]);

  const handleGeolocate = async (log: BitacoraLog) => {
    setGeoLoadingId(log.id);
    try {
      const res = await fetch('/api/admin/bitacora', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'geolocate', id: log.id, ip: log.ipAddress }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo ubicar la IP');
      setLogs((prev) =>
        prev.map((item) =>
          item.id === log.id
            ? { ...item, pais: data.pais, region: data.region, ciudad: data.ciudad }
            : item
        )
      );
      showToast(`IP ${log.ipAddress} ubicada: ${data.ciudad || ''} ${data.pais || ''}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error geolocalizando IP', 'error');
    } finally {
      setGeoLoadingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmClear) return;
    setDeleting(true);
    try {
      const res = await fetch(confirmClear.endpoint, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error eliminando registro(s)');
      showToast('Bitácora actualizada.', 'success');
      setConfirmClear(null);
      await loadBitacora();
    } catch {
      showToast('No se pudo eliminar', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const csvExportUrl = `/api/admin/bitacora?format=csv${
    query.trim() ? `&q=${encodeURIComponent(query.trim())}` : ''
  }${canalFilter !== 'ALL' ? `&canal=${canalFilter}` : ''}`;

  return (
    <div className="space-y-5">
      {/* Encabezado y resumen */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-cyan-400" />
            Bitácora de Visitantes &amp; Direcciones IP Reales
          </h2>
          <p className="text-xs text-stone-400">
            Auditoría forense de accesos web, escaneos QR/NFC, inicios de sesión y origen geográfico real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadBitacora}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-cyan-300 border border-stone-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <a
            href={csvExportUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-bold text-emerald-200"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </a>
          <button
            type="button"
            onClick={() =>
              setConfirmClear({
                open: true,
                endpoint: '/api/admin/bitacora?scope=all',
                label: 'toda la bitácora de visitas',
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-bold text-red-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Vaciar
          </button>
        </div>
      </div>

      {/* KPIs de Bitácora */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl p-4 bg-stone-900/90 border border-stone-800">
          <p className="text-[11px] font-semibold text-stone-400 uppercase">Total Visitas</p>
          <p className="text-2xl font-black text-white mt-1">{stats.totalVisitas}</p>
        </div>
        <div className="rounded-2xl p-4 bg-stone-900/90 border border-cyan-500/25">
          <p className="text-[11px] font-semibold text-cyan-400 uppercase">IPs Únicas</p>
          <p className="text-2xl font-black text-cyan-300 mt-1">{stats.ipsUnicas}</p>
        </div>
        <div className="rounded-2xl p-4 bg-stone-900/90 border border-amber-500/25">
          <p className="text-[11px] font-semibold text-amber-400 uppercase">Escaneos QR / NFC</p>
          <p className="text-2xl font-black text-amber-300 mt-1">{stats.escaneosQrNfc}</p>
        </div>
        <div className="rounded-2xl p-4 bg-stone-900/90 border border-emerald-500/25">
          <p className="text-[11px] font-semibold text-emerald-400 uppercase">Visitas Hoy (UTC)</p>
          <p className="text-2xl font-black text-emerald-300 mt-1">{stats.visitasHoy}</p>
        </div>
      </div>

      {/* Top IPs & Top Rutas */}
      {(stats.topIps.length > 0 || stats.topRutas.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-2xl p-4 bg-stone-900/80 border border-stone-800 space-y-2">
            <p className="text-xs font-bold text-stone-300 uppercase tracking-wider">
              IPs más frecuentes
            </p>
            <div className="flex flex-wrap gap-2">
              {stats.topIps.map((item) => (
                <button
                  key={item.ip}
                  type="button"
                  onClick={() => setQuery(item.ip)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-700 text-[11px] font-mono text-cyan-300"
                >
                  <span>{item.ip}</span>
                  {(item.ciudad || item.pais) && (
                    <span className="text-stone-400 font-sans">
                      ({item.ciudad || item.pais})
                    </span>
                  )}
                  <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-200 font-bold">
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl p-4 bg-stone-900/80 border border-stone-800 space-y-2">
            <p className="text-xs font-bold text-stone-300 uppercase tracking-wider">
              Rutas más visitadas
            </p>
            <div className="flex flex-wrap gap-2">
              {stats.topRutas.map((item) => (
                <button
                  key={item.ruta}
                  type="button"
                  onClick={() => setQuery(item.ruta)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-700 text-[11px] font-mono text-amber-300"
                >
                  <span className="truncate max-w-[180px]">{item.ruta}</span>
                  <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-200 font-bold">
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por IP, país, ciudad, ruta, lote o correo..."
            className="w-full rounded-xl bg-stone-900 border border-stone-700 pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-stone-900 border border-stone-800">
          {(['ALL', 'WEB', 'QR', 'NFC', 'LOGIN'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCanalFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                canalFilter === c
                  ? 'bg-cyan-500 text-stone-950'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              {c === 'ALL' ? 'Todos' : c}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla / Lista de Registros */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-700 p-10 text-center text-xs text-stone-400">
          No hay registros de visitas que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="rounded-3xl bg-stone-900/90 border border-stone-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-950/90 border-b border-stone-800 text-[11px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="px-4 py-3">Fecha / Hora</th>
                  <th className="px-4 py-3">Dirección IP Real</th>
                  <th className="px-4 py-3">Origen / Ubicación</th>
                  <th className="px-4 py-3">Ruta &amp; Canal</th>
                  <th className="px-4 py-3">Usuario / Rol</th>
                  <th className="px-4 py-3">Dispositivo &amp; Integridad</th>
                  <th className="px-3 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {logs.map((log) => {
                  const local = isLocalIp(log.ipAddress);
                  return (
                    <tr key={log.id} className="hover:bg-stone-950/50 transition">
                      <td className="px-4 py-3 whitespace-nowrap text-stone-300 font-mono text-[11px]">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString('es-VE', {
                              dateStyle: 'short',
                              timeStyle: 'medium',
                            })
                          : '—'}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-cyan-300">{log.ipAddress}</div>
                        <div className="text-[10px] font-mono text-stone-500">
                          via {log.ipSource}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {log.pais || log.ciudad ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 font-semibold text-stone-200">
                              <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                              {[log.ciudad, log.region, log.pais].filter(Boolean).join(', ')}
                            </span>
                          </div>
                        ) : local ? (
                          <span className="text-[11px] text-stone-400">Red local</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleGeolocate(log)}
                            disabled={geoLoadingId === log.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-[11px] font-semibold text-cyan-200"
                          >
                            {geoLoadingId === log.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <MapPin className="w-3 h-3" />
                            )}
                            Ubicar IP
                          </button>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              log.canal === 'QR'
                                ? 'bg-amber-500/20 text-amber-300'
                                : log.canal === 'NFC'
                                  ? 'bg-cyan-500/20 text-cyan-300'
                                  : log.canal === 'LOGIN'
                                    ? 'bg-violet-500/20 text-violet-300'
                                    : 'bg-stone-800 text-stone-300'
                            }`}
                          >
                            {log.canal === 'QR' && <QrCode className="w-3 h-3" />}
                            {log.canal === 'NFC' && <Nfc className="w-3 h-3" />}
                            {log.canal}
                          </span>
                          <span className="font-mono text-[11px] text-white break-all">
                            {log.ruta}
                          </span>
                        </div>
                        {log.codigoLote && (
                          <p className="text-[10px] font-mono text-amber-400 mt-0.5">
                            Lote: {log.codigoLote}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              log.usuarioRol === 'SUPER_ADMIN'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : log.usuarioRol === 'PRODUCER'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-stone-800 text-stone-300'
                            }`}
                          >
                            {log.usuarioRol || 'VISITANTE'}
                          </span>
                        </div>
                        {log.usuarioEmail && (
                          <p className="text-[11px] text-stone-300 mt-0.5 break-all">
                            {log.usuarioEmail}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1 text-[11px] text-stone-300">
                          {log.dispositivo === 'Móvil' ? (
                            <Smartphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          ) : log.dispositivo?.includes('Bot') ? (
                            <Bot className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                          ) : (
                            <Monitor className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          )}
                          <span>
                            {log.navegador || '—'} • {log.sistemaOperativo || '—'}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-emerald-300/80 flex items-center gap-1 mt-0.5">
                          <ShieldCheck className="w-3 h-3 shrink-0" />
                          SHA3: {log.sha3Hash.slice(0, 14).toUpperCase()}…
                        </p>
                      </td>

                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmClear({
                              open: true,
                              endpoint: `/api/admin/bitacora?id=${encodeURIComponent(log.id)}`,
                              label: `registro IP ${log.ipAddress}`,
                            })
                          }
                          aria-label="Eliminar registro"
                          className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmClear?.open)}
        title="Confirmar Limpieza de Bitácora"
        description={`¿Eliminar ${confirmClear?.label}?`}
        confirmLabel="Eliminar"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmClear(null)}
      />
    </div>
  );
}
