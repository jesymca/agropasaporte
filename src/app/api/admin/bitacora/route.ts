import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { bitacoraVisitas } from '@/db/schema';
import { desc, eq, lt } from 'drizzle-orm';
import { isPrivateOrLocalIp } from '@/lib/visit-logger';

export const dynamic = 'force-dynamic';

function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim().toLowerCase() || '';
  const canal = searchParams.get('canal')?.trim().toUpperCase() || 'ALL';
  const format = searchParams.get('format')?.trim().toLowerCase() || 'json';
  const limit = Math.min(500, Math.max(20, Number(searchParams.get('limit')) || 200));

  const allRows = await db
    .select()
    .from(bitacoraVisitas)
    .orderBy(desc(bitacoraVisitas.createdAt))
    .limit(1000);

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const uniqueIps = new Set(allRows.map((r) => r.ipAddress));
  const escaneosQrNfc = allRows.filter((r) => r.canal === 'QR' || r.canal === 'NFC').length;
  const visitasHoy = allRows.filter(
    (r) => r.createdAt && new Date(r.createdAt).toISOString().slice(0, 10) === todayPrefix
  ).length;

  const ipCounts = new Map<string, { ip: string; count: number; pais: string | null; ciudad: string | null }>();
  const rutaCounts = new Map<string, number>();

  for (const row of allRows) {
    const prev = ipCounts.get(row.ipAddress);
    if (prev) {
      prev.count += 1;
      if (!prev.pais && row.pais) prev.pais = row.pais;
      if (!prev.ciudad && row.ciudad) prev.ciudad = row.ciudad;
    } else {
      ipCounts.set(row.ipAddress, {
        ip: row.ipAddress,
        count: 1,
        pais: row.pais,
        ciudad: row.ciudad,
      });
    }
    rutaCounts.set(row.ruta, (rutaCounts.get(row.ruta) || 0) + 1);
  }

  const topIps = Array.from(ipCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const topRutas = Array.from(rutaCounts.entries())
    .map(([ruta, count]) => ({ ruta, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const filtered = allRows
    .filter((row) => {
      if (canal !== 'ALL' && row.canal.toUpperCase() !== canal) return false;
      if (!q) return true;
      const haystack = [
        row.ipAddress,
        row.ipSource,
        row.ruta,
        row.canal,
        row.codigoLote,
        row.pais,
        row.region,
        row.ciudad,
        row.usuarioEmail,
        row.usuarioRol,
        row.dispositivo,
        row.navegador,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    })
    .slice(0, limit);

  if (format === 'csv') {
    const header = [
      'Fecha_UTC',
      'IP_Real',
      'Header_IP',
      'Pais',
      'Region',
      'Ciudad',
      'Canal',
      'Ruta',
      'Codigo_Lote',
      'Usuario_Rol',
      'Usuario_Email',
      'Dispositivo',
      'Navegador',
      'Sistema_Operativo',
      'Referer',
      'Sello_SHA3_512',
    ].join(',');
    const lines = filtered.map((r) =>
      [
        r.createdAt ? new Date(r.createdAt).toISOString() : '',
        r.ipAddress,
        r.ipSource,
        r.pais || '',
        r.region || '',
        r.ciudad || '',
        r.canal,
        r.ruta,
        r.codigoLote || '',
        r.usuarioRol || 'VISITANTE',
        r.usuarioEmail || '',
        r.dispositivo || '',
        r.navegador || '',
        r.sistemaOperativo || '',
        r.referer || '',
        r.sha3Hash,
      ]
        .map(csvEscape)
        .join(',')
    );
    const csv = `\uFEFF${[header, ...lines].join('\n')}`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="bitacora-agropasaporte-${todayPrefix}.csv"`,
      },
    });
  }

  return NextResponse.json({
    logs: filtered,
    stats: {
      totalVisitas: allRows.length,
      ipsUnicas: uniqueIps.size,
      escaneosQrNfc,
      visitasHoy,
      topIps,
      topRutas,
    },
  });
}

export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();

  if (body?.action === 'geolocate') {
    const id = String(body.id || '').trim();
    const ip = String(body.ip || '').trim();
    if (!id || !ip || !/^[0-9a-fA-F.:]+$/.test(ip)) {
      return NextResponse.json({ error: 'IP o ID inválido.' }, { status: 400 });
    }
    if (isPrivateOrLocalIp(ip)) {
      return NextResponse.json({
        ok: true,
        pais: 'LOCAL',
        region: 'Red Local',
        ciudad: 'Localhost',
      });
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?lang=es`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      const data = await res.json();
      if (!data?.success) {
        return NextResponse.json({ error: 'No se pudo geolocalizar la IP.' }, { status: 422 });
      }
      const pais = String(data.country_code || data.country || '').slice(0, 64) || null;
      const region = String(data.region || '').slice(0, 80) || null;
      const ciudad = String(data.city || '').slice(0, 80) || null;

      await db
        .update(bitacoraVisitas)
        .set({ pais, region, ciudad })
        .where(eq(bitacoraVisitas.id, id));

      return NextResponse.json({ ok: true, pais, region, ciudad });
    } catch {
      return NextResponse.json({ error: 'Servicio Geo-IP no disponible.' }, { status: 502 });
    }
  }

  return NextResponse.json({ error: 'Acción no soportada.' }, { status: 400 });
}

export async function DELETE(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim();
  const scope = searchParams.get('scope')?.trim();

  if (id) {
    await db.delete(bitacoraVisitas).where(eq(bitacoraVisitas.id, id));
    return NextResponse.json({ deleted: true });
  }

  if (scope === 'older30d') {
    const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    await db.delete(bitacoraVisitas).where(lt(bitacoraVisitas.createdAt, cutoff));
    return NextResponse.json({ deleted: true, scope });
  }

  if (scope === 'all') {
    await db.delete(bitacoraVisitas);
    return NextResponse.json({ deleted: true, scope });
  }

  return NextResponse.json({ error: 'Indica id o scope válido.' }, { status: 400 });
}
