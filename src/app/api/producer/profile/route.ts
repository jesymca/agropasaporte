import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import {
  users,
  empresas,
  lotes,
  loteOrigenes,
  configuracionSistema,
  planesMonetizacion,
} from '@/db/schema';
import { eq, desc, inArray, asc } from 'drizzle-orm';

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  await ensureDatabaseReady();
  const userId = (session.user as { id?: string }).id!;

  const [user, userEmpresas, config, planes] = await Promise.all([
    db.query.users.findFirst({ where: eq(users.id, userId) }),
    db.select().from(empresas).where(eq(empresas.userId, userId)).orderBy(desc(empresas.createdAt)),
    db.query.configuracionSistema.findFirst({ where: eq(configuracionSistema.id, 'global') }),
    db.select().from(planesMonetizacion).where(eq(planesMonetizacion.activo, true)),
  ]);

  const empresaIds = userEmpresas.map((e) => e.id);
  const userLotes =
    empresaIds.length > 0
      ? await db
          .select()
          .from(lotes)
          .where(inArray(lotes.empresaId, empresaIds))
          .orderBy(desc(lotes.createdAt))
      : [];

  const loteIds = userLotes.map((l) => l.id);
  const origenes =
    loteIds.length > 0
      ? await db
          .select()
          .from(loteOrigenes)
          .where(inArray(loteOrigenes.loteId, loteIds))
          .orderBy(asc(loteOrigenes.orden))
      : [];

  return NextResponse.json({
    user,
    empresas: userEmpresas,
    lotes: userLotes,
    loteOrigenes: origenes,
    config,
    planes,
  });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  await ensureDatabaseReady();
  const userId = (session.user as { id?: string }).id!;
  const body = await request.json();

  await db
    .update(users)
    .set({
      name: body.name ?? undefined,
      emailContacto: body.emailContacto ?? null,
      telefono: body.telefono ?? null,
      sitioWeb: body.sitioWeb ?? null,
      instagram: body.instagram ?? null,
      facebook: body.facebook ?? null,
      xTwitter: body.xTwitter ?? null,
      tiktok: body.tiktok ?? null,
      linkedin: body.linkedin ?? null,
      youtube: body.youtube ?? null,
    })
    .where(eq(users.id, userId));

  const updated = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  return NextResponse.json({ user: updated });
}
