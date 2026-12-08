'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { ExternalLink, MapPin } from 'lucide-react';
import { parseGpsCoordinates } from '@/lib/gps';

const LeafletMapCore = dynamic(() => import('./LeafletMapCore'), {
  ssr: false,
  loading: () => (
    <div className="h-44 w-full rounded-2xl bg-stone-950 border border-stone-800 flex items-center justify-center text-xs text-stone-400">
      Cargando vista satelital...
    </div>
  ),
});

export function GpsReadOnlyMap({
  coordenadasGps,
  nombreFinca,
  polygonLatLng,
}: {
  coordenadasGps?: string | null;
  nombreFinca: string;
  polygonLatLng?: [number, number][];
}) {
  const parsed = parseGpsCoordinates(coordenadasGps);
  if (!parsed) return null;

  const googleMapsUrl = `https://www.google.com/maps?q=${parsed.lat},${parsed.lng}`;

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-stone-400 font-mono">
          <MapPin className="w-3.5 h-3.5 text-amber-400" />
          {parsed.lat.toFixed(5)}, {parsed.lng.toFixed(5)}
        </span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-amber-300 hover:underline font-semibold"
        >
          Ver en Google Maps
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
      <LeafletMapCore
        lat={parsed.lat}
        lng={parsed.lng}
        polygonLatLng={polygonLatLng}
        interactive={false}
        heightClass="h-44"
        label={nombreFinca}
      />
    </div>
  );
}
