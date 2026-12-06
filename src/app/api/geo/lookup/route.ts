import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function cleanVenezuelanState(raw?: string | null): string | null {
  if (!raw) return null;
  return raw.replace(/^Estado\s+/i, '').trim() || null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get('lat'));
  const lng = Number(searchParams.get('lng'));

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: 'Coordenadas inválidas' }, { status: 400 });
  }

  const fetchWithTimeout = async (url: string, headers?: Record<string, string>) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(url, { signal: controller.signal, headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  };

  const [elevRes, geoRes] = await Promise.allSettled([
    fetchWithTimeout(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`),
    fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1&accept-language=es`,
      { 'User-Agent': 'AgroPasaporteVE/1.0 (https://agropasaporte.gob.ve)' }
    ),
  ]);

  let altitudMsnm: number | null = null;
  if (elevRes.status === 'fulfilled') {
    const arr = elevRes.value?.elevation;
    const rawElev = Array.isArray(arr) ? Number(arr[0]) : Number(arr);
    if (Number.isFinite(rawElev)) {
      altitudMsnm = Math.max(0, Math.round(rawElev));
    }
  }

  let estado: string | null = null;
  let municipio: string | null = null;
  let direccionResumen: string | null = null;

  if (geoRes.status === 'fulfilled' && geoRes.value?.address) {
    const addr = geoRes.value.address as Record<string, string | undefined>;
    estado = cleanVenezuelanState(addr.state || addr.region || null);

    const muni =
      addr.municipality ||
      addr.county ||
      addr.city ||
      addr.town ||
      addr.village ||
      null;
    const sector = addr.suburb || addr.hamlet || addr.neighbourhood || addr.village || null;

    if (muni && sector && sector.toLowerCase() !== muni.toLowerCase()) {
      municipio = `${muni} (${sector})`;
    } else {
      municipio = muni || sector || null;
    }

    direccionResumen = geoRes.value.display_name || null;
  }

  return NextResponse.json({
    ok: true,
    lat,
    lng,
    altitudMsnm,
    estado,
    municipio,
    direccionResumen,
  });
}
