'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  Users,
  Building2,
  QrCode,
  Coins,
  Receipt,
  Plus,
  Pencil,
  Trash2,
  BadgeCheck,
  Loader2,
  Save,
  X,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Cpu,
  TreePine,
  Globe2,
  ShieldAlert,
} from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { QrCodeModal } from '@/components/QrCodeModal';
import { LogoUploader } from '@/components/LogoUploader';
import { LoteOrigenesSelector, type OrigenRow } from '@/components/LoteOrigenesSelector';
import { GpsMapPickerField } from '@/components/GpsMapPickerField';
import { IotConnectModal } from '@/components/IotConnectModal';
import { AdminBitacoraTab } from '@/components/AdminBitacoraTab';
import { AdminSecuritySocTab } from '@/components/AdminSecuritySocTab';
import { ProductionSwitchBanner } from '@/components/ProductionSwitchBanner';

type AdminTab = 'empresas' | 'lotes' | 'usuarios' | 'monetizacion' | 'emisiones' | 'bitacora' | 'cibersoc';

interface AdminUser {
  id: string;
  name: string | null;
  email: string;
  role: 'PRODUCER' | 'SUPER_ADMIN';
  activo: boolean;
  emailContacto: string | null;
  telefono: string | null;
  sitioWeb: string | null;
  instagram: string | null;
  facebook: string | null;
  xTwitter: string | null;
  tiktok: string | null;
  linkedin: string | null;
  youtube: string | null;
}

interface AdminEmpresa {
  id: string;
  userId: string;
  nombreComercial: string;
  rif: string;
  nombreFinca: string;
  estado: string;
  municipio: string;
  altitudMsnm: number;
  coordenadasGps: string | null;
  logoUrl: string | null;
  historiaFinca: string | null;
  emailContacto: string | null;
  telefono: string | null;
  sitioWeb: string | null;
  instagram: string | null;
  verificadaPorAdmin: boolean;
  selloNorven: boolean;
  areaHectareas?: number;
  eudrEstado?: string;
}

interface AdminLote {
  id: string;
  codigoQr: string;
  empresaId: string;
  rubro: 'CACAO' | 'CAFE';
  variedad: string;
  fechaCosecha: string;
  pesoKg: number;
  metodoFermentacion: string;
  metodoSecado: string;
  humedadFinal: number;
  puntajeCata: number | null;
  notasCata: string;
  notasMaestroTostador: string | null;
  notasIntegracionBlend?: string | null;
  estadoEmision: 'BORRADOR' | 'ACTIVO' | 'CERTIFICADO' | 'SUSPENDIDO';
  certificadoNorven: boolean;
}

interface AdminLoteOrigen {
  id: string;
  loteId: string;
  empresaId: string;
  porcentaje: number;
  aporteSensorial: string | null;
  orden: number;
}

interface PlanMonetizacion {
  id: string;
  nombre: string;
  codigo: string;
  descripcion: string;
  precioUsd: number;
  tipo: 'POR_LOTE' | 'SUSCRIPCION_MENSUAL' | 'CERTIFICACION_NORVEN';
  incluyeSelloNorven: boolean;
  activo: boolean;
}

interface EmisionPasaporte {
  id: string;
  loteId: string;
  empresaId: string;
  planId: string | null;
  montoUsd: number;
  estadoPago: 'EXONERADO' | 'PENDIENTE' | 'PAGADO' | 'ANULADO';
  metodoPago: string;
  referenciaPago: string | null;
  certificadoInternacional: boolean;
  observaciones: string | null;
}

interface ConfigSistema {
  monetizacionActiva: boolean;
  modoCobro: 'POR_LOTE' | 'SUSCRIPCION' | 'HIBRIDO';
  precioBasePasaporteUsd: number;
  precioSelloNorvenUsd: number;
  nombreSello: string;
  mensajePasarela: string;
}

export function AdminDashboardClient() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('empresas');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [empresas, setEmpresas] = useState<AdminEmpresa[]>([]);
  const [lotes, setLotes] = useState<AdminLote[]>([]);
  const [loteOrigenesList, setLoteOrigenesList] = useState<AdminLoteOrigen[]>([]);
  const [planes, setPlanes] = useState<PlanMonetizacion[]>([]);
  const [emisiones, setEmisiones] = useState<EmisionPasaporte[]>([]);
  const [config, setConfig] = useState<ConfigSistema>({
    monetizacionActiva: false,
    modoCobro: 'POR_LOTE',
    precioBasePasaporteUsd: 5,
    precioSelloNorvenUsd: 25,
    nombreSello: 'CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE',
    mensajePasarela: 'Fase de Lanzamiento Innova Venezuela 2026 — Emisión Gratuita Habilitada',
  });
  const [kpis, setKpis] = useState({
    totalUsers: 0,
    totalEmpresas: 0,
    totalLotes: 0,
    lotesNorven: 0,
    ingresosPagadosUsd: 0,
    totalVisitas: 0,
    ipsUnicas: 0,
  });
  const [tasaBcv, setTasaBcv] = useState<{
    ok: boolean;
    promedio: number | null;
    fechaActualizacion: string | null;
  }>({ ok: false, promedio: null, fechaActualizacion: null });

  // Modales auxiliares
  const [qrModal, setQrModal] = useState<{
    open: boolean;
    codigoQr: string;
    nombre?: string;
    rubro?: 'CACAO' | 'CAFE';
  }>({
    open: false,
    codigoQr: '',
  });
  const [iotModal, setIotModal] = useState<{
    open: boolean;
    loteId: string;
    codigoQr: string;
  }>({ open: false, loteId: '', codigoQr: '' });
  const [confirmDelete, setConfirmDelete] = useState<{
    open: boolean;
    endpoint: string;
    label: string;
  } | null>(null);

  // Modal Usuario CRUD
  const [userModal, setUserModal] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'PRODUCER' as 'PRODUCER' | 'SUPER_ADMIN',
    activo: true,
    emailContacto: '',
    telefono: '',
    sitioWeb: '',
    instagram: '',
    facebook: '',
    xTwitter: '',
    tiktok: '',
  });

  // Modal Empresa CRUD
  const [empresaModal, setEmpresaModal] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [empresaForm, setEmpresaForm] = useState({
    userId: '',
    nombreComercial: '',
    rif: '',
    nombreFinca: '',
    estado: 'Carabobo',
    municipio: '',
    altitudMsnm: 200,
    coordenadasGps: '',
    logoUrl: '',
    historiaFinca: '',
    emailContacto: '',
    telefono: '',
    sitioWeb: '',
    instagram: '',
    verificadaPorAdmin: false,
    selloNorven: false,
    areaHectareas: 4.5,
    eudrEstado: 'VERIFICADO_DEFORESTACION_CERO',
  });

  // Modal Lote CRUD
  const [loteModal, setLoteModal] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [loteForm, setLoteForm] = useState({
    empresaId: '',
    codigoQr: '',
    rubro: 'CACAO' as 'CACAO' | 'CAFE',
    variedad: '',
    fechaCosecha: new Date().toISOString().slice(0, 10),
    pesoKg: 250,
    metodoFermentacion: 'Cajones de madera por 6 días',
    metodoSecado: 'Patio solar natural',
    humedadFinal: 6.8,
    puntajeCata: 90,
    notasCata: '',
    notasMaestroTostador: '',
    notasIntegracionBlend: '',
    estadoEmision: 'ACTIVO' as 'BORRADOR' | 'ACTIVO' | 'CERTIFICADO' | 'SUSPENDIDO',
    certificadoNorven: false,
  });
  const [origenMode, setOrigenMode] = useState<'single' | 'blend'>('single');
  const [origenRows, setOrigenRows] = useState<OrigenRow[]>([]);

  // Modal Plan CRUD
  const [planModal, setPlanModal] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [planForm, setPlanForm] = useState({
    nombre: '',
    codigo: '',
    descripcion: '',
    precioUsd: 5,
    tipo: 'POR_LOTE' as 'POR_LOTE' | 'SUSCRIPCION_MENSUAL' | 'CERTIFICACION_NORVEN',
    incluyeSelloNorven: false,
    activo: true,
  });

  // Modal Emision CRUD
  const [emisionModal, setEmisionModal] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [emisionForm, setEmisionForm] = useState({
    loteId: '',
    empresaId: '',
    planId: '',
    montoUsd: 0,
    estadoPago: 'EXONERADO' as 'EXONERADO' | 'PENDIENTE' | 'PAGADO' | 'ANULADO',
    metodoPago: 'TRANSFERENCIA',
    referenciaPago: '',
    certificadoInternacional: false,
    observaciones: '',
  });

  const loadAll = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
      const res = await fetch('/api/admin/overview');
      if (!res.ok) throw new Error('Error cargando panel SUPER_ADMIN');
      const data = await res.json();
      setUsers(data.users || []);
      setEmpresas(data.empresas || []);
      setLotes(data.lotes || []);
      setLoteOrigenesList(data.loteOrigenes || []);
      setPlanes(data.planes || []);
      setEmisiones(data.emisiones || []);
      if (data.config) setConfig(data.config);
      if (data.kpis) setKpis(data.kpis);

      fetch('/api/tasa-oficial')
        .then((r) => (r.ok ? r.json() : null))
        .then((t) => {
          if (t) setTasaBcv({ ok: t.ok, promedio: t.promedio, fechaActualizacion: t.fechaActualizacion });
        })
        .catch(() => {});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error cargando datos', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Quick toggles
  const toggleEmpresaField = async (emp: AdminEmpresa, field: 'verificadaPorAdmin' | 'selloNorven') => {
    try {
      const res = await fetch('/api/admin/empresas', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: emp.id, [field]: !emp[field] }),
      });
      if (!res.ok) throw new Error('No se pudo actualizar la empresa');
      showToast('Estado de certificación actualizado.', 'success');
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error actualizando', 'error');
    }
  };

  const toggleLoteNorven = async (lote: AdminLote) => {
    try {
      const nextNorven = !lote.certificadoNorven;
      const res = await fetch('/api/admin/lotes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: lote.id,
          certificadoNorven: nextNorven,
          estadoEmision: nextNorven ? 'CERTIFICADO' : 'ACTIVO',
        }),
      });
      if (!res.ok) throw new Error('No se pudo actualizar el lote');
      showToast(
        nextNorven
          ? 'Sello CALIDAD AGROPASAPORTE-VE asignado al lote.'
          : 'Sello CALIDAD AGROPASAPORTE-VE retirado.',
        'success'
      );
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error actualizando lote', 'error');
    }
  };

  // CRUD Handlers
  const saveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const method = userModal.id ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/users', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userModal.id ? { ...userForm, id: userModal.id } : userForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando usuario');
      showToast('Usuario guardado correctamente.', 'success');
      setUserModal({ open: false, id: null });
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveEmpresa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const method = empresaModal.id ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/empresas', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(empresaModal.id ? { ...empresaForm, id: empresaModal.id } : empresaForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando empresa');
      showToast('Empresa/Finca guardada correctamente.', 'success');
      setEmpresaModal({ open: false, id: null });
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveLote = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = origenRows.reduce((acc, r) => acc + (Number(r.porcentaje) || 0), 0);
    if (origenMode === 'blend' && Math.abs(total - 100) > 0.01) {
      showToast(`La mezcla debe sumar exactamente 100% (actual: ${total}%).`, 'warning');
      return;
    }
    setSaving(true);
    try {
      const method = loteModal.id ? 'PUT' : 'POST';
      const basePayload = {
        ...loteForm,
        empresaId: origenRows[0]?.empresaId || loteForm.empresaId,
        origenes: origenRows,
      };
      const res = await fetch('/api/admin/lotes', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loteModal.id ? { ...basePayload, id: loteModal.id } : basePayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando lote');
      showToast('Lote guardado correctamente.', 'success');
      setLoteModal({ open: false, id: null });
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/monetizacion', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'config', ...config }),
      });
      if (!res.ok) throw new Error('Error guardando configuración');
      showToast('Configuración de Monetización y Calidad AGROPASAPORTE-VE actualizada.', 'success');
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const method = planModal.id ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/monetizacion', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          planModal.id
            ? { resource: 'plan', id: planModal.id, ...planForm }
            : { resource: 'plan', ...planForm }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando plan');
      showToast('Plan de monetización guardado.', 'success');
      setPlanModal({ open: false, id: null });
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveEmision = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const method = emisionModal.id ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/monetizacion', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          emisionModal.id
            ? { resource: 'emision', id: emisionModal.id, ...emisionForm }
            : { resource: 'emision', ...emisionForm }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando emisión');
      showToast('Registro de emisión/pago guardado.', 'success');
      setEmisionModal({ open: false, id: null });
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      const res = await fetch(confirmDelete.endpoint, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo eliminar');
      showToast(`${confirmDelete.label} eliminado.`, 'success');
      setConfirmDelete(null);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  const empresaMap = new Map(empresas.map((e) => [e.id, e]));
  const loteMap = new Map(lotes.map((l) => [l.id, l]));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-400">
            <ShieldCheck className="w-4 h-4" /> Ente Rector Institucional • SUPER_ADMIN
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Consola Central CRUD &amp; Calidad AGROPASAPORTE-VE
          </h1>
        </div>
      </div>

      {/* Switch de Entorno: Modo Demo <-> Modo Producción */}
      <ProductionSwitchBanner onChanged={() => loadAll(true)} />

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Usuarios" value={String(kpis.totalUsers)} />
        <KpiCard label="Empresas / Fincas" value={String(kpis.totalEmpresas)} />
        <KpiCard label="Lotes QR" value={String(kpis.totalLotes)} />
        <KpiCard label="Sellos Calidad" value={String(kpis.lotesNorven)} accent="emerald" />
        <KpiCard
          label="Ingresos Pagados"
          value={`$${kpis.ingresosPagadosUsd.toFixed(2)}`}
          accent="amber"
        />
        <KpiCard label="Visitas / IPs" value={`${kpis.totalVisitas} / ${kpis.ipsUnicas}`} />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-800 pb-3">
        {(
          [
            { id: 'empresas', label: `Empresas (${empresas.length})`, icon: Building2 },
            { id: 'lotes', label: `Lotes QR (${lotes.length})`, icon: QrCode },
            { id: 'usuarios', label: `Usuarios (${users.length})`, icon: Users },
            { id: 'monetizacion', label: 'Monetización & Calidad', icon: Coins },
            { id: 'emisiones', label: `Emisiones (${emisiones.length})`, icon: Receipt },
            { id: 'bitacora', label: `Bitácora IP (${kpis.totalVisitas})`, icon: Globe2 },
            { id: 'cibersoc', label: 'CiberSOC & API', icon: ShieldAlert },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                tab === item.id
                  ? 'bg-emerald-500 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB: EMPRESAS */}
      {tab === 'empresas' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">Gestión de Empresas y Fincas</h2>
            <button
              type="button"
              onClick={() => {
                setEmpresaForm({
                  userId: users[0]?.id || '',
                  nombreComercial: '',
                  rif: '',
                  nombreFinca: '',
                  estado: 'Carabobo',
                  municipio: '',
                  altitudMsnm: 200,
                  coordenadasGps: '',
                  logoUrl: '',
                  historiaFinca: '',
                  emailContacto: '',
                  telefono: '',
                  sitioWeb: '',
                  instagram: '',
                  verificadaPorAdmin: true,
                  selloNorven: false,
                  areaHectareas: 4.5,
                  eudrEstado: 'VERIFICADO_DEFORESTACION_CERO',
                });
                setEmpresaModal({ open: true, id: null });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs"
            >
              <Plus className="w-4 h-4" /> Nueva Empresa
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {empresas.map((emp) => (
              <div
                key={emp.id}
                className="rounded-3xl p-5 bg-stone-900/90 border border-stone-800 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    {emp.logoUrl ? (
                      <img src={emp.logoUrl} alt={emp.nombreComercial} className="w-full h-full object-contain" />
                    ) : (
                      <Building2 className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-white truncate">{emp.nombreComercial}</h3>
                    <p className="text-xs text-amber-400 truncate">{emp.nombreFinca} • {emp.rif}</p>
                    <p className="text-xs text-stone-400">
                      {emp.municipio}, {emp.estado} ({emp.altitudMsnm} m.s.n.m.)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleEmpresaField(emp, 'verificadaPorAdmin')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      emp.verificadaPorAdmin
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-stone-950 border-stone-700 text-stone-400'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {emp.verificadaPorAdmin ? 'Verificada CYT' : 'Verificar CYT'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleEmpresaField(emp, 'selloNorven')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      emp.selloNorven
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                        : 'bg-stone-950 border-stone-700 text-stone-400'
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {emp.selloNorven ? 'Calidad AGROPASAPORTE-VE' : 'Otorgar Sello Calidad'}
                  </button>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
                    <TreePine className="w-3.5 h-3.5" /> EUDR {emp.areaHectareas ?? 4.5} ha
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-stone-800">
                  <button
                    type="button"
                    onClick={() => {
                      setEmpresaForm({
                        userId: emp.userId,
                        nombreComercial: emp.nombreComercial,
                        rif: emp.rif,
                        nombreFinca: emp.nombreFinca,
                        estado: emp.estado,
                        municipio: emp.municipio,
                        altitudMsnm: emp.altitudMsnm,
                        coordenadasGps: emp.coordenadasGps || '',
                        logoUrl: emp.logoUrl || '',
                        historiaFinca: emp.historiaFinca || '',
                        emailContacto: emp.emailContacto || '',
                        telefono: emp.telefono || '',
                        sitioWeb: emp.sitioWeb || '',
                        instagram: emp.instagram || '',
                        verificadaPorAdmin: emp.verificadaPorAdmin,
                        selloNorven: emp.selloNorven,
                        areaHectareas: emp.areaHectareas ?? 4.5,
                        eudrEstado: emp.eudrEstado || 'VERIFICADO_DEFORESTACION_CERO',
                      });
                      setEmpresaModal({ open: true, id: emp.id });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-100"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        open: true,
                        endpoint: `/api/admin/empresas?id=${encodeURIComponent(emp.id)}`,
                        label: emp.nombreComercial,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs text-red-400 ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: LOTES */}
      {tab === 'lotes' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">Gestión de Lotes y Pasaportes QR</h2>
            <button
              type="button"
              onClick={() => {
                setLoteForm({
                  empresaId: empresas[0]?.id || '',
                  codigoQr: '',
                  rubro: 'CACAO',
                  variedad: '',
                  fechaCosecha: new Date().toISOString().slice(0, 10),
                  pesoKg: 250,
                  metodoFermentacion: 'Cajones de madera por 6 días',
                  metodoSecado: 'Patio solar natural',
                  humedadFinal: 6.8,
                  puntajeCata: 90,
                  notasCata: '',
                  notasMaestroTostador: '',
                  notasIntegracionBlend: '',
                  estadoEmision: 'ACTIVO',
                  certificadoNorven: false,
                });
                setOrigenMode('single');
                setOrigenRows([
                  { empresaId: empresas[0]?.id || '', porcentaje: 100, aporteSensorial: '' },
                ]);
                setLoteModal({ open: true, id: null });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs"
            >
              <Plus className="w-4 h-4" /> Nuevo Lote
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lotes.map((lote) => {
              const emp = empresaMap.get(lote.empresaId);
              return (
                <div
                  key={lote.id}
                  className="rounded-3xl p-5 bg-stone-900/90 border border-stone-800 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300">
                      {lote.rubro} • {lote.codigoQr}
                    </span>
                    <span className="text-[11px] font-bold text-stone-400">{lote.estadoEmision}</span>
                  </div>
                  <h3 className="font-bold text-white">{lote.variedad}</h3>
                  <p className="text-xs text-stone-400">
                    {emp?.nombreComercial || 'Finca'} • {lote.pesoKg} kg • {lote.fechaCosecha}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-800">
                    <button
                      type="button"
                      onClick={() => toggleLoteNorven(lote)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        lote.certificadoNorven
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : 'bg-stone-950 border-stone-700 text-stone-400'
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      {lote.certificadoNorven ? 'Calidad AGROPASAPORTE-VE' : 'Certificar Calidad'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setQrModal({
                          open: true,
                          codigoQr: lote.codigoQr,
                          nombre: emp?.nombreComercial,
                          rubro: lote.rubro,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-stone-950 font-bold text-xs"
                    >
                      <QrCode className="w-3.5 h-3.5" /> QR Empaque
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setIotModal({
                          open: true,
                          loteId: lote.id,
                          codigoQr: lote.codigoQr,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold text-xs"
                    >
                      <Cpu className="w-3.5 h-3.5" /> IoT
                    </button>
                    <a
                      href={`/p/${encodeURIComponent(lote.codigoQr)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-stone-800 text-stone-200 text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        const existingOrigenes = loteOrigenesList.filter((o) => o.loteId === lote.id);
                        setLoteForm({
                          empresaId: lote.empresaId,
                          codigoQr: lote.codigoQr,
                          rubro: lote.rubro,
                          variedad: lote.variedad,
                          fechaCosecha: lote.fechaCosecha,
                          pesoKg: lote.pesoKg,
                          metodoFermentacion: lote.metodoFermentacion,
                          metodoSecado: lote.metodoSecado,
                          humedadFinal: lote.humedadFinal,
                          puntajeCata: lote.puntajeCata ?? 88,
                          notasCata: lote.notasCata,
                          notasMaestroTostador: lote.notasMaestroTostador || '',
                          notasIntegracionBlend: lote.notasIntegracionBlend || '',
                          estadoEmision: lote.estadoEmision,
                          certificadoNorven: lote.certificadoNorven,
                        });
                        if (existingOrigenes.length >= 2) {
                          setOrigenMode('blend');
                          setOrigenRows(
                            existingOrigenes.map((o) => ({
                              empresaId: o.empresaId,
                              porcentaje: o.porcentaje,
                              aporteSensorial: o.aporteSensorial || '',
                            }))
                          );
                        } else {
                          setOrigenMode('single');
                          setOrigenRows([
                            {
                              empresaId: existingOrigenes[0]?.empresaId || lote.empresaId,
                              porcentaje: 100,
                              aporteSensorial: existingOrigenes[0]?.aporteSensorial || '',
                            },
                          ]);
                        }
                        setLoteModal({ open: true, id: lote.id });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-800 text-stone-200 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          open: true,
                          endpoint: `/api/admin/lotes?id=${encodeURIComponent(lote.id)}`,
                          label: lote.codigoQr,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-500/10 text-red-400 text-xs ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: USUARIOS */}
      {tab === 'usuarios' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">Gestión de Usuarios (CRUD)</h2>
            <button
              type="button"
              onClick={() => {
                setUserForm({
                  name: '',
                  email: '',
                  role: 'PRODUCER',
                  activo: true,
                  emailContacto: '',
                  telefono: '',
                  sitioWeb: '',
                  instagram: '',
                  facebook: '',
                  xTwitter: '',
                  tiktok: '',
                });
                setUserModal({ open: true, id: null });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs"
            >
              <Plus className="w-4 h-4" /> Nuevo Usuario
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {users.map((u) => (
              <div
                key={u.id}
                className="rounded-3xl p-5 bg-stone-900/90 border border-stone-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-white truncate">{u.name || 'Sin nombre'}</h3>
                    <p className="text-xs text-stone-400 truncate">{u.email}</p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      u.role === 'SUPER_ADMIN'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {u.role}
                  </span>
                </div>
                <div className="text-xs text-stone-400 space-y-0.5">
                  {u.sitioWeb && <p className="truncate">Web: {u.sitioWeb}</p>}
                  {u.instagram && <p className="truncate">IG: {u.instagram}</p>}
                  <p>Estado: {u.activo ? 'Activo' : 'Suspendido'}</p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-stone-800">
                  <button
                    type="button"
                    onClick={() => {
                      setUserForm({
                        name: u.name || '',
                        email: u.email,
                        role: u.role,
                        activo: u.activo,
                        emailContacto: u.emailContacto || '',
                        telefono: u.telefono || '',
                        sitioWeb: u.sitioWeb || '',
                        instagram: u.instagram || '',
                        facebook: u.facebook || '',
                        xTwitter: u.xTwitter || '',
                        tiktok: u.tiktok || '',
                      });
                      setUserModal({ open: true, id: u.id });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-800 text-stone-100 text-xs font-semibold"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                  {u.id !== 'super-admin-cyt' && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          open: true,
                          endpoint: `/api/admin/users?id=${encodeURIComponent(u.id)}`,
                          label: u.email,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-500/10 text-red-400 text-xs ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MONETIZACIÓN & SELLO CALIDAD AGROPASAPORTE-VE */}
      {tab === 'monetizacion' && (
        <div className="space-y-6">
          {/* Widget Tasa Oficial BCV (ve.dolarapi.com) */}
          <div className="rounded-2xl p-4 bg-stone-900/90 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Referencia Cambiaria Oficial (ve.dolarapi.com)
              </p>
              <p className="text-sm font-bold text-white">
                {tasaBcv.ok && tasaBcv.promedio
                  ? `1 USD = Bs. ${tasaBcv.promedio.toFixed(2)}`
                  : 'Tasa oficial BCV no disponible en este entorno (se usará en producción)'}
              </p>
              {tasaBcv.fechaActualizacion && (
                <p className="text-[11px] text-stone-400">
                  Actualizado: {new Date(tasaBcv.fechaActualizacion).toLocaleString('es-VE')}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={async () => {
                const r = await fetch('/api/tasa-oficial');
                const t = await r.json();
                setTasaBcv({ ok: t.ok, promedio: t.promedio, fechaActualizacion: t.fechaActualizacion });
                showToast(
                  t.ok && t.promedio
                    ? `Tasa BCV actualizada: Bs. ${t.promedio.toFixed(2)}`
                    : 'No se pudo consultar ve.dolarapi.com en este momento.',
                  t.ok ? 'success' : 'warning'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-300 border border-stone-700 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Actualizar Tasa BCV
            </button>
          </div>

          <form
            onSubmit={saveConfig}
            className="rounded-3xl p-6 bg-stone-900/90 border border-emerald-500/30 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Motor de Monetización &amp; Calidad Internacional AGROPASAPORTE-VE
                </h2>
                <p className="text-xs text-stone-400">
                  Activa o desactiva la monetización global cuando el sistema pase de lanzamiento gratuito a
                  operación autosustentable.
                </p>
              </div>
              <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-stone-950 border border-stone-700 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={config.monetizacionActiva}
                  onChange={(e) => setConfig({ ...config, monetizacionActiva: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                <span className="text-xs font-bold text-white">
                  {config.monetizacionActiva ? 'Monetización ACTIVA' : 'Modo Gratuito (Lanzamiento)'}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Modo de Cobro</label>
                <select
                  value={config.modoCobro}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      modoCobro: e.target.value as 'POR_LOTE' | 'SUSCRIPCION' | 'HIBRIDO',
                    })
                  }
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="POR_LOTE">Por Emisión de Lote</option>
                  <option value="SUSCRIPCION">Suscripción Mensual</option>
                  <option value="HIBRIDO">Híbrido (Lote + Sello Calidad AGROPASAPORTE-VE)</option>
                </select>
              </div>

              <Field
                label="Tarifa Base Pasaporte (USD)"
                type="number"
                step="0.5"
                value={String(config.precioBasePasaporteUsd)}
                onChange={(v) => setConfig({ ...config, precioBasePasaporteUsd: Number(v) || 0 })}
              />
              <Field
                label="Tarifa Sello Calidad AGROPASAPORTE-VE (USD)"
                type="number"
                step="0.5"
                value={String(config.precioSelloNorvenUsd)}
                onChange={(v) => setConfig({ ...config, precioSelloNorvenUsd: Number(v) || 0 })}
              />
              <Field
                label="Nombre Oficial del Sello"
                value={config.nombreSello}
                onChange={(v) => setConfig({ ...config, nombreSello: v })}
              />
              <div className="sm:col-span-2">
                <Field
                  label="Mensaje visible en Panel de Productores"
                  value={config.mensajePasarela}
                  onChange={(v) => setConfig({ ...config, mensajePasarela: v })}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs"
              >
                <Save className="w-4 h-4" /> Guardar Configuración Global
              </button>
            </div>
          </form>

          {/* Planes CRUD */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-white">Planes de Monetización y Certificación</h3>
              <button
                type="button"
                onClick={() => {
                  setPlanForm({
                    nombre: '',
                    codigo: '',
                    descripcion: '',
                    precioUsd: 10,
                    tipo: 'POR_LOTE',
                    incluyeSelloNorven: false,
                    activo: true,
                  });
                  setPlanModal({ open: true, id: null });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs"
              >
                <Plus className="w-4 h-4" /> Nuevo Plan
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {planes.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-3xl p-5 bg-stone-900/90 border border-stone-800 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-amber-400">{plan.codigo}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          plan.activo
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        {plan.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <h4 className="font-bold text-white">{plan.nombre}</h4>
                    <p className="text-2xl font-black text-amber-300">
                      ${plan.precioUsd.toFixed(2)} <span className="text-xs font-normal text-stone-400">USD</span>
                    </p>
                    {tasaBcv.ok && tasaBcv.promedio && (
                      <p className="text-xs font-semibold text-emerald-300">
                        ≈ Bs. {(plan.precioUsd * tasaBcv.promedio).toFixed(2)} (Tasa Oficial BCV)
                      </p>
                    )}
                    <p className="text-xs text-stone-400 leading-relaxed">{plan.descripcion}</p>
                    {plan.incluyeSelloNorven && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                        <BadgeCheck className="w-3.5 h-3.5" /> Incluye Calidad AGROPASAPORTE-VE
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-stone-800">
                    <button
                      type="button"
                      onClick={() => {
                        setPlanForm({
                          nombre: plan.nombre,
                          codigo: plan.codigo,
                          descripcion: plan.descripcion,
                          precioUsd: plan.precioUsd,
                          tipo: plan.tipo,
                          incluyeSelloNorven: plan.incluyeSelloNorven,
                          activo: plan.activo,
                        });
                        setPlanModal({ open: true, id: plan.id });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-800 text-stone-100 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          open: true,
                          endpoint: `/api/admin/monetizacion?resource=plan&id=${encodeURIComponent(plan.id)}`,
                          label: plan.nombre,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-500/10 text-red-400 text-xs ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: EMISIONES */}
      {tab === 'emisiones' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">Control de Emisiones y Pagos de Pasaportes</h2>
            <button
              type="button"
              onClick={() => {
                setEmisionForm({
                  loteId: lotes[0]?.id || '',
                  empresaId: empresas[0]?.id || '',
                  planId: planes[0]?.id || '',
                  montoUsd: 0,
                  estadoPago: 'EXONERADO',
                  metodoPago: 'TRANSFERENCIA',
                  referenciaPago: '',
                  certificadoInternacional: false,
                  observaciones: '',
                });
                setEmisionModal({ open: true, id: null });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs"
            >
              <Plus className="w-4 h-4" /> Registrar Emisión
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {emisiones.map((em) => {
              const lote = loteMap.get(em.loteId);
              const emp = empresaMap.get(em.empresaId);
              return (
                <div
                  key={em.id}
                  className="rounded-3xl p-5 bg-stone-900/90 border border-stone-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-amber-300">
                      {lote?.codigoQr || em.loteId}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        em.estadoPago === 'PAGADO'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : em.estadoPago === 'PENDIENTE'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-stone-800 text-stone-300'
                      }`}
                    >
                      {em.estadoPago} • ${em.montoUsd.toFixed(2)} USD
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white">{emp?.nombreComercial || em.empresaId}</p>
                  <p className="text-xs text-stone-400">
                    Método: {em.metodoPago} {em.referenciaPago ? `• Ref: ${em.referenciaPago}` : ''}
                  </p>
                  <div className="flex items-center gap-2 pt-2 border-t border-stone-800">
                    <button
                      type="button"
                      onClick={() => {
                        setEmisionForm({
                          loteId: em.loteId,
                          empresaId: em.empresaId,
                          planId: em.planId || '',
                          montoUsd: em.montoUsd,
                          estadoPago: em.estadoPago,
                          metodoPago: em.metodoPago,
                          referenciaPago: em.referenciaPago || '',
                          certificadoInternacional: em.certificadoInternacional,
                          observaciones: em.observaciones || '',
                        });
                        setEmisionModal({ open: true, id: em.id });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-800 text-stone-100 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          open: true,
                          endpoint: `/api/admin/monetizacion?resource=emision&id=${encodeURIComponent(em.id)}`,
                          label: `Emisión ${lote?.codigoQr || em.id}`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-500/10 text-red-400 text-xs ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: BITÁCORA IP */}
      {tab === 'bitacora' && <AdminBitacoraTab />}

      {/* TAB: CIBERSOC & API */}
      {tab === 'cibersoc' && (
        <AdminSecuritySocTab
          lotesCodes={lotes.map((l) => ({
            codigoQr: l.codigoQr,
            variedad: l.variedad,
            pesoKg: l.pesoKg,
          }))}
        />
      )}

      {/* MODAL USUARIO */}
      {userModal.open && (
        <ModalWrapper
          title={userModal.id ? 'Editar Usuario' : 'Nuevo Usuario'}
          onClose={() => setUserModal({ open: false, id: null })}
        >
          <form onSubmit={saveUser} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field
                label="Nombre"
                value={userForm.name}
                onChange={(v) => setUserForm({ ...userForm, name: v })}
              />
              <Field
                label="Correo Principal *"
                type="email"
                required
                value={userForm.email}
                onChange={(v) => setUserForm({ ...userForm, email: v })}
              />
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Rol</label>
                <select
                  value={userForm.role}
                  onChange={(e) =>
                    setUserForm({ ...userForm, role: e.target.value as 'PRODUCER' | 'SUPER_ADMIN' })
                  }
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="PRODUCER">PRODUCER</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
              <Field
                label="Correo Contacto"
                value={userForm.emailContacto}
                onChange={(v) => setUserForm({ ...userForm, emailContacto: v })}
              />
              <Field
                label="Teléfono"
                value={userForm.telefono}
                onChange={(v) => setUserForm({ ...userForm, telefono: v })}
              />
              <Field
                label="Página Web"
                value={userForm.sitioWeb}
                onChange={(v) => setUserForm({ ...userForm, sitioWeb: v })}
              />
              <Field
                label="Instagram"
                value={userForm.instagram}
                onChange={(v) => setUserForm({ ...userForm, instagram: v })}
              />
              <Field
                label="TikTok"
                value={userForm.tiktok}
                onChange={(v) => setUserForm({ ...userForm, tiktok: v })}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-200">
              <input
                type="checkbox"
                checked={userForm.activo}
                onChange={(e) => setUserForm({ ...userForm, activo: e.target.checked })}
                className="accent-emerald-500"
              />
              Cuenta Activa
            </label>
            <ModalActions saving={saving} onCancel={() => setUserModal({ open: false, id: null })} />
          </form>
        </ModalWrapper>
      )}

      {/* MODAL EMPRESA */}
      {empresaModal.open && (
        <ModalWrapper
          title={empresaModal.id ? 'Editar Empresa / Finca' : 'Nueva Empresa / Finca'}
          onClose={() => setEmpresaModal({ open: false, id: null })}
        >
          <form onSubmit={saveEmpresa} className="space-y-3">
            <LogoUploader
              currentUrl={empresaForm.logoUrl}
              onUploaded={(url) => setEmpresaForm({ ...empresaForm, logoUrl: url })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Propietario *</label>
                <select
                  value={empresaForm.userId}
                  onChange={(e) => setEmpresaForm({ ...empresaForm, userId: e.target.value })}
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name || u.email}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label="Nombre Comercial *"
                required
                value={empresaForm.nombreComercial}
                onChange={(v) => setEmpresaForm({ ...empresaForm, nombreComercial: v })}
              />
              <Field
                label="RIF *"
                required
                value={empresaForm.rif}
                onChange={(v) => setEmpresaForm({ ...empresaForm, rif: v })}
              />
              <Field
                label="Finca *"
                required
                value={empresaForm.nombreFinca}
                onChange={(v) => setEmpresaForm({ ...empresaForm, nombreFinca: v })}
              />
              <Field
                label="Estado *"
                required
                value={empresaForm.estado}
                onChange={(v) => setEmpresaForm({ ...empresaForm, estado: v })}
              />
              <Field
                label="Municipio *"
                required
                value={empresaForm.municipio}
                onChange={(v) => setEmpresaForm({ ...empresaForm, municipio: v })}
              />
              <Field
                label="Altitud (m.s.n.m.)"
                type="number"
                value={String(empresaForm.altitudMsnm)}
                onChange={(v) => setEmpresaForm({ ...empresaForm, altitudMsnm: Number(v) || 0 })}
              />
              <div className="sm:col-span-2">
                <GpsMapPickerField
                  value={empresaForm.coordenadasGps}
                  onChange={(coords) => setEmpresaForm((prev) => ({ ...prev, coordenadasGps: coords }))}
                  onGeoResolved={(geo) =>
                    setEmpresaForm((prev) => ({
                      ...prev,
                      altitudMsnm:
                        typeof geo.altitudMsnm === 'number' ? geo.altitudMsnm : prev.altitudMsnm,
                      estado: geo.estado || prev.estado,
                      municipio: geo.municipio || prev.municipio,
                    }))
                  }
                  defaultQueryHint={
                    empresaForm.municipio && empresaForm.estado
                      ? `${empresaForm.municipio}, ${empresaForm.estado}`
                      : ''
                  }
                />
              </div>
              <Field
                label="Correo Contacto"
                value={empresaForm.emailContacto}
                onChange={(v) => setEmpresaForm({ ...empresaForm, emailContacto: v })}
              />
              <Field
                label="Página Web"
                value={empresaForm.sitioWeb}
                onChange={(v) => setEmpresaForm({ ...empresaForm, sitioWeb: v })}
              />
              <Field
                label="Instagram"
                value={empresaForm.instagram}
                onChange={(v) => setEmpresaForm({ ...empresaForm, instagram: v })}
              />
              <Field
                label="Área Parcela EUDR (ha)"
                type="number"
                step="0.1"
                value={String(empresaForm.areaHectareas)}
                onChange={(v) => setEmpresaForm({ ...empresaForm, areaHectareas: Number(v) || 0 })}
              />
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Estado EUDR (UE 2023/1115)
                </label>
                <select
                  value={empresaForm.eudrEstado}
                  onChange={(e) => setEmpresaForm({ ...empresaForm, eudrEstado: e.target.value })}
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="VERIFICADO_DEFORESTACION_CERO">Verificado Deforestación Cero</option>
                  <option value="EN_REVISION_SATELITAL">En Revisión Satelital</option>
                  <option value="PENDIENTE_POLIGONO">Pendiente Polígono GPS</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-200">
                <input
                  type="checkbox"
                  checked={empresaForm.verificadaPorAdmin}
                  onChange={(e) =>
                    setEmpresaForm({ ...empresaForm, verificadaPorAdmin: e.target.checked })
                  }
                  className="accent-emerald-500"
                />
                Verificada por CYT
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
                <input
                  type="checkbox"
                  checked={empresaForm.selloNorven}
                  onChange={(e) => setEmpresaForm({ ...empresaForm, selloNorven: e.target.checked })}
                  className="accent-amber-500"
                />
                Sello CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE
              </label>
            </div>
            <ModalActions saving={saving} onCancel={() => setEmpresaModal({ open: false, id: null })} />
          </form>
        </ModalWrapper>
      )}

      {/* MODAL LOTE */}
      {loteModal.open && (
        <ModalWrapper
          title={loteModal.id ? 'Editar Lote' : 'Nuevo Lote'}
          onClose={() => setLoteModal({ open: false, id: null })}
        >
          <form onSubmit={saveLote} className="space-y-3">
            <LoteOrigenesSelector
              empresas={empresas}
              mode={origenMode}
              onModeChange={(nextMode) => {
                setOrigenMode(nextMode);
                if (nextMode === 'single') {
                  setOrigenRows([
                    {
                      empresaId: origenRows[0]?.empresaId || empresas[0]?.id || '',
                      porcentaje: 100,
                      aporteSensorial: '',
                    },
                  ]);
                } else if (origenRows.length < 2 && empresas.length >= 2) {
                  setOrigenRows([
                    { empresaId: empresas[0].id, porcentaje: 60, aporteSensorial: '' },
                    { empresaId: empresas[1].id, porcentaje: 40, aporteSensorial: '' },
                  ]);
                }
              }}
              origenes={origenRows}
              onOrigenesChange={setOrigenRows}
              notasIntegracionBlend={loteForm.notasIntegracionBlend}
              onNotasIntegracionChange={(val) =>
                setLoteForm({ ...loteForm, notasIntegracionBlend: val })
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Rubro</label>
                <select
                  value={loteForm.rubro}
                  onChange={(e) => setLoteForm({ ...loteForm, rubro: e.target.value as 'CACAO' | 'CAFE' })}
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="CACAO">CACAO</option>
                  <option value="CAFE">CAFE</option>
                </select>
              </div>
              <Field
                label="Código QR"
                value={loteForm.codigoQr}
                onChange={(v) => setLoteForm({ ...loteForm, codigoQr: v })}
                placeholder="Autogenerado si se deja vacío"
              />
              <Field
                label="Variedad *"
                required
                value={loteForm.variedad}
                onChange={(v) => setLoteForm({ ...loteForm, variedad: v })}
              />
              <Field
                label="Fecha Cosecha *"
                type="date"
                required
                value={loteForm.fechaCosecha}
                onChange={(v) => setLoteForm({ ...loteForm, fechaCosecha: v })}
              />
              <Field
                label="Peso (kg)"
                type="number"
                value={String(loteForm.pesoKg)}
                onChange={(v) => setLoteForm({ ...loteForm, pesoKg: Number(v) || 0 })}
              />
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Estado Emisión</label>
                <select
                  value={loteForm.estadoEmision}
                  onChange={(e) =>
                    setLoteForm({
                      ...loteForm,
                      estadoEmision: e.target.value as
                        | 'BORRADOR'
                        | 'ACTIVO'
                        | 'CERTIFICADO'
                        | 'SUSPENDIDO',
                    })
                  }
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="BORRADOR">BORRADOR</option>
                  <option value="ACTIVO">ACTIVO</option>
                  <option value="CERTIFICADO">CERTIFICADO</option>
                  <option value="SUSPENDIDO">SUSPENDIDO</option>
                </select>
              </div>
              <Field
                label="Puntaje Cata"
                type="number"
                step="0.1"
                value={String(loteForm.puntajeCata)}
                onChange={(v) => setLoteForm({ ...loteForm, puntajeCata: Number(v) || 0 })}
              />
            </div>
            <Field
              label="Notas de Cata *"
              required
              value={loteForm.notasCata}
              onChange={(v) => setLoteForm({ ...loteForm, notasCata: v })}
            />
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <input
                type="checkbox"
                checked={loteForm.certificadoNorven}
                onChange={(e) => setLoteForm({ ...loteForm, certificadoNorven: e.target.checked })}
                className="accent-emerald-500"
              />
              Asignar Sello CALIDAD AGROPASAPORTE-VE
            </label>
            <ModalActions saving={saving} onCancel={() => setLoteModal({ open: false, id: null })} />
          </form>
        </ModalWrapper>
      )}

      {/* MODAL PLAN */}
      {planModal.open && (
        <ModalWrapper
          title={planModal.id ? 'Editar Plan de Monetización' : 'Nuevo Plan de Monetización'}
          onClose={() => setPlanModal({ open: false, id: null })}
        >
          <form onSubmit={savePlan} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field
                label="Nombre *"
                required
                value={planForm.nombre}
                onChange={(v) => setPlanForm({ ...planForm, nombre: v })}
              />
              <Field
                label="Código *"
                required
                value={planForm.codigo}
                onChange={(v) => setPlanForm({ ...planForm, codigo: v })}
              />
              <Field
                label="Precio USD *"
                type="number"
                step="0.5"
                required
                value={String(planForm.precioUsd)}
                onChange={(v) => setPlanForm({ ...planForm, precioUsd: Number(v) || 0 })}
              />
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Tipo</label>
                <select
                  value={planForm.tipo}
                  onChange={(e) =>
                    setPlanForm({
                      ...planForm,
                      tipo: e.target.value as
                        | 'POR_LOTE'
                        | 'SUSCRIPCION_MENSUAL'
                        | 'CERTIFICACION_NORVEN',
                    })
                  }
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="POR_LOTE">Por Lote</option>
                  <option value="SUSCRIPCION_MENSUAL">Suscripción Mensual</option>
                  <option value="CERTIFICACION_NORVEN">Certificación Calidad AGROPASAPORTE-VE</option>
                </select>
              </div>
            </div>
            <Field
              label="Descripción"
              value={planForm.descripcion}
              onChange={(v) => setPlanForm({ ...planForm, descripcion: v })}
            />
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-stone-200">
                <input
                  type="checkbox"
                  checked={planForm.incluyeSelloNorven}
                  onChange={(e) => setPlanForm({ ...planForm, incluyeSelloNorven: e.target.checked })}
                  className="accent-emerald-500"
                />
                Incluye Sello CALIDAD AGROPASAPORTE-VE
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-stone-200">
                <input
                  type="checkbox"
                  checked={planForm.activo}
                  onChange={(e) => setPlanForm({ ...planForm, activo: e.target.checked })}
                  className="accent-emerald-500"
                />
                Plan Activo
              </label>
            </div>
            <ModalActions saving={saving} onCancel={() => setPlanModal({ open: false, id: null })} />
          </form>
        </ModalWrapper>
      )}

      {/* MODAL EMISION */}
      {emisionModal.open && (
        <ModalWrapper
          title={emisionModal.id ? 'Editar Emisión / Pago' : 'Registrar Emisión / Pago'}
          onClose={() => setEmisionModal({ open: false, id: null })}
        >
          <form onSubmit={saveEmision} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Lote *</label>
                <select
                  value={emisionForm.loteId}
                  onChange={(e) => setEmisionForm({ ...emisionForm, loteId: e.target.value })}
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  {lotes.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.codigoQr} ({l.variedad})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Empresa *</label>
                <select
                  value={emisionForm.empresaId}
                  onChange={(e) => setEmisionForm({ ...emisionForm, empresaId: e.target.value })}
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  {empresas.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nombreComercial}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label="Monto USD"
                type="number"
                step="0.5"
                value={String(emisionForm.montoUsd)}
                onChange={(v) => setEmisionForm({ ...emisionForm, montoUsd: Number(v) || 0 })}
              />
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">Estado de Pago</label>
                <select
                  value={emisionForm.estadoPago}
                  onChange={(e) =>
                    setEmisionForm({
                      ...emisionForm,
                      estadoPago: e.target.value as 'EXONERADO' | 'PENDIENTE' | 'PAGADO' | 'ANULADO',
                    })
                  }
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="EXONERADO">EXONERADO</option>
                  <option value="PENDIENTE">PENDIENTE</option>
                  <option value="PAGADO">PAGADO</option>
                  <option value="ANULADO">ANULADO</option>
                </select>
              </div>
              <Field
                label="Método de Pago"
                value={emisionForm.metodoPago}
                onChange={(v) => setEmisionForm({ ...emisionForm, metodoPago: v })}
              />
              <Field
                label="Referencia"
                value={emisionForm.referenciaPago}
                onChange={(v) => setEmisionForm({ ...emisionForm, referenciaPago: v })}
              />
            </div>
            <ModalActions saving={saving} onCancel={() => setEmisionModal({ open: false, id: null })} />
          </form>
        </ModalWrapper>
      )}

      <QrCodeModal
        open={qrModal.open}
        codigoQr={qrModal.codigoQr}
        nombreComercial={qrModal.nombre}
        rubro={qrModal.rubro}
        onClose={() => setQrModal({ open: false, codigoQr: '' })}
      />

      <IotConnectModal
        open={iotModal.open}
        loteId={iotModal.loteId}
        codigoQr={iotModal.codigoQr}
        onClose={() => setIotModal({ open: false, loteId: '', codigoQr: '' })}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete?.open)}
        title="Confirmar Eliminación"
        description={`¿Eliminar "${confirmDelete?.label}" de forma permanente?`}
        confirmLabel="Eliminar"
        loading={saving}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

function KpiCard({
  label,
  value,
  accent = 'default',
}: {
  label: string;
  value: string;
  accent?: 'default' | 'emerald' | 'amber';
}) {
  const color =
    accent === 'emerald'
      ? 'text-emerald-400'
      : accent === 'amber'
        ? 'text-amber-400'
        : 'text-white';
  return (
    <div className="rounded-2xl p-4 bg-stone-900/90 border border-stone-800">
      <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider truncate">
        {label}
      </p>
      <p className={`text-xl sm:text-2xl font-black mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function ModalWrapper({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-stone-700 bg-stone-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ saving, onCancel }: { saving: boolean; onCancel: () => void }) {
  return (
    <div className="flex justify-end gap-2 pt-3 border-t border-stone-800">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs"
      >
        {saving ? 'Guardando...' : 'Guardar'}
      </button>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
  step,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  step?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-stone-300 mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        step={step}
        className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
      />
    </div>
  );
}
