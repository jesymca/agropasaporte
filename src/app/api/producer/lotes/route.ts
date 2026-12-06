import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import {
  lotes,
  empresas,
  configuracionSistema,
  emisionesPasaporte,
  planesMonetizacion,
} from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { normalizeAndValidateOrigenes, replaceLoteOrigenes } from '@/lib/lote-origenes';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  await ensureDatabaseReady();
  const userId = (session.user as { id?: string }).id!;
  const role = (session.user as { role?: string }).role;
  const body = await request.json();

  if (!body.empresaId || !body.rubro || !body.variedad || !body.fechaCosecha || !body.notasCata) {
    return NextResponse.json({ error: 'Completa todos los campos obligatorios del lote.' }, { status: 400 });
  }

  const empresa = await db.query.empresas.findFirst({
    where:
      role === 'SUPER_ADMIN'
        ? eq(empresas.id, body.empresaId)
        : and(eq(empresas.id, body.empresaId), eq(empresas.userId, userId)),
  });

  if (!empresa) {
    return NextResponse.json({ error: 'Empresa/Finca no encontrada o sin permisos.' }, { status: 403 });
  }

  const origenesCheck = normalizeAndValidateOrigenes(body.origenes, empresa.id);
  if (!origenesCheck.ok) {
    return NextResponse.json({ error: origenesCheck.error }, { status: 400 });
  }

  if (role !== 'SUPER_ADMIN') {
    const origenIds = origenesCheck.origenes.map((o) => o.empresaId);
    const ownedEmpresas = await db
      .select({ id: empresas.id })
      .from(empresas)
      .where(and(inArray(empresas.id, origenIds), eq(empresas.userId, userId)));
    if (ownedEmpresas.length !== origenIds.length) {
      return NextResponse.json(
        { error: 'Todas las fincas de la mezcla deben pertenecer a tu cuenta.' },
        { status: 403 }
      );
    }
  }

  const rubro = body.rubro === 'CAFE' ? 'CAFE' : 'CACAO';
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  const codigoQr =
    (body.codigoQr && String(body.codigoQr).trim().toUpperCase()) ||
    `VE-${rubro}-2026-${suffix}`;

  const existingQr = await db.query.lotes.findFirst({
    where: eq(lotes.codigoQr, codigoQr),
  });
  if (existingQr) {
    return NextResponse.json({ error: `El código QR ${codigoQr} ya existe.` }, { status: 409 });
  }

  const id = crypto.randomUUID();
  const leadEmpresaId = origenesCheck.origenes[0].empresaId;
  await db.insert(lotes).values({
    id,
    codigoQr,
    empresaId: leadEmpresaId,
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
    estadoEmision: 'ACTIVO',
    certificadoNorven: false,
  });

  await replaceLoteOrigenes(id, origenesCheck.origenes);

  // Registrar emisión para trazabilidad de monetización futura
  const config = await db.query.configuracionSistema.findFirst({
    where: eq(configuracionSistema.id, 'global'),
  });
  const planId = body.planId || (config?.monetizacionActiva ? 'plan-exportador-pro' : 'plan-semilla-2026');
  const plan = await db.query.planesMonetizacion.findFirst({
    where: eq(planesMonetizacion.id, planId),
  });

  const montoUsd = config?.monetizacionActiva ? (plan?.precioUsd ?? config.precioBasePasaporteUsd) : 0;

  await db.insert(emisionesPasaporte).values({
    id: crypto.randomUUID(),
    loteId: id,
    empresaId: empresa.id,
    planId: plan?.id ?? null,
    montoUsd,
    estadoPago: config?.monetizacionActiva && montoUsd > 0 ? 'PENDIENTE' : 'EXONERADO',
    metodoPago: config?.monetizacionActiva ? 'POR_DEFINIR' : 'EXONERACION_INNOVA_2026',
    certificadoInternacional: false,
  });

  const created = await db.query.lotes.findFirst({ where: eq(lotes.id, id) });
  return NextResponse.json({ lote: created }, { status: 201 });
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
    return NextResponse.json({ error: 'Falta el ID del lote.' }, { status: 400 });
  }

  const existing = await db.query.lotes.findFirst({ where: eq(lotes.id, body.id) });
  if (!existing) {
    return NextResponse.json({ error: 'Lote no encontrado.' }, { status: 404 });
  }

  if (role !== 'SUPER_ADMIN') {
    const ownerEmpresa = await db.query.empresas.findFirst({
      where: and(eq(empresas.id, existing.empresaId), eq(empresas.userId, userId)),
    });
    if (!ownerEmpresa) {
      return NextResponse.json({ error: 'Sin permisos para editar este lote.' }, { status: 403 });
    }
  }

  const origenesCheck = normalizeAndValidateOrigenes(
    body.origenes,
    body.empresaId || existing.empresaId
  );
  if (!origenesCheck.ok) {
    return NextResponse.json({ error: origenesCheck.error }, { status: 400 });
  }

  await db
    .update(lotes)
    .set({
      empresaId: origenesCheck.origenes[0].empresaId,
      rubro: body.rubro === 'CAFE' ? 'CAFE' : 'CACAO',
      variedad: body.variedad,
      fechaCosecha: body.fechaCosecha,
      pesoKg: Number(body.pesoKg) || 0,
      metodoFermentacion: body.metodoFermentacion,
      metodoSecado: body.metodoSecado,
      humedadFinal: Number(body.humedadFinal) || 7.0,
      puntajeCata: body.puntajeCata ? Number(body.puntajeCata) : null,
      notasCata: body.notasCata,
      notasMaestroTostador: body.notasMaestroTostador ?? null,
      notasIntegracionBlend: body.notasIntegracionBlend ?? null,
    })
    .where(eq(lotes.id, body.id));

  await replaceLoteOrigenes(body.id, origenesCheck.origenes);

  const updated = await db.query.lotes.findFirst({ where: eq(lotes.id, body.id) });
  return NextResponse.json({ lote: updated });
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
    return NextResponse.json({ error: 'Falta el ID del lote.' }, { status: 400 });
  }

  const existing = await db.query.lotes.findFirst({ where: eq(lotes.id, id) });
  if (!existing) {
    return NextResponse.json({ error: 'Lote no encontrado.' }, { status: 404 });
  }

  if (role !== 'SUPER_ADMIN') {
    const ownerEmpresa = await db.query.empresas.findFirst({
      where: and(eq(empresas.id, existing.empresaId), eq(empresas.userId, userId)),
    });
    if (!ownerEmpresa) {
      return NextResponse.json({ error: 'Sin permisos para eliminar este lote.' }, { status: 403 });
    }
  }

  await db.delete(lotes).where(eq(lotes.id, id));
  return NextResponse.json({ deleted: true });
}
