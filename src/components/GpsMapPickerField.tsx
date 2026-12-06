'use client';

import React, { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { LocateFixed, Search, MapPin, Loader2, ChevronDown, ChevronUp, Mountain } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import {
  DEFAULT_VE_COORDS,
  formatGpsCoordinates,
  parseGpsCoordinates,
} from '@/lib/gps';

const LeafletMapCore = dynamic(() => import('./LeafletMapCore'), {
  ssr: false,
  loading: () => (
    <div className="h-60 w-full rounded-2xl bg-stone-950 border border-stone-800 flex items-center justify-center text-xs text-stone-400">
      Cargando mapa satelital...
    </div>
  ),
});

export interface GeoResolvedData {
  altitudMsnm?: number | null;
  estado?: string | null;
  municipio?: string | null;
}

interface GpsMapPickerFieldProps {
  value: string;
  onChange: (coords: string) => void;
  onGeoResolved?: (geo: GeoResolvedData) => void;
  defaultQueryHint?: string;
}

export function GpsMapPickerField({
  value,
  onChange,
  onGeoResolved,
  defaultQueryHint,
}: GpsMapPickerFieldProps) {
  const { showToast } = useToast();
  const [mapOpen, setMapOpen] = useState(true);
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [resolvingGeo, setResolvingGeo] = useState(false);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState(defaultQueryHint || '');

  const parsed = parseGpsCoordinates(value) || DEFAULT_VE_COORDS;

  const lookupElevationAndPlace = useCallback(
    async (lat: number, lng: number, silent = false) => {
      if (!onGeoResolved) return;
      setResolvingGeo(true);
      try {
        const res = await fetch(`/api/geo/lookup?lat=${lat}&lng=${lng}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.ok) {
          onGeoResolved({
            altitudMsnm: data.altitudMsnm,
            estado: data.estado,
            municipio: data.municipio,
          });
          if (!silent) {
            const parts: string[] = [];
            if (data.estado) parts.push(data.estado);
            if (data.municipio) parts.push(data.municipio);
            if (typeof data.altitudMsnm === 'number') parts.push(`${data.altitudMsnm} m.s.n.m.`);
            if (parts.length > 0) {
              showToast(`Autocompletado desde GPS: ${parts.join(' • ')}`, 'success');
            }
          }
        }
      } catch {
        // Silencioso si no hay red externa
      } finally {
        setResolvingGeo(false);
      }
    },
    [onGeoResolved, showToast]
  );

  const handlePointSelected = useCallback(
    (lat: number, lng: number) => {
      setAccuracyMeters(null);
      onChange(formatGpsCoordinates(lat, lng));
      lookupElevationAndPlace(lat, lng, false);
    },
    [onChange, lookupElevationAndPlace]
  );

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Tu navegador no soporta geolocalización GPS.', 'error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy, altitude } = pos.coords;
        const formatted = formatGpsCoordinates(latitude, longitude);
        onChange(formatted);
        setAccuracyMeters(Number.isFinite(accuracy) ? Math.round(accuracy) : null);
        setMapOpen(true);
        setLocating(false);

        if (typeof altitude === 'number' && Number.isFinite(altitude) && onGeoResolved) {
          onGeoResolved({ altitudMsnm: Math.max(0, Math.round(altitude)) });
        }

        const accMsg =
          accuracy > 200
            ? ` (precisión aproximada ±${Math.round(accuracy)}m; ajusta el pin sobre tu finca)`
            : ` (±${Math.round(accuracy)}m)`;
        showToast(`GPS detectado: ${formatted}${accMsg}`, 'info');

        lookupElevationAndPlace(latitude, longitude, false);
      },
      (err) => {
        setLocating(false);
        showToast(
          err.code === 1
            ? 'Permiso de ubicación denegado. Actívalo o haz clic en el mapa.'
            : 'No se pudo obtener la señal GPS. Selecciona el punto manualmente en el mapa.',
          'warning'
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
    );
  };

  const handleSearchZone = async () => {
    const q = searchQuery.trim();
    if (!q) {
      showToast('Escribe un sector, municipio o estado (ej. Patanemo, Carabobo).', 'warning');
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          `${q}, Venezuela`
        )}`
      );
      if (!res.ok) throw new Error('Error consultando mapa');
      const results = await res.json();
      if (!Array.isArray(results) || results.length === 0) {
        showToast('No se encontró esa ubicación en el mapa. Ajusta el pin manualmente.', 'warning');
        return;
      }
      const lat = parseFloat(results[0].lat);
      const lng = parseFloat(results[0].lon);
      setAccuracyMeters(null);
      onChange(formatGpsCoordinates(lat, lng));
      setMapOpen(true);
      await lookupElevationAndPlace(lat, lng, false);
    } catch {
      showToast('No se pudo buscar la zona ahora; puedes mover el pin en el mapa.', 'warning');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="rounded-2xl p-3.5 bg-stone-950/75 border border-stone-800 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label className="text-xs font-bold text-stone-200 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-amber-400" />
          Coordenadas GPS (autocalcula Altitud, Estado y Municipio)
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={handleUseCurrentGps}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold transition disabled:opacity-50"
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5" />
            )}
            Usar mi GPS actual
          </button>
          <button
            type="button"
            onClick={() => setMapOpen((o) => !o)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-[11px] font-semibold transition"
          >
            {mapOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {mapOpen ? 'Ocultar Mapa' : 'Abrir Mapa'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="10.44320, -67.92140"
          className="flex-1 rounded-xl bg-stone-900 border border-stone-700 px-3.5 py-2 text-xs sm:text-sm font-mono text-amber-200 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        />
        {resolvingGeo && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 shrink-0">
            <Mountain className="w-3.5 h-3.5 animate-pulse" />
            Calculando...
          </span>
        )}
      </div>

      {mapOpen && (
        <div className="space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearchZone();
                }
              }}
              placeholder="Buscar sector/municipio (ej. Patanemo, Carabobo)"
              className="flex-1 rounded-xl bg-stone-900 border border-stone-700 px-3 py-2 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
            <button
              type="button"
              onClick={handleSearchZone}
              disabled={searching}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs shrink-0 transition"
            >
              {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Buscar
            </button>
          </div>

          <LeafletMapCore
            lat={parsed.lat}
            lng={parsed.lng}
            accuracyMeters={accuracyMeters}
            interactive={true}
            heightClass="h-56 sm:h-64"
            onSelect={handlePointSelected}
          />

          <p className="text-[11px] text-stone-400">
            Al hacer clic o mover el pin en el mapa satelital se calculan automáticamente{' '}
            <strong>Altitud (m.s.n.m.)</strong>, <strong>Estado</strong> y{' '}
            <strong>Municipio / Sector</strong>. En PC de escritorio el GPS por IP puede ser
            aproximado; arrastra el pin para máxima precisión.
          </p>
        </div>
      )}
    </div>
  );
}
