import { NextResponse } from 'next/server';
import {
  getInstitutionalPqcPublicBundle,
  runMlKem1024Exchange,
  signPayloadMlDsa87,
  verifyPayloadMlDsa87,
} from '@/lib/crypto-passport';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const bundle = getInstitutionalPqcPublicBundle(origin);
  return NextResponse.json(bundle, {
    headers: {
      'Cache-Control': 'public, max-age=300',
    },
  });
}

/**
 * Permite validar firmas ML-DSA-87 o ejecutar una demostración en vivo de
 * encapsulación cuántica ML-KEM-1024 y firma ML-DSA-87 contra el nodo institucional.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body?.action === 'verify' && typeof body.message === 'string' && typeof body.signature === 'string') {
      const valid = verifyPayloadMlDsa87(body.message, body.signature, body.publicKeyBase64Url);
      return NextResponse.json({
        ok: true,
        algorithm: 'ML-DSA-87 (NIST FIPS 204)',
        valid,
      });
    }

    const sampleMessage =
      typeof body?.message === 'string' && body.message.trim()
        ? body.message.trim()
        : `AGROPASAPORTE-VE-PQC-CHECK|${new Date().toISOString()}`;

    const dsa = signPayloadMlDsa87(sampleMessage);
    const kem = runMlKem1024Exchange();

    return NextResponse.json({
      ok: true,
      message: sampleMessage,
      mlDsa87: {
        algorithm: 'ML-DSA-87 (NIST FIPS 204)',
        securityLevel: 'NIST Level 5 (256-bit PQ)',
        digestSha3_512: dsa.digestSha3_512,
        publicKeyFingerprint: dsa.publicKeyFingerprint,
        signatureBytes: Buffer.from(dsa.signatureBase64Url, 'base64url').length,
        signaturePreview: `${dsa.signatureBase64Url.slice(0, 32)}…${dsa.signatureBase64Url.slice(-24)}`,
        verified: dsa.verified,
      },
      mlKem1024: kem,
    });
  } catch {
    return NextResponse.json({ error: 'Error procesando prueba post-cuántica.' }, { status: 400 });
  }
}
