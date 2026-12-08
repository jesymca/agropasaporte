import { NextResponse } from 'next/server';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { lotes, empresas, iotLecturas } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { buildW3CVerifiableCredential } from '@/lib/verifiable-credential';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ codigoQr: string }> }
) {
  await ensureDatabaseReady();
  const { codigoQr } = await context.params;
  const decodedCode = decodeURIComponent(codigoQr).trim();
  const { origin, searchParams } = new URL(request.url);

  const resultado = await db
    .select({ lote: lotes, empresa: empresas })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .where(eq(lotes.codigoQr, decodedCode))
    .limit(1);

  if (!resultado.length) {
    return NextResponse.json({ error: 'Pasaporte no encontrado.' }, { status: 404 });
  }

  const { lote, empresa } = resultado[0];
  const readings = await db
    .select()
    .from(iotLecturas)
    .where(eq(iotLecturas.loteId, lote.id))
    .orderBy(asc(iotLecturas.recordedAt));

  const temps = readings.map((r) => r.temperaturaC);
  const phs = readings.map((r) => r.ph).filter((v): v is number => v !== null && v !== undefined);
  const moistures = readings
    .map((r) => r.humedadGranoPct)
    .filter((v): v is number => v !== null && v !== undefined);

  const vc = buildW3CVerifiableCredential({
    baseUrl: process.env.NEXT_PUBLIC_APP_URL || origin,
    lote,
    empresa,
    iotSummary: {
      totalReadings: readings.length,
      maxTempC: temps.length > 0 ? Math.max(...temps) : null,
      minPh: phs.length > 0 ? Math.min(...phs) : null,
      lastGrainMoisturePct: moistures.length > 0 ? moistures[moistures.length - 1] : null,
      devices: Array.from(new Set(readings.map((r) => r.deviceId))),
    },
  });

  const download = searchParams.get('download') === '1';
  return NextResponse.json(vc, {
    headers: download
      ? {
          'Content-Disposition': `attachment; filename="${lote.codigoQr}.vc.json"`,
        }
      : undefined,
  });
}
