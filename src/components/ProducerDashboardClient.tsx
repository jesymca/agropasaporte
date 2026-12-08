'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Sprout,
  QrCode,
  Building2,
  UserCircle2,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  ShieldCheck,
  BadgeCheck,
  Loader2,
  Save,
  X,
  Cpu,
  TreePine,
} from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { LogoUploader } from '@/components/LogoUploader';
import { QrCodeModal } from '@/components/QrCodeModal';
import { LoteOrigenesSelector, type OrigenRow } from '@/components/LoteOrigenesSelector';
import { GpsMapPickerField } from '@/components/GpsMapPickerField';
import { IotConnectModal } from '@/components/IotConnectModal';

interface UserProfile {
  id: string;
  name: string | null;
  email: string;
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

interface Empresa {
  id: string;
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
  facebook: string | null;
  xTwitter: string | null;
  tiktok: string | null;
  linkedin: string | null;
  youtube: string | null;
  verificadaPorAdmin: boolean;
  selloNorven: boolean;
  areaHectareas?: number;
  eudrEstado?: string;
}

interface Lote {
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
  estadoEmision: string;
  certificadoNorven: boolean;
}

interface LoteOrigenRecord {
  id: string;
  loteId: string;
  empresaId: string;
  porcentaje: number;
  aporteSensorial: string | null;
  orden: number;
}

interface ConfigSistema {
  monetizacionActiva: boolean;
  precioBasePasaporteUsd: number;
  nombreSello: string;
  mensajePasarela: string;
}

export function ProducerDashboardClient({ initialTab = 'lotes' }: { initialTab?: string }) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'lotes' | 'empresas' | 'perfil'>(
    initialTab === 'empresas' ? 'empresas' : initialTab === 'perfil' ? 'perfil' : 'lotes'
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loteOrigenesList, setLoteOrigenesList] = useState<LoteOrigenRecord[]>([]);
  const [config, setConfig] = useState<ConfigSistema | null>(null);
  const [tasaBcv, setTasaBcv] = useState<number | null>(null);

  // Modales QR & Confirmación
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
    type: 'lote' | 'empresa';
    id: string;
    label: string;
  } | null>(null);

  // Formulario Perfil Estratégico
  const [perfilForm, setPerfilForm] = useState({
    name: '',
    emailContacto: '',
    telefono: '',
    sitioWeb: '',
    instagram: '',
    facebook: '',
    xTwitter: '',
    tiktok: '',
    linkedin: '',
    youtube: '',
  });

  // Modal/Form Empresa
  const [empresaModalOpen, setEmpresaModalOpen] = useState(false);
  const [editingEmpresaId, setEditingEmpresaId] = useState<string | null>(null);
  const [empresaForm, setEmpresaForm] = useState({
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
    facebook: '',
    xTwitter: '',
    tiktok: '',
    linkedin: '',
    youtube: '',
    areaHectareas: 4.5,
    eudrEstado: 'VERIFICADO_DEFORESTACION_CERO',
  });

  // Modal/Form Lote
  const [loteModalOpen, setLoteModalOpen] = useState(false);
  const [editingLoteId, setEditingLoteId] = useState<string | null>(null);
  const [loteForm, setLoteForm] = useState({
    empresaId: '',
    codigoQr: '',
    rubro: 'CACAO' as 'CACAO' | 'CAFE',
    variedad: '',
    fechaCosecha: new Date().toISOString().slice(0, 10),
    pesoKg: 250,
    metodoFermentacion: '',
    metodoSecado: '',
    humedadFinal: 6.8,
    puntajeCata: 88.5,
    notasCata: '',
    notasMaestroTostador: '',
    notasIntegracionBlend: '',
  });
  const [origenMode, setOrigenMode] = useState<'single' | 'blend'>('single');
  const [origenRows, setOrigenRows] = useState<OrigenRow[]>([]);

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
      const res = await fetch('/api/producer/profile');
      if (!res.ok) throw new Error('Error cargando datos del productor');
      const data = await res.json();
      setUser(data.user);
      setEmpresas(data.empresas || []);
      setLotes(data.lotes || []);
      setLoteOrigenesList(data.loteOrigenes || []);
      setConfig(data.config || null);

      fetch('/api/tasa-oficial')
        .then((r) => (r.ok ? r.json() : null))
        .then((t) => {
          if (t?.ok && t?.promedio) setTasaBcv(t.promedio);
        })
        .catch(() => {});

      if (data.user) {
        setPerfilForm({
          name: data.user.name || '',
          emailContacto: data.user.emailContacto || '',
          telefono: data.user.telefono || '',
          sitioWeb: data.user.sitioWeb || '',
          instagram: data.user.instagram || '',
          facebook: data.user.facebook || '',
          xTwitter: data.user.xTwitter || '',
          tiktok: data.user.tiktok || '',
          linkedin: data.user.linkedin || '',
          youtube: data.user.youtube || '',
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error cargando datos', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavePerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/producer/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(perfilForm),
      });
      if (!res.ok) throw new Error('No se pudo actualizar el perfil estratégico');
      showToast('Información estratégica actualizada correctamente.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error guardando perfil', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openNewEmpresa = () => {
    setEditingEmpresaId(null);
    setEmpresaForm({
      nombreComercial: '',
      rif: '',
      nombreFinca: '',
      estado: 'Carabobo',
      municipio: '',
      altitudMsnm: 200,
      coordenadasGps: '',
      logoUrl: '',
      historiaFinca: '',
      emailContacto: perfilForm.emailContacto || user?.email || '',
      telefono: perfilForm.telefono || '',
      sitioWeb: perfilForm.sitioWeb || '',
      instagram: perfilForm.instagram || '',
      facebook: perfilForm.facebook || '',
      xTwitter: perfilForm.xTwitter || '',
      tiktok: perfilForm.tiktok || '',
      linkedin: perfilForm.linkedin || '',
      youtube: perfilForm.youtube || '',
      areaHectareas: 4.5,
      eudrEstado: 'VERIFICADO_DEFORESTACION_CERO',
    });
    setEmpresaModalOpen(true);
  };

  const openEditEmpresa = (emp: Empresa) => {
    setEditingEmpresaId(emp.id);
    setEmpresaForm({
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
      facebook: emp.facebook || '',
      xTwitter: emp.xTwitter || '',
      tiktok: emp.tiktok || '',
      linkedin: emp.linkedin || '',
      youtube: emp.youtube || '',
      areaHectareas: emp.areaHectareas ?? 4.5,
      eudrEstado: emp.eudrEstado || 'VERIFICADO_DEFORESTACION_CERO',
    });
    setEmpresaModalOpen(true);
  };

  const handleSaveEmpresa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const method = editingEmpresaId ? 'PUT' : 'POST';
      const payload = editingEmpresaId ? { ...empresaForm, id: editingEmpresaId } : empresaForm;
      const res = await fetch('/api/producer/empresas', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando finca/empresa');
      showToast(
        editingEmpresaId ? 'Finca actualizada correctamente.' : 'Finca registrada correctamente.',
        'success'
      );
      setEmpresaModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error guardando empresa', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openNewLote = () => {
    if (empresas.length === 0) {
      showToast('Primero debes registrar al menos una Finca o Empresa.', 'warning');
      setTab('empresas');
      return;
    }
    setEditingLoteId(null);
    setLoteForm({
      empresaId: empresas[0].id,
      codigoQr: '',
      rubro: 'CACAO',
      variedad: '',
      fechaCosecha: new Date().toISOString().slice(0, 10),
      pesoKg: 250,
      metodoFermentacion: 'Cajones de madera por 6 días',
      metodoSecado: 'Patio solar natural',
      humedadFinal: 6.8,
      puntajeCata: 89,
      notasCata: '',
      notasMaestroTostador: '',
      notasIntegracionBlend: '',
    });
    setOrigenMode('single');
    setOrigenRows([{ empresaId: empresas[0].id, porcentaje: 100, aporteSensorial: '' }]);
    setLoteModalOpen(true);
  };

  const openEditLote = (lote: Lote) => {
    const existingOrigenes = loteOrigenesList.filter((o) => o.loteId === lote.id);
    setEditingLoteId(lote.id);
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
    setLoteModalOpen(true);
  };

  const handleSaveLote = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = origenRows.reduce((acc, r) => acc + (Number(r.porcentaje) || 0), 0);
    if (origenMode === 'blend' && Math.abs(total - 100) > 0.01) {
      showToast(`La mezcla debe sumar exactamente 100% (actual: ${total}%).`, 'warning');
      return;
    }
    setSaving(true);
    try {
      const method = editingLoteId ? 'PUT' : 'POST';
      const leadEmpresaId = origenRows[0]?.empresaId || loteForm.empresaId;
      const basePayload = {
        ...loteForm,
        empresaId: leadEmpresaId,
        origenes: origenRows,
      };
      const payload = editingLoteId ? { ...basePayload, id: editingLoteId } : basePayload;
      const res = await fetch('/api/producer/lotes', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando lote');
      showToast(
        editingLoteId ? 'Lote actualizado.' : `Pasaporte ${data.lote.codigoQr} emitido exitosamente.`,
        'success'
      );
      setLoteModalOpen(false);
      await loadData(true);
      if (!editingLoteId && data.lote?.codigoQr) {
        const emp = empresas.find((x) => x.id === data.lote.empresaId);
        setQrModal({
          open: true,
          codigoQr: data.lote.codigoQr,
          nombre: emp?.nombreComercial,
          rubro: data.lote.rubro,
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error guardando lote', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      const endpoint =
        confirmDelete.type === 'lote'
          ? `/api/producer/lotes?id=${encodeURIComponent(confirmDelete.id)}`
          : `/api/producer/empresas?id=${encodeURIComponent(confirmDelete.id)}`;
      const res = await fetch(endpoint, { method: 'DELETE' });
      if (!res.ok) throw new Error('No se pudo eliminar el registro');
      showToast(`${confirmDelete.label} eliminado correctamente.`, 'success');
      setConfirmDelete(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  const empresaMap = new Map(empresas.map((e) => [e.id, e]));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Panel del Productor Exportador
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Bienvenido, {user?.name || user?.email}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openNewEmpresa}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-bold text-stone-100 transition"
          >
            <Building2 className="w-4 h-4 text-amber-400" />
            Nueva Finca
          </button>
          <button
            type="button"
            onClick={openNewLote}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-extrabold transition shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-4 h-4" />
            Emitir Pasaporte QR
          </button>
        </div>
      </div>

      {/* Banner de Estado de Emisión / Monetización */}
      {config && (
        <div
          className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
            config.monetizacionActiva
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <BadgeCheck className="w-4 h-4 shrink-0" />
            <span>
              <strong>Estado de Emisión:</strong> {config.mensajePasarela}
            </span>
          </div>
          <span className="font-mono font-bold shrink-0 text-right">
            {config.monetizacionActiva ? (
              <>
                Tarifa base: ${config.precioBasePasaporteUsd.toFixed(2)} USD
                {tasaBcv ? ` (≈ Bs. ${(config.precioBasePasaporteUsd * tasaBcv).toFixed(2)})` : ''} / lote
              </>
            ) : (
              <>
                Emisión $0.00 USD (Exonerado)
                {tasaBcv ? ` • BCV: Bs. ${tasaBcv.toFixed(2)}` : ''}
              </>
            )}
          </span>
        </div>
      )}

      {/* Tabs Responsive */}
      <div className="flex flex-wrap gap-2 border-b border-stone-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('lotes')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            tab === 'lotes'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
          }`}
        >
          <QrCode className="w-4 h-4" />
          Lotes &amp; QR ({lotes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('empresas')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            tab === 'empresas'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Fincas / Empresas ({empresas.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('perfil')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            tab === 'perfil'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
          }`}
        >
          <UserCircle2 className="w-4 h-4" />
          Mi Perfil Estratégico
        </button>
      </div>

      {/* TAB 1: LOTES */}
      {tab === 'lotes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lotes.length === 0 ? (
            <div className="md:col-span-2 rounded-3xl border border-dashed border-stone-700 p-10 text-center space-y-3">
              <Sprout className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-sm font-semibold text-stone-200">
                Aún no has emitido pasaportes digitales.
              </p>
              <button
                type="button"
                onClick={openNewLote}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-stone-950 font-bold text-xs"
              >
                <Plus className="w-4 h-4" />
                Crear Primer Lote
              </button>
            </div>
          ) : (
            lotes.map((lote) => {
              const emp = empresaMap.get(lote.empresaId);
              return (
                <div
                  key={lote.id}
                  className="rounded-3xl p-5 bg-stone-900/90 border border-stone-800 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {lote.rubro} • {lote.codigoQr}
                      </span>
                      {lote.certificadoNorven && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          CALIDAD AGROPASAPORTE-VE
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-white">{lote.variedad}</h3>
                    <p className="text-xs text-stone-400">
                      {emp?.nombreComercial || 'Finca'} • Cosecha {lote.fechaCosecha} • {lote.pesoKg} kg
                    </p>
                    <p className="text-xs text-stone-300 line-clamp-2 italic">“{lote.notasCata}”</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-800">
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
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs transition"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Generar QR Empaque
                    </button>
                    <a
                      href={`/p/${encodeURIComponent(lote.codigoQr)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-xs transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Pasaporte
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setIotModal({
                          open: true,
                          loteId: lote.id,
                          codigoQr: lote.codigoQr,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-semibold text-xs transition"
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      Sensores IoT
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditLote(lote)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          open: true,
                          type: 'lote',
                          id: lote.id,
                          label: `Lote ${lote.codigoQr}`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs transition ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: EMPRESAS / FINCAS */}
      {tab === 'empresas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {empresas.map((emp) => (
            <div
              key={emp.id}
              className="rounded-3xl p-5 bg-stone-900/90 border border-stone-800 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {emp.logoUrl ? (
                    <img
                      src={emp.logoUrl}
                      alt={emp.nombreComercial}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Building2 className="w-8 h-8 text-stone-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {emp.verificadaPorAdmin && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Verificada CYT
                      </span>
                    )}
                    {emp.selloNorven && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        CALIDAD AGROPASAPORTE-VE
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <TreePine className="w-3 h-3" /> EUDR {emp.areaHectareas ?? 4.5} ha
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white truncate">{emp.nombreComercial}</h3>
                  <p className="text-xs text-amber-400 truncate">{emp.nombreFinca}</p>
                  <p className="text-xs text-stone-400">
                    {emp.municipio}, {emp.estado} • {emp.altitudMsnm} m.s.n.m. • RIF: {emp.rif}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => openEditEmpresa(emp)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar Finca &amp; Redes
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDelete({
                      open: true,
                      type: 'empresa',
                      id: emp.id,
                      label: emp.nombreComercial,
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs transition ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: PERFIL ESTRATÉGICO DEL USUARIO */}
      {tab === 'perfil' && (
        <form
          onSubmit={handleSavePerfil}
          className="rounded-3xl p-6 bg-stone-900/90 border border-stone-800 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-white">Información Estratégica del Usuario</h2>
            <p className="text-xs text-stone-400">
              Actualiza tus correos comerciales, sitio web y redes sociales para tus pasaportes y
              ruedas de negocio internacionales.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <InputField
              label="Nombre / Razón Social"
              value={perfilForm.name}
              onChange={(v) => setPerfilForm({ ...perfilForm, name: v })}
            />
            <InputField
              label="Correo Comercial / Exportación"
              type="email"
              value={perfilForm.emailContacto}
              onChange={(v) => setPerfilForm({ ...perfilForm, emailContacto: v })}
              placeholder="ventas@finca.ve"
            />
            <InputField
              label="Teléfono / WhatsApp"
              value={perfilForm.telefono}
              onChange={(v) => setPerfilForm({ ...perfilForm, telefono: v })}
              placeholder="+58 412-0000000"
            />
            <InputField
              label="Página Web"
              value={perfilForm.sitioWeb}
              onChange={(v) => setPerfilForm({ ...perfilForm, sitioWeb: v })}
              placeholder="https://mifinca.ve"
            />
            <InputField
              label="Instagram"
              value={perfilForm.instagram}
              onChange={(v) => setPerfilForm({ ...perfilForm, instagram: v })}
              placeholder="@mifinca.ve"
            />
            <InputField
              label="Facebook"
              value={perfilForm.facebook}
              onChange={(v) => setPerfilForm({ ...perfilForm, facebook: v })}
              placeholder="facebook.com/mifinca"
            />
            <InputField
              label="X / Twitter"
              value={perfilForm.xTwitter}
              onChange={(v) => setPerfilForm({ ...perfilForm, xTwitter: v })}
              placeholder="@mifinca"
            />
            <InputField
              label="TikTok"
              value={perfilForm.tiktok}
              onChange={(v) => setPerfilForm({ ...perfilForm, tiktok: v })}
              placeholder="@mifinca"
            />
            <InputField
              label="LinkedIn"
              value={perfilForm.linkedin}
              onChange={(v) => setPerfilForm({ ...perfilForm, linkedin: v })}
              placeholder="linkedin.com/company/mifinca"
            />
            <InputField
              label="YouTube"
              value={perfilForm.youtube}
              onChange={(v) => setPerfilForm({ ...perfilForm, youtube: v })}
              placeholder="youtube.com/@mifinca"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-sm transition disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Guardar Perfil Estratégico
            </button>
          </div>
        </form>
      )}

      {/* MODAL EMPRESA */}
      {empresaModalOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-stone-700 bg-stone-900 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingEmpresaId ? 'Editar Finca / Empresa' : 'Registrar Finca / Empresa'}
              </h3>
              <button
                type="button"
                onClick={() => setEmpresaModalOpen(false)}
                className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmpresa} className="space-y-4">
              <LogoUploader
                currentUrl={empresaForm.logoUrl}
                onUploaded={(url) => setEmpresaForm({ ...empresaForm, logoUrl: url })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Nombre Comercial *"
                  required
                  value={empresaForm.nombreComercial}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, nombreComercial: v })}
                />
                <InputField
                  label="RIF *"
                  required
                  value={empresaForm.rif}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, rif: v })}
                  placeholder="J-40000000-0"
                />
                <InputField
                  label="Nombre de la Finca *"
                  required
                  value={empresaForm.nombreFinca}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, nombreFinca: v })}
                />
                <InputField
                  label="Estado *"
                  required
                  value={empresaForm.estado}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, estado: v })}
                />
                <InputField
                  label="Municipio / Sector *"
                  required
                  value={empresaForm.municipio}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, municipio: v })}
                />
                <InputField
                  label="Altitud (m.s.n.m.) *"
                  type="number"
                  required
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
                <InputField
                  label="Correo de Contacto"
                  type="email"
                  value={empresaForm.emailContacto}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, emailContacto: v })}
                />
                <InputField
                  label="Teléfono / WhatsApp"
                  value={empresaForm.telefono}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, telefono: v })}
                />
                <InputField
                  label="Página Web"
                  value={empresaForm.sitioWeb}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, sitioWeb: v })}
                />
                <InputField
                  label="Instagram"
                  value={empresaForm.instagram}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, instagram: v })}
                />
                <InputField
                  label="Facebook"
                  value={empresaForm.facebook}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, facebook: v })}
                />
                <InputField
                  label="X / Twitter"
                  value={empresaForm.xTwitter}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, xTwitter: v })}
                />
                <InputField
                  label="TikTok"
                  value={empresaForm.tiktok}
                  onChange={(v) => setEmpresaForm({ ...empresaForm, tiktok: v })}
                />
                <InputField
                  label="Área de Parcela EUDR (Hectáreas)"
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

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Historia de la Finca
                </label>
                <textarea
                  rows={3}
                  value={empresaForm.historiaFinca}
                  onChange={(e) => setEmpresaForm({ ...empresaForm, historiaFinca: e.target.value })}
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEmpresaModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs"
                >
                  {saving ? 'Guardando...' : 'Guardar Finca'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LOTE */}
      {loteModalOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-stone-700 bg-stone-900 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingLoteId ? 'Editar Lote' : 'Emitir Nuevo Pasaporte QR'}
              </h3>
              <button
                type="button"
                onClick={() => setLoteModalOpen(false)}
                className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLote} className="space-y-4">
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
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">Rubro *</label>
                  <select
                    value={loteForm.rubro}
                    onChange={(e) =>
                      setLoteForm({ ...loteForm, rubro: e.target.value as 'CACAO' | 'CAFE' })
                    }
                    className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="CACAO">CACAO (Fino de Aroma)</option>
                    <option value="CAFE">CAFE (Especialidad)</option>
                  </select>
                </div>

                <InputField
                  label="Código QR (opcional, se autogenera)"
                  value={loteForm.codigoQr}
                  disabled={Boolean(editingLoteId)}
                  onChange={(v) => setLoteForm({ ...loteForm, codigoQr: v })}
                  placeholder="VE-CACAO-2026-002"
                />
                <InputField
                  label="Variedad Genética *"
                  required
                  value={loteForm.variedad}
                  onChange={(v) => setLoteForm({ ...loteForm, variedad: v })}
                  placeholder="Criollo Porcelana / Geisha"
                />
                <InputField
                  label="Fecha de Cosecha *"
                  type="date"
                  required
                  value={loteForm.fechaCosecha}
                  onChange={(v) => setLoteForm({ ...loteForm, fechaCosecha: v })}
                />
                <InputField
                  label="Peso Neto (kg) *"
                  type="number"
                  step="0.1"
                  required
                  value={String(loteForm.pesoKg)}
                  onChange={(v) => setLoteForm({ ...loteForm, pesoKg: Number(v) || 0 })}
                />
                <InputField
                  label="Humedad Final (%) *"
                  type="number"
                  step="0.1"
                  required
                  value={String(loteForm.humedadFinal)}
                  onChange={(v) => setLoteForm({ ...loteForm, humedadFinal: Number(v) || 0 })}
                />
                <InputField
                  label="Puntaje de Cata (PTS)"
                  type="number"
                  step="0.1"
                  value={String(loteForm.puntajeCata)}
                  onChange={(v) => setLoteForm({ ...loteForm, puntajeCata: Number(v) || 0 })}
                />
              </div>

              <InputField
                label="Protocolo de Fermentación *"
                required
                value={loteForm.metodoFermentacion}
                onChange={(v) => setLoteForm({ ...loteForm, metodoFermentacion: v })}
              />
              <InputField
                label="Curva de Secado *"
                required
                value={loteForm.metodoSecado}
                onChange={(v) => setLoteForm({ ...loteForm, metodoSecado: v })}
              />

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Notas Sensoriales de Cata *
                </label>
                <textarea
                  rows={2}
                  required
                  value={loteForm.notasCata}
                  onChange={(e) => setLoteForm({ ...loteForm, notasCata: e.target.value })}
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white"
                  placeholder="Notas a panela, frutos rojos, jazmín..."
                />
              </div>

              <InputField
                label="Nota del Maestro Tostador / Chocolatero"
                value={loteForm.notasMaestroTostador}
                onChange={(v) => setLoteForm({ ...loteForm, notasMaestroTostador: v })}
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLoteModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs"
                >
                  {saving ? 'Guardando...' : 'Guardar Lote'}
                </button>
              </div>
            </form>
          </div>
        </div>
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
        description={`¿Estás seguro de eliminar "${confirmDelete?.label}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        loading={saving}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
  disabled,
  step,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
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
        disabled={disabled}
        step={step}
        className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-60"
      />
    </div>
  );
}
