import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { iotLecturas, lotes, empresas } from '@/db/schema';
import { asc, eq, and } from 'drizzle-orm';
import { hashSha3_512 } from '@/lib/crypto-passport';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const loteIdParam = searchParams.get('loteId')?.trim();
  const codigoQrParam = searchParams.get('codigoQr')?.trim();

  if (!loteIdParam && !codigoQrParam) {
    return NextResponse.json({ error: 'Indica loteId o codigoQr.' }, { status: 400 });
  }

  const lote = loteIdParam
    ? await db.query.lotes.findFirst({ where: eq(lotes.id, loteIdParam) })
    : await db.query.lotes.findFirst({ where: eq(lotes.codigoQr, codigoQrParam!) });

  if (!lote) {
    return NextResponse.json({ error: 'Lote no encontrado.' }, { status: 404 });
  }

  const readings = await db
    .select()
    .from(iotLecturas)
    .where(eq(iotLecturas.loteId, lote.id))
    .orderBy(asc(iotLecturas.recordedAt));

  return NextResponse.json({
    loteId: lote.id,
    codigoQr: lote.codigoQr,
    totalReadings: readings.length,
    readings,
  });
}

/**
 * Ingesta de telemetría IoT (ESP32 / LoRaWAN TTN / MQTT-HTTP Bridge o registro desde panel).
 * Acepta sesión autenticada de productor/admin o cabecera `x-iot-api-key`.
 */
export async function POST(request: Request) {
  await ensureDatabaseReady();
  const iotKeyHeader = request.headers.get('x-iot-api-key')?.trim();
  const expectedKey = process.env.IOT_INGEST_KEY?.trim() || process.env.PASSPORT_SIGNING_SECRET?.trim();
  const keyAuthorized = Boolean(iotKeyHeader && expectedKey && iotKeyHeader === expectedKey);

  const session = keyAuthorized ? null : await auth();
  if (!keyAuthorized && !session?.user) {
    return NextResponse.json(
      { error: 'No autorizado. Inicia sesión o envía x-iot-api-key válida.' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const loteIdOrCode = String(body.loteId || body.codigoQr || '').trim();
  if (!loteIdOrCode) {
    return NextResponse.json({ error: 'Falta loteId o codigoQr.' }, { status: 400 });
  }

  const lote = body.loteId
    ? await db.query.lotes.findFirst({ where: eq(lotes.id, loteIdOrCode) })
    : await db.query.lotes.findFirst({ where: eq(lotes.codigoQr, loteIdOrCode) });

  if (!lote) {
    return NextResponse.json({ error: 'Lote no encontrado.' }, { status: 404 });
  }

  if (!keyAuthorized && session?.user) {
    const role = (session.user as { role?: string }).role;
    const userId = (session.user as { id?: string }).id!;
    if (role !== 'SUPER_ADMIN') {
      const ownerEmpresa = await db.query.empresas.findFirst({
        where: and(eq(empresas.id, lote.empresaId), eq(empresas.userId, userId)),
      });
      if (!ownerEmpresa) {
        return NextResponse.json({ error: 'Sin permisos sobre este lote.' }, { status: 403 });
      }
    }
  }

  const temperaturaC = Number(body.temperaturaC);
  if (!Number.isFinite(temperaturaC) || temperaturaC < -10 || temperaturaC > 100) {
    return NextResponse.json({ error: 'temperaturaC inválida (-10 a 100 °C).' }, { status: 400 });
  }

  const etapa =
    body.etapa === 'SECADO' || body.etapa === 'ALMACENAMIENTO' ? body.etapa : 'FERMENTACION';
  const deviceId = String(body.deviceId || 'ESP32-AGROPASAPORTE-01').trim().slice(0, 64);
  const protocolo = String(body.protocolo || 'MQTT_HTTP').trim().slice(0, 32);
  const humedadRelativaPct =
    body.humedadRelativaPct !== undefined && body.humedadRelativaPct !== null && body.humedadRelativaPct !== ''
      ? Number(body.humedadRelativaPct)
      : null;
  const humedadGranoPct =
    body.humedadGranoPct !== undefined && body.humedadGranoPct !== null && body.humedadGranoPct !== ''
      ? Number(body.humedadGranoPct)
      : null;
  const ph =
    body.ph !== undefined && body.ph !== null && body.ph !== '' ? Number(body.ph) : null;
  const bateriaPct =
    body.bateriaPct !== undefined && body.bateriaPct !== null && body.bateriaPct !== ''
      ? Number(body.bateriaPct)
      : 98;

  const recordedAt = body.recordedAt ? new Date(body.recordedAt) : new Date();
  const sha3Hash = hashSha3_512(
    `${lote.id}|${deviceId}|${etapa}|${temperaturaC}|${humedadGranoPct ?? ''}|${ph ?? ''}|${recordedAt.toISOString()}`
  );

  const id = crypto.randomUUID();
  await db.insert(iotLecturas).values({
    id,
    loteId: lote.id,
    deviceId,
    protocolo,
    etapa,
    temperaturaC,
    humedadRelativaPct,
    humedadGranoPct,
    ph,
    bateriaPct,
    sha3Hash,
    recordedAt,
  });

  const created = await db.query.iotLecturas.findFirst({ where: eq(iotLecturas.id, id) });
  return NextResponse.json({ ok: true, reading: created }, { status: 201 });
}
