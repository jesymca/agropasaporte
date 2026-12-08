import { NextResponse } from 'next/server';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { lotes, empresas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { buildEudrDueDiligenceStatement } from '@/lib/eudr';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const codigoQr = searchParams.get('codigoQr')?.trim();
  if (!codigoQr) {
    return NextResponse.json({ error: 'Falta parámetro codigoQr.' }, { status: 400 });
  }

  const resultado = await db
    .select({ lote: lotes, empresa: empresas })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .where(eq(lotes.codigoQr, codigoQr))
    .limit(1);

  if (!resultado.length) {
    return NextResponse.json({ error: 'Lote no encontrado.' }, { status: 404 });
  }

  const { lote, empresa } = resultado[0];
  const dds = buildEudrDueDiligenceStatement({
    codigoQr: lote.codigoQr,
    rubro: lote.rubro,
    pesoKg: lote.pesoKg,
    fechaCosecha: lote.fechaCosecha,
    empresa,
  });

  const download = searchParams.get('download') === '1';
  return NextResponse.json(dds, {
    headers: download
      ? {
          'Content-Disposition': `attachment; filename="EUDR-DDS-${lote.codigoQr}.geojson"`,
        }
      : undefined,
  });
}
