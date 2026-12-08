'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Satellite, Map as MapIcon } from 'lucide-react';

interface LeafletMapCoreProps {
  lat: number;
  lng: number;
  accuracyMeters?: number | null;
  polygonLatLng?: [number, number][];
  interactive?: boolean;
  onSelect?: (lat: number, lng: number) => void;
  heightClass?: string;
  label?: string;
}

export default function LeafletMapCore({
  lat,
  lng,
  accuracyMeters = null,
  polygonLatLng = [],
  interactive = true,
  onSelect,
  heightClass = 'h-60',
  label,
}: LeafletMapCoreProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const polygonRef = useRef<L.Polygon | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const [layerMode, setLayerMode] = useState<'satellite' | 'street'>('satellite');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: true,
      scrollWheelZoom: interactive,
    });

    const satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Tiles © Esri', maxZoom: 19 }
    ).addTo(map);

    const refLabels = L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, opacity: 0.85 }
    ).addTo(map);

    tileLayerRef.current = satLayer;
    labelsLayerRef.current = refLabels;

    const pinIcon = L.divIcon({
      className: 'agropasaporte-pin',
      html: `<div style="width:28px;height:28px;border-radius:9999px;background:linear-gradient(135deg,#f59e0b,#10b981);border:3px solid #ffffff;box-shadow:0 4px 14px rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;">
        <div style="width:8px;height:8px;border-radius:9999px;background:#0c0806;"></div>
      </div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const marker = L.marker([lat, lng], {
      draggable: interactive,
      icon: pinIcon,
    }).addTo(map);

    if (label) {
      marker.bindPopup(label);
    }

    if (polygonLatLng && polygonLatLng.length >= 3) {
      polygonRef.current = L.polygon(polygonLatLng, {
        color: '#10b981',
        weight: 2,
        fillColor: '#10b981',
        fillOpacity: 0.18,
        dashArray: '5 4',
      }).addTo(map);
    }

    if (interactive) {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onSelectRef.current?.(pos.lat, pos.lng);
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onSelectRef.current?.(e.latlng.lat, e.latlng.lng);
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    // Recalcular tamaño al abrir dentro de modales para que el pin quede perfectamente centrado
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
      map.setView([lat, lng], map.getZoom(), { animate: false });
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
      polygonRef.current = null;
      tileLayerRef.current = null;
      labelsLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar posición y círculo de precisión cuando cambian las coordenadas
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const current = marker.getLatLng();
    if (Math.abs(current.lat - lat) > 0.00001 || Math.abs(current.lng - lng) > 0.00001) {
      marker.setLatLng([lat, lng]);
      map.invalidateSize();
      map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
    }

    if (circleRef.current) {
      map.removeLayer(circleRef.current);
      circleRef.current = null;
    }
    if (accuracyMeters && accuracyMeters > 0 && accuracyMeters < 5000) {
      circleRef.current = L.circle([lat, lng], {
        radius: accuracyMeters,
        color: '#10b981',
        fillColor: '#10b981',
        fillOpacity: 0.14,
        weight: 1.5,
      }).addTo(map);
    }
  }, [lat, lng, accuracyMeters]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    if (labelsLayerRef.current) {
      map.removeLayer(labelsLayerRef.current);
      labelsLayerRef.current = null;
    }

    if (layerMode === 'satellite') {
      tileLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Tiles © Esri', maxZoom: 19 }
      ).addTo(map);
      labelsLayerRef.current = L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, opacity: 0.85 }
      ).addTo(map);
    } else {
      tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);
    }
  }, [layerMode]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-stone-700 bg-stone-950">
      <div ref={containerRef} className={`w-full ${heightClass} z-10`} />
      <div className="absolute top-2.5 right-2.5 z-[400] flex gap-1.5 bg-stone-950/90 p-1 rounded-xl border border-stone-700 shadow-lg">
        <button
          type="button"
          onClick={() => setLayerMode('satellite')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
            layerMode === 'satellite'
              ? 'bg-amber-500 text-stone-950'
              : 'text-stone-300 hover:text-white'
          }`}
        >
          <Satellite className="w-3 h-3" />
          Satélite
        </button>
        <button
          type="button"
          onClick={() => setLayerMode('street')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
            layerMode === 'street'
              ? 'bg-emerald-500 text-stone-950'
              : 'text-stone-300 hover:text-white'
          }`}
        >
          <MapIcon className="w-3 h-3" />
          Mapa
        </button>
      </div>
    </div>
  );
}
