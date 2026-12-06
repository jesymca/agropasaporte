import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();

  if (!body.email) {
    return NextResponse.json({ error: 'El correo es obligatorio.' }, { status: 400 });
  }

  const email = String(body.email).trim().toLowerCase();
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    return NextResponse.json({ error: 'Ya existe un usuario con ese correo.' }, { status: 409 });
  }

  const id = crypto.randomUUID();
  await db.insert(users).values({
    id,
    name: body.name || email.split('@')[0],
    email,
    role: body.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'PRODUCER',
    activo: body.activo !== false,
    emailContacto: body.emailContacto || email,
    telefono: body.telefono || null,
    sitioWeb: body.sitioWeb || null,
    instagram: body.instagram || null,
    facebook: body.facebook || null,
    xTwitter: body.xTwitter || null,
    tiktok: body.tiktok || null,
    linkedin: body.linkedin || null,
    youtube: body.youtube || null,
  });

  const created = await db.query.users.findFirst({ where: eq(users.id, id) });
  return NextResponse.json({ user: created }, { status: 201 });
}

export async function PUT(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: 'Falta el ID del usuario.' }, { status: 400 });
  }

  await db
    .update(users)
    .set({
      name: body.name,
      email: body.email ? String(body.email).trim().toLowerCase() : undefined,
      role: body.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'PRODUCER',
      activo: typeof body.activo === 'boolean' ? body.activo : undefined,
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
    .where(eq(users.id, body.id));

  const updated = await db.query.users.findFirst({ where: eq(users.id, body.id) });
  return NextResponse.json({ user: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Falta el ID del usuario.' }, { status: 400 });
  }
  if (id === 'super-admin-cyt') {
    return NextResponse.json({ error: 'No se puede eliminar la cuenta raíz institucional.' }, { status: 400 });
  }

  await db.delete(users).where(eq(users.id, id));
  return NextResponse.json({ deleted: true });
}
