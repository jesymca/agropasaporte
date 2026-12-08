import { NextResponse } from 'next/server';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { lotes, empresas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { verifyPassportSignature } from '@/lib/crypto-passport';
import { logSecurityAuditEvent } from '@/lib/security-audit';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ codigoQr: string }> }
) {
  await ensureDatabaseReady();
  const { codigoQr } = await context.params;
  const decodedCode = decodeURIComponent(codigoQr).trim();
  const { searchParams } = new URL(request.url);
  const sig = searchParams.get('sig');

  if (!decodedCode || /['";]|--|\b(DROP|UNION|SELECT)\b/i.test(decodedCode)) {
    await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'API_MALFORMED_OR_SQLI_QR_PARAM',
      categoria: 'INTRUSION',
      severidad: 'HIGH',
      resultado: 'MITIGADO',
      origen: 'API_EXTERNA',
      endpoint: `GET /api/passport/${encodeURIComponent(decodedCode)}/verify`,
      codigoLote: decodedCode.slice(0, 60),
      payloadEnviado: { codigoQr: decodedCode, sig },
      detalleDefensa:
        'Parámetro codigoQr sospechoso interceptado antes de ejecución; Drizzle ORM parametrizado protege la consulta.',
    });
    return NextResponse.json(
      { valid: false, status: 'REJECTED', error: 'Formato de código QR inválido.' },
      { status: 400 }
    );
  }

  const found = await db
    .select({ lote: lotes, empresa: empresas })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .where(eq(lotes.codigoQr, decodedCode))
    .limit(1);

  if (!found.length) {
    return NextResponse.json({ valid: false, error: 'Lote no encontrado.' }, { status: 404 });
  }

  const { lote, empresa } = found[0];
  const verification = verifyPassportSignature(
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
    sig
  );

  const isVerified =
    verification.status === 'VERIFIED' || verification.status === 'LEGACY_VERIFIED';

  const audit = await logSecurityAuditEvent({
    headers: request.headers,
    evento:
      verification.status === 'TAMPERED'
        ? 'API_TAMPERED_SIGNATURE_DETECTED'
        : isVerified
          ? 'API_PQC_VERIFY_SUCCESS'
          : 'API_UNSIGNED_QUERY',
    categoria: verification.status === 'TAMPERED' ? 'ATAQUE_FALSIFICACION' : 'USO_API',
    severidad:
      verification.status === 'TAMPERED' ? 'CRITICAL' : isVerified ? 'INFO' : 'LOW',
    resultado:
      verification.status === 'TAMPERED'
        ? 'BLOQUEADO'
        : isVerified
          ? 'VERIFICADO'
          : 'DETECTADO',
    origen: 'API_EXTERNA',
    endpoint: `GET /api/passport/${decodedCode}/verify`,
    codigoLote: lote.codigoQr,
    payloadEnviado: { codigoQr: lote.codigoQr, sig: sig || null },
    detalleDefensa:
      verification.status === 'TAMPERED'
        ? 'Firma digital inválida rechazada con timingSafeEqual y ML-DSA-87.'
        : isVerified
          ? `Verificación PQC exitosa (${verification.proof.algorithm}).`
          : 'Consulta pública de integridad SHA3-512 sin token QR adjunto.',
  });

  return NextResponse.json({
    valid: isVerified,
    status: verification.status,
    mode: verification.mode,
    codigoQr: lote.codigoQr,
    empresa: empresa.nombreComercial,
    finca: empresa.nombreFinca,
    algorithm: verification.proof.algorithm,
    nistLevel: verification.proof.nistLevel,
    hashSha3_512: verification.proof.hashSha3_512,
    pqcPublicKeyFingerprint: verification.proof.pqcPublicKeyFingerprint,
    mlDsaVerified: verification.proof.mlDsaVerified,
    eudrStatus: empresa.eudrEstado,
    auditLogId: audit.id,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ codigoQr: string }> }
) {
  await ensureDatabaseReady();
  const { codigoQr } = await context.params;
  const decodedCode = decodeURIComponent(codigoQr).trim();
  const body = await request.json();

  const found = await db
    .select({ lote: lotes, empresa: empresas })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .where(eq(lotes.codigoQr, decodedCode))
    .limit(1);

  if (!found.length) {
    return NextResponse.json({ valid: false, error: 'Lote no encontrado.' }, { status: 404 });
  }

  const { lote, empresa } = found[0];
  const candidatePayload = {
    codigoQr: lote.codigoQr,
    empresaId: empresa.id,
    rif: empresa.rif,
    rubro: lote.rubro,
    variedad: typeof body.variedad === 'string' ? body.variedad : lote.variedad,
    fechaCosecha: lote.fechaCosecha,
    pesoKg: body.pesoKg !== undefined ? Number(body.pesoKg) : lote.pesoKg,
    humedadFinal: body.humedadFinal !== undefined ? Number(body.humedadFinal) : lote.humedadFinal,
    notasCata: typeof body.notasCata === 'string' ? body.notasCata : lote.notasCata,
  };

  const verification = verifyPassportSignature(candidatePayload, body.sig);
  const isVerified =
    verification.status === 'VERIFIED' || verification.status === 'LEGACY_VERIFIED';

  const audit = await logSecurityAuditEvent({
    headers: request.headers,
    evento: isVerified ? 'API_POST_PAYLOAD_VERIFIED' : 'API_PAYLOAD_TAMPER_BLOCKED',
    categoria: isVerified ? 'USO_API' : 'ALTERACION_DATOS',
    severidad: isVerified ? 'INFO' : 'CRITICAL',
    resultado: isVerified ? 'VERIFICADO' : 'BLOQUEADO',
    origen: 'API_EXTERNA',
    endpoint: `POST /api/passport/${decodedCode}/verify`,
    codigoLote: lote.codigoQr,
    payloadEnviado: body,
    detalleDefensa: isVerified
      ? 'Payload íntegro y firma post-cuántica válida.'
      : 'Discrepancia detectada entre datos enviados y firma SHA3-512 / ML-DSA-87 oficial; alteración bloqueada.',
  });

  return NextResponse.json(
    {
      valid: isVerified,
      status: verification.status,
      mode: verification.mode,
      hashSha3_512Calculado: verification.proof.hashSha3_512,
      auditLogId: audit.id,
    },
    { status: isVerified ? 200 : 422 }
  );
}
