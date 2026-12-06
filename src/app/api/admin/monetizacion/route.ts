import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import {
  configuracionSistema,
  planesMonetizacion,
  emisionesPasaporte,
} from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();

  if (body.resource === 'plan') {
    if (!body.nombre || !body.codigo) {
      return NextResponse.json({ error: 'Nombre y código del plan son obligatorios.' }, { status: 400 });
    }
    const id = crypto.randomUUID();
    await db.insert(planesMonetizacion).values({
      id,
      nombre: String(body.nombre).trim(),
      codigo: String(body.codigo).trim().toUpperCase(),
      descripcion: String(body.descripcion || '').trim(),
      precioUsd: Number(body.precioUsd) || 0,
      tipo: body.tipo || 'POR_LOTE',
      incluyeSelloNorven: Boolean(body.incluyeSelloNorven),
      activo: body.activo !== false,
    });
    const created = await db.query.planesMonetizacion.findFirst({ where: eq(planesMonetizacion.id, id) });
    return NextResponse.json({ plan: created }, { status: 201 });
  }

  if (body.resource === 'emision') {
    if (!body.loteId || !body.empresaId) {
      return NextResponse.json({ error: 'Lote y Empresa son obligatorios para registrar emisión.' }, { status: 400 });
    }
    const id = crypto.randomUUID();
    await db.insert(emisionesPasaporte).values({
      id,
      loteId: body.loteId,
      empresaId: body.empresaId,
      planId: body.planId || null,
      montoUsd: Number(body.montoUsd) || 0,
      estadoPago: body.estadoPago || 'EXONERADO',
      metodoPago: body.metodoPago || 'TRANSFERENCIA',
      referenciaPago: body.referenciaPago || null,
      certificadoInternacional: Boolean(body.certificadoInternacional),
      observaciones: body.observaciones || null,
    });
    const created = await db.query.emisionesPasaporte.findFirst({ where: eq(emisionesPasaporte.id, id) });
    return NextResponse.json({ emision: created }, { status: 201 });
  }

  return NextResponse.json({ error: 'Recurso inválido.' }, { status: 400 });
}

export async function PUT(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();

  if (body.resource === 'config') {
    await db
      .update(configuracionSistema)
      .set({
        monetizacionActiva:
          typeof body.monetizacionActiva === 'boolean' ? body.monetizacionActiva : undefined,
        modoCobro: body.modoCobro ?? undefined,
        precioBasePasaporteUsd:
          body.precioBasePasaporteUsd !== undefined ? Number(body.precioBasePasaporteUsd) : undefined,
        precioSelloNorvenUsd:
          body.precioSelloNorvenUsd !== undefined ? Number(body.precioSelloNorvenUsd) : undefined,
        nombreSello: body.nombreSello ?? undefined,
        mensajePasarela: body.mensajePasarela ?? undefined,
        updatedAt: new Date(),
      })
      .where(eq(configuracionSistema.id, 'global'));

    const updated = await db.query.configuracionSistema.findFirst({
      where: eq(configuracionSistema.id, 'global'),
    });
    return NextResponse.json({ config: updated });
  }

  if (body.resource === 'plan' && body.id) {
    await db
      .update(planesMonetizacion)
      .set({
        nombre: body.nombre ?? undefined,
        codigo: body.codigo ? String(body.codigo).trim().toUpperCase() : undefined,
        descripcion: body.descripcion ?? undefined,
        precioUsd: body.precioUsd !== undefined ? Number(body.precioUsd) : undefined,
        tipo: body.tipo ?? undefined,
        incluyeSelloNorven:
          typeof body.incluyeSelloNorven === 'boolean' ? body.incluyeSelloNorven : undefined,
        activo: typeof body.activo === 'boolean' ? body.activo : undefined,
      })
      .where(eq(planesMonetizacion.id, body.id));

    const updated = await db.query.planesMonetizacion.findFirst({
      where: eq(planesMonetizacion.id, body.id),
    });
    return NextResponse.json({ plan: updated });
  }

  if (body.resource === 'emision' && body.id) {
    await db
      .update(emisionesPasaporte)
      .set({
        loteId: body.loteId ?? undefined,
        empresaId: body.empresaId ?? undefined,
        planId: body.planId ?? undefined,
        montoUsd: body.montoUsd !== undefined ? Number(body.montoUsd) : undefined,
        estadoPago: body.estadoPago ?? undefined,
        metodoPago: body.metodoPago ?? undefined,
        referenciaPago: body.referenciaPago ?? undefined,
        certificadoInternacional:
          typeof body.certificadoInternacional === 'boolean'
            ? body.certificadoInternacional
            : undefined,
        observaciones: body.observaciones ?? undefined,
      })
      .where(eq(emisionesPasaporte.id, body.id));

    const updated = await db.query.emisionesPasaporte.findFirst({
      where: eq(emisionesPasaporte.id, body.id),
    });
    return NextResponse.json({ emision: updated });
  }

  return NextResponse.json({ error: 'Parámetros inválidos.' }, { status: 400 });
}

export async function DELETE(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const resource = searchParams.get('resource');
  const id = searchParams.get('id');

  if (!id || !resource) {
    return NextResponse.json({ error: 'Falta resource o id.' }, { status: 400 });
  }

  if (resource === 'plan') {
    await db.delete(planesMonetizacion).where(eq(planesMonetizacion.id, id));
    return NextResponse.json({ deleted: true });
  }

  if (resource === 'emision') {
    await db.delete(emisionesPasaporte).where(eq(emisionesPasaporte.id, id));
    return NextResponse.json({ deleted: true });
  }

  return NextResponse.json({ error: 'Recurso inválido.' }, { status: 400 });
}
