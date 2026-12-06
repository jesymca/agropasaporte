'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Satellite, Map as MapIcon } from 'lucide-react';

interface LeafletMapCoreProps {
  lat: number;
  lng: number;
  interactive?: boolean;
  onSelect?: (lat: number, lng: number) => void;
  heightClass?: string;
  label?: string;
}

export default function LeafletMapCore({
  lat,
  lng,
  interactive = true,
  onSelect,
  heightClass = 'h-60',
  label,
}: LeafletMapCoreProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const [layerMode, setLayerMode] = useState<'satellite' | 'street'>('satellite');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: interactive,
    });

    const satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles © Esri',
        maxZoom: 19,
      }
    );

    const refLabels = L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        opacity: 0.85,
      }
    );

    satLayer.addTo(map);
    refLabels.addTo(map);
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

    if (interactive && onSelect) {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onSelect(pos.lat, pos.lng);
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onSelect(e.latlng.lat, e.latlng.lng);
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      tileLayerRef.current = null;
      labelsLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar posición cuando cambian coordenadas externas (ej. GPS del navegador o buscador)
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const current = markerRef.current.getLatLng();
    if (Math.abs(current.lat - lat) > 0.00001 || Math.abs(current.lng - lng) > 0.00001) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 14), { animate: true });
    }
  }, [lat, lng]);

  // Cambiar entre Satélite Esri y Mapa Callejero OSM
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
      const sat = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Tiles © Esri', maxZoom: 19 }
      ).addTo(map);
      const refLabels = L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, opacity: 0.85 }
      ).addTo(map);
      tileLayerRef.current = sat;
      labelsLayerRef.current = refLabels;
    } else {
      const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);
      tileLayerRef.current = osm;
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
