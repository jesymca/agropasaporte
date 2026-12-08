import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { empresas } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { resolveEmpresaEudrInput } from '@/lib/eudr';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  await ensureDatabaseReady();
  const userId = (session.user as { id?: string }).id!;
  const body = await request.json();

  if (!body.nombreComercial || !body.rif || !body.nombreFinca || !body.estado || !body.municipio) {
    return NextResponse.json(
      { error: 'Completa todos los campos obligatorios de la empresa/finca.' },
      { status: 400 }
    );
  }

  const id = crypto.randomUUID();
  const eudr = resolveEmpresaEudrInput(body);
  await db.insert(empresas).values({
    id,
    userId,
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
    verificadaPorAdmin: false,
    selloNorven: false,
    areaHectareas: eudr.areaHectareas,
    eudrEstado: eudr.eudrEstado,
    eudrGeoJson: eudr.eudrGeoJson,
    eudrFechaCorte: '2020-12-31',
  });

  const created = await db.query.empresas.findFirst({ where: eq(empresas.id, id) });
  return NextResponse.json({ empresa: created }, { status: 201 });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  await ensureDatabaseReady();
  const userId = (session.user as { id?: string }).id!;
  const role = (session.user as { role?: string }).role;
  const body = await request.json();

  if (!body.id) {
    return NextResponse.json({ error: 'Falta el ID de la empresa.' }, { status: 400 });
  }

  const condition =
    role === 'SUPER_ADMIN'
      ? eq(empresas.id, body.id)
      : and(eq(empresas.id, body.id), eq(empresas.userId, userId));

  const eudr = resolveEmpresaEudrInput(body);
  await db
    .update(empresas)
    .set({
      nombreComercial: body.nombreComercial,
      rif: body.rif,
      nombreFinca: body.nombreFinca,
      estado: body.estado,
      municipio: body.municipio,
      altitudMsnm: Number(body.altitudMsnm) || 0,
      coordenadasGps: body.coordenadasGps ?? null,
      logoUrl: body.logoUrl ?? null,
      historiaFinca: body.historiaFinca ?? null,
      emailContacto: body.emailContacto ?? null,
      telefono: body.telefono ?? null,
      sitioWeb: body.sitioWeb ?? null,
      instagram: body.instagram ?? null,
      facebook: body.facebook ?? null,
      xTwitter: body.xTwitter ?? null,
      tiktok: body.tiktok ?? null,
      linkedin: body.linkedin ?? null,
      youtube: body.youtube ?? null,
      areaHectareas: eudr.areaHectareas,
      eudrEstado: eudr.eudrEstado,
      eudrGeoJson: eudr.eudrGeoJson,
    })
    .where(condition);

  const updated = await db.query.empresas.findFirst({ where: eq(empresas.id, body.id) });
  return NextResponse.json({ empresa: updated });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  await ensureDatabaseReady();
  const userId = (session.user as { id?: string }).id!;
  const role = (session.user as { role?: string }).role;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Falta el ID de la empresa.' }, { status: 400 });
  }

  const condition =
    role === 'SUPER_ADMIN'
      ? eq(empresas.id, id)
      : and(eq(empresas.id, id), eq(empresas.userId, userId));

  await db.delete(empresas).where(condition);
  return NextResponse.json({ deleted: true });
}
