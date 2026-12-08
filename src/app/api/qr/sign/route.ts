import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { lotes, empresas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { computePassportProof } from '@/lib/crypto-passport';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autorizado para emitir firmas criptográficas.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const codigoQr = searchParams.get('codigoQr')?.trim();
  if (!codigoQr) {
    return NextResponse.json({ error: 'Falta el parámetro codigoQr.' }, { status: 400 });
  }

  await ensureDatabaseReady();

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
  const userId = (session.user as { id?: string }).id;
  const role = (session.user as { role?: string }).role;

  if (role !== 'SUPER_ADMIN' && empresa.userId !== userId) {
    return NextResponse.json({ error: 'Sin permisos para firmar este lote.' }, { status: 403 });
  }

  const proof = computePassportProof(
    {
      codigoQr: lote.codigoQr,
      empresaId: empresa.id,
      rif: empresa.rif,
      rubro: lote.rubro,
      variedad: lote.variedad,
      fechaCosecha: lote.fechaCosecha,
      pesoKg: lote.pesoKg,
      humedadFinal: lote.humedadFinal,
      notasCata: lote.notasCata,
    },
    { includeAsymmetric: true }
  );

  const signedPath = `/p/${encodeURIComponent(lote.codigoQr)}?sig=${proof.signature}`;

  return NextResponse.json({
    codigoQr: lote.codigoQr,
    algorithm: proof.algorithm,
    nistLevel: proof.nistLevel,
    hashSha3_512: proof.hashSha3_512,
    hashSha256: proof.hashSha256,
    shortFingerprint: proof.shortFingerprint,
    signature: proof.signature,
    pqcPublicKeyFingerprint: proof.pqcPublicKeyFingerprint,
    mlDsaSignaturePreview: proof.mlDsaSignaturePreview,
    mlDsaVerified: proof.mlDsaVerified,
    signedPath,
    nfcPath: `${signedPath}&channel=nfc`,
    vcPath: `/api/passport/${encodeURIComponent(lote.codigoQr)}/vc`,
  });
}
