import crypto from 'crypto';

export interface PassportCryptoPayload {
  codigoQr: string;
  empresaId: string;
  rif: string;
  rubro: string;
  variedad: string;
  fechaCosecha: string;
  pesoKg: number;
  humedadFinal: number;
  notasCata: string;
}

export interface PassportCryptoProof {
  algorithm: 'HMAC-SHA256 + SHA-256';
  hashSha256: string;
  shortFingerprint: string;
  signature: string;
}

function getSigningSecret(): string {
  return (
    process.env.PASSPORT_SIGNING_SECRET ||
    process.env.AUTH_SECRET ||
    'agropasaporte-ve-default-signing-key-2026'
  );
}

/**
 * Genera una huella digital determinística SHA-256 sobre los datos agronómicos
 * y de origen del lote, y la firma con HMAC-SHA256 usando la clave institucional.
 */
export function computePassportProof(payload: PassportCryptoPayload): PassportCryptoProof {
  const canonicalString = [
    payload.codigoQr.trim().toUpperCase(),
    payload.empresaId.trim(),
    payload.rif.trim().toUpperCase(),
    payload.rubro.trim().toUpperCase(),
    payload.variedad.trim(),
    payload.fechaCosecha.trim(),
    String(Number(payload.pesoKg) || 0),
    String(Number(payload.humedadFinal) || 0),
    payload.notasCata.trim(),
  ].join('|');

  const hashSha256 = crypto.createHash('sha256').update(canonicalString, 'utf8').digest('hex');

  const fullHmac = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${payload.codigoQr.trim().toUpperCase()}:${hashSha256}`, 'utf8')
    .digest('hex');

  // 24 caracteres hex (96 bits de entropía MAC): compacto para QR de empaques y resistente a falsificación
  const signature = fullHmac.slice(0, 24);
  const shortFingerprint = `${hashSha256.slice(0, 12).toUpperCase()}…${hashSha256.slice(-8).toUpperCase()}`;

  return {
    algorithm: 'HMAC-SHA256 + SHA-256',
    hashSha256,
    shortFingerprint,
    signature,
  };
}

/**
 * Verificación en tiempo constante (timingSafeEqual) para mitigar ataques de temporización.
 */
export function verifyPassportSignature(
  payload: PassportCryptoPayload,
  providedSig?: string | null
): {
  status: 'VERIFIED' | 'TAMPERED' | 'UNSIGNED';
  proof: PassportCryptoProof;
} {
  const proof = computePassportProof(payload);
  const sig = providedSig?.trim().toLowerCase();

  if (!sig) {
    return { status: 'UNSIGNED', proof };
  }

  const expectedBuf = Buffer.from(proof.signature, 'utf8');
  const providedBuf = Buffer.from(sig, 'utf8');

  if (expectedBuf.length !== providedBuf.length) {
    return { status: 'TAMPERED', proof };
  }

  const valid = crypto.timingSafeEqual(expectedBuf, providedBuf);
  return {
    status: valid ? 'VERIFIED' : 'TAMPERED',
    proof,
  };
}
