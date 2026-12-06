import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { lotes } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { normalizeAndValidateOrigenes, replaceLoteOrigenes } from '@/lib/lote-origenes';

export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();

  if (!body.empresaId || !body.variedad || !body.fechaCosecha || !body.notasCata) {
    return NextResponse.json({ error: 'Completa los campos obligatorios del lote.' }, { status: 400 });
  }

  const rubro = body.rubro === 'CAFE' ? 'CAFE' : 'CACAO';
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  const codigoQr =
    (body.codigoQr && String(body.codigoQr).trim().toUpperCase()) ||
    `VE-${rubro}-2026-${suffix}`;

  const existing = await db.query.lotes.findFirst({ where: eq(lotes.codigoQr, codigoQr) });
  if (existing) {
    return NextResponse.json({ error: `El código QR ${codigoQr} ya existe.` }, { status: 409 });
  }

  const origenesCheck = normalizeAndValidateOrigenes(body.origenes, body.empresaId);
  if (!origenesCheck.ok) {
    return NextResponse.json({ error: origenesCheck.error }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db.insert(lotes).values({
    id,
    codigoQr,
    empresaId: origenesCheck.origenes[0].empresaId,
    rubro,
    variedad: String(body.variedad).trim(),
    fechaCosecha: String(body.fechaCosecha).trim(),
    pesoKg: Number(body.pesoKg) || 0,
    metodoFermentacion: String(body.metodoFermentacion || 'Estándar').trim(),
    metodoSecado: String(body.metodoSecado || 'Solar natural').trim(),
    humedadFinal: Number(body.humedadFinal) || 7.0,
    puntajeCata: body.puntajeCata ? Number(body.puntajeCata) : null,
    notasCata: String(body.notasCata).trim(),
    notasMaestroTostador: body.notasMaestroTostador || null,
    notasIntegracionBlend: body.notasIntegracionBlend || null,
    estadoEmision: body.estadoEmision || 'ACTIVO',
    certificadoNorven: Boolean(body.certificadoNorven),
  });

  await replaceLoteOrigenes(id, origenesCheck.origenes);

  const created = await db.query.lotes.findFirst({ where: eq(lotes.id, id) });
  return NextResponse.json({ lote: created }, { status: 201 });
}

export async function PUT(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: 'Falta el ID del lote.' }, { status: 400 });
  }

  let leadEmpresaId = body.empresaId;
  if (Array.isArray(body.origenes) && body.origenes.length > 0) {
    const origenesCheck = normalizeAndValidateOrigenes(body.origenes, body.empresaId || '');
    if (!origenesCheck.ok) {
      return NextResponse.json({ error: origenesCheck.error }, { status: 400 });
    }
    leadEmpresaId = origenesCheck.origenes[0].empresaId;
    await replaceLoteOrigenes(body.id, origenesCheck.origenes);
  }

  await db
    .update(lotes)
    .set({
      codigoQr: body.codigoQr ? String(body.codigoQr).trim().toUpperCase() : undefined,
      empresaId: leadEmpresaId ?? undefined,
      rubro: body.rubro ? (body.rubro === 'CAFE' ? 'CAFE' : 'CACAO') : undefined,
      variedad: body.variedad ?? undefined,
      fechaCosecha: body.fechaCosecha ?? undefined,
      pesoKg: body.pesoKg !== undefined ? Number(body.pesoKg) : undefined,
      metodoFermentacion: body.metodoFermentacion ?? undefined,
      metodoSecado: body.metodoSecado ?? undefined,
      humedadFinal: body.humedadFinal !== undefined ? Number(body.humedadFinal) : undefined,
      puntajeCata: body.puntajeCata !== undefined ? (body.puntajeCata ? Number(body.puntajeCata) : null) : undefined,
      notasCata: body.notasCata ?? undefined,
      notasMaestroTostador: body.notasMaestroTostador ?? undefined,
      notasIntegracionBlend: body.notasIntegracionBlend ?? undefined,
      estadoEmision: body.estadoEmision ?? undefined,
      certificadoNorven:
        typeof body.certificadoNorven === 'boolean' ? body.certificadoNorven : undefined,
    })
    .where(eq(lotes.id, body.id));

  const updated = await db.query.lotes.findFirst({ where: eq(lotes.id, body.id) });
  return NextResponse.json({ lote: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Falta el ID del lote.' }, { status: 400 });
  }

  await db.delete(lotes).where(eq(lotes.id, id));
  return NextResponse.json({ deleted: true });
}
