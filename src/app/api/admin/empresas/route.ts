import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { empresas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { resolveEmpresaEudrInput } from '@/lib/eudr';

export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();

  if (!body.userId || !body.nombreComercial || !body.rif || !body.nombreFinca || !body.estado || !body.municipio) {
    return NextResponse.json({ error: 'Completa los campos obligatorios de la empresa.' }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const eudr = resolveEmpresaEudrInput(body);
  await db.insert(empresas).values({
    id,
    userId: body.userId,
    nombreComercial: String(body.nombreComercial).trim(),
    rif: String(body.rif).trim(),
    nombreFinca: String(body.nombreFinca).trim(),
    estado: String(body.estado).trim(),
    municipio: String(body.municipio).trim(),
    altitudMsnm: Number(body.altitudMsnm) || 0,
    coordenadasGps: body.coordenadasGps || null,
    logoUrl: body.logoUrl || null,
    historiaFinca: body.historiaFinca || null,
    emailContacto: body.emailContacto || null,
    telefono: body.telefono || null,
    sitioWeb: body.sitioWeb || null,
    instagram: body.instagram || null,
    facebook: body.facebook || null,
    xTwitter: body.xTwitter || null,
    tiktok: body.tiktok || null,
    linkedin: body.linkedin || null,
    youtube: body.youtube || null,
    verificadaPorAdmin: Boolean(body.verificadaPorAdmin),
    selloNorven: Boolean(body.selloNorven),
    areaHectareas: eudr.areaHectareas,
    eudrEstado: eudr.eudrEstado,
    eudrGeoJson: eudr.eudrGeoJson,
    eudrFechaCorte: '2020-12-31',
  });

  const created = await db.query.empresas.findFirst({ where: eq(empresas.id, id) });
  return NextResponse.json({ empresa: created }, { status: 201 });
}

export async function PUT(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: 'Falta el ID de la empresa.' }, { status: 400 });
  }

  const hasEudrUpdate =
    body.areaHectareas !== undefined ||
    body.coordenadasGps !== undefined ||
    body.eudrEstado !== undefined ||
    body.eudrGeoJson !== undefined;
  const eudr = hasEudrUpdate ? resolveEmpresaEudrInput(body) : null;

  await db
    .update(empresas)
    .set({
      userId: body.userId ?? undefined,
      nombreComercial: body.nombreComercial ?? undefined,
      rif: body.rif ?? undefined,
      nombreFinca: body.nombreFinca ?? undefined,
      estado: body.estado ?? undefined,
      municipio: body.municipio ?? undefined,
      altitudMsnm: body.altitudMsnm !== undefined ? Number(body.altitudMsnm) : undefined,
      coordenadasGps: body.coordenadasGps ?? undefined,
      logoUrl: body.logoUrl ?? undefined,
      historiaFinca: body.historiaFinca ?? undefined,
      emailContacto: body.emailContacto ?? undefined,
      telefono: body.telefono ?? undefined,
      sitioWeb: body.sitioWeb ?? undefined,
      instagram: body.instagram ?? undefined,
      facebook: body.facebook ?? undefined,
      xTwitter: body.xTwitter ?? undefined,
      tiktok: body.tiktok ?? undefined,
      linkedin: body.linkedin ?? undefined,
      youtube: body.youtube ?? undefined,
      verificadaPorAdmin:
        typeof body.verificadaPorAdmin === 'boolean' ? body.verificadaPorAdmin : undefined,
      selloNorven: typeof body.selloNorven === 'boolean' ? body.selloNorven : undefined,
      areaHectareas: eudr ? eudr.areaHectareas : undefined,
      eudrEstado: eudr ? eudr.eudrEstado : undefined,
      eudrGeoJson: eudr ? eudr.eudrGeoJson : undefined,
    })
    .where(eq(empresas.id, body.id));

  const updated = await db.query.empresas.findFirst({ where: eq(empresas.id, body.id) });
  return NextResponse.json({ empresa: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Falta el ID de la empresa.' }, { status: 400 });
  }

  await db.delete(empresas).where(eq(empresas.id, id));
  return NextResponse.json({ deleted: true });
}
