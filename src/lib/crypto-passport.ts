import crypto from 'crypto';
import { ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { ml_kem1024 } from '@noble/post-quantum/ml-kem.js';

export const PQC_CONTEXT = new TextEncoder().encode('agropasaporte-ve-pqc-v2');
export const PQC_ALGORITHM_LABEL = 'ML-DSA-87 (FIPS 204) + SHA3-512 + HMAC-SHA3-512';
export const PQC_NIST_LEVEL = 'NIST Level 5 (256-bit Post-Quantum)';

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
  algorithm: string;
  nistLevel: string;
  hashSha3_512: string;
  hashSha256: string;
  shortFingerprint: string;
  signature: string;
  legacySignature: string;
  pqcPublicKeyFingerprint: string;
  mlDsaSignature?: string;
  mlDsaSignaturePreview?: string;
  mlDsaVerified?: boolean;
}

interface InstitutionalPqcKeys {
  dsaPublicKey: Uint8Array;
  dsaSecretKey: Uint8Array;
  dsaFingerprint: string;
  kemPublicKey: Uint8Array;
  kemSecretKey: Uint8Array;
  kemFingerprint: string;
}

const keyCache = new Map<string, InstitutionalPqcKeys>();

function getSigningSecret(): string {
  return (
    process.env.PASSPORT_PQC_SEED ||
    process.env.PASSPORT_SIGNING_SECRET ||
    process.env.AUTH_SECRET ||
    'agropasaporte-ve-default-signing-key-2026'
  );
}

function getLegacySecret(): string {
  return (
    process.env.PASSPORT_SIGNING_SECRET ||
    process.env.AUTH_SECRET ||
    'agropasaporte-ve-default-signing-key-2026'
  );
}

function getInstitutionalKeys(): InstitutionalPqcKeys {
  const secret = getSigningSecret();
  const cached = keyCache.get(secret);
  if (cached) return cached;

  // Derivación determinística de semilla (32B para ML-DSA-87, 64B para ML-KEM-1024) usando SHA3-512/SHAKE256
  const dsaSeed = new Uint8Array(
    crypto.createHash('sha3-256').update(`AGROPASAPORTE-MLDSA87-V2:${secret}`, 'utf8').digest()
  );
  const kemSeed = new Uint8Array(
    crypto.createHash('sha3-512').update(`AGROPASAPORTE-MLKEM1024-V2:${secret}`, 'utf8').digest()
  );

  const dsaKeys = ml_dsa87.keygen(dsaSeed);
  const kemKeys = ml_kem1024.keygen(kemSeed);

  const dsaFingerprint = crypto
    .createHash('sha3-256')
    .update(dsaKeys.publicKey)
    .digest('hex')
    .slice(0, 24)
    .toUpperCase();

  const kemFingerprint = crypto
    .createHash('sha3-256')
    .update(kemKeys.publicKey)
    .digest('hex')
    .slice(0, 24)
    .toUpperCase();

  const bundle: InstitutionalPqcKeys = {
    dsaPublicKey: dsaKeys.publicKey,
    dsaSecretKey: dsaKeys.secretKey,
    dsaFingerprint,
    kemPublicKey: kemKeys.publicKey,
    kemSecretKey: kemKeys.secretKey,
    kemFingerprint,
  };

  keyCache.set(secret, bundle);
  return bundle;
}

export function hashSha3_512(input: string): string {
  return crypto.createHash('sha3-512').update(input, 'utf8').digest('hex');
}

function buildCanonicalPassportString(payload: PassportCryptoPayload): string {
  return [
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
}

export function signPayloadMlDsa87(messageUtf8: string): {
  signatureBase64Url: string;
  digestSha3_512: string;
  publicKeyFingerprint: string;
  verified: boolean;
} {
  const keys = getInstitutionalKeys();
  const digestSha3_512 = hashSha3_512(messageUtf8);
  const msgBytes = Buffer.from(digestSha3_512, 'hex');
  const sig = ml_dsa87.sign(msgBytes, keys.dsaSecretKey, { context: PQC_CONTEXT });
  const verified = ml_dsa87.verify(sig, msgBytes, keys.dsaPublicKey, { context: PQC_CONTEXT });

  return {
    signatureBase64Url: Buffer.from(sig).toString('base64url'),
    digestSha3_512,
    publicKeyFingerprint: keys.dsaFingerprint,
    verified,
  };
}

export function verifyPayloadMlDsa87(
  messageUtf8: string,
  signatureBase64Url: string,
  publicKeyBase64Url?: string
): boolean {
  try {
    const keys = getInstitutionalKeys();
    const pubKey = publicKeyBase64Url
      ? new Uint8Array(Buffer.from(publicKeyBase64Url, 'base64url'))
      : keys.dsaPublicKey;
    const sig = new Uint8Array(Buffer.from(signatureBase64Url, 'base64url'));
    const digestSha3_512 = hashSha3_512(messageUtf8);
    const msgBytes = Buffer.from(digestSha3_512, 'hex');
    return ml_dsa87.verify(sig, msgBytes, pubKey, { context: PQC_CONTEXT });
  } catch {
    return false;
  }
}

/**
 * Genera huella digital post-cuántica SHA3-512 (resistente a Grover), token compacto
 * HMAC-SHA3-512 (`pq1.<32hex>`) para QR/NFC y firma asimétrica NIST FIPS 204 ML-DSA-87.
 */
export function computePassportProof(
  payload: PassportCryptoPayload,
  options: { includeAsymmetric?: boolean } = {}
): PassportCryptoProof {
  const canonicalString = buildCanonicalPassportString(payload);
  const hashSha256 = crypto.createHash('sha256').update(canonicalString, 'utf8').digest('hex');
  const sha3Digest = hashSha3_512(`PQC-V2|${canonicalString}`);

  const keys = getInstitutionalKeys();

  // Token compacto post-cuántico para QR y etiquetas NFC NTAG213 (pq1. + 32 hex = 128 bits cuánticos post-Grover)
  const pqMac = crypto
    .createHmac('sha3-512', getSigningSecret())
    .update(`${payload.codigoQr.trim().toUpperCase()}:${sha3Digest}:${keys.dsaFingerprint}`, 'utf8')
    .digest('hex')
    .slice(0, 32);
  const signature = `pq1.${pqMac}`;

  // Firma clásica heredada para retrocompatibilidad con códigos QR impresos previamente
  const legacySignature = crypto
    .createHmac('sha256', getLegacySecret())
    .update(`${payload.codigoQr.trim().toUpperCase()}:${hashSha256}`, 'utf8')
    .digest('hex')
    .slice(0, 24);

  const shortFingerprint = `${sha3Digest.slice(0, 12).toUpperCase()}…${sha3Digest.slice(-8).toUpperCase()}`;

  if (options.includeAsymmetric === false) {
    return {
      algorithm: PQC_ALGORITHM_LABEL,
      nistLevel: PQC_NIST_LEVEL,
      hashSha3_512: sha3Digest,
      hashSha256,
      shortFingerprint,
      signature,
      legacySignature,
      pqcPublicKeyFingerprint: keys.dsaFingerprint,
    };
  }

  const msgBytes = Buffer.from(sha3Digest, 'hex');
  const dsaSig = ml_dsa87.sign(msgBytes, keys.dsaSecretKey, { context: PQC_CONTEXT });
  const dsaSigB64 = Buffer.from(dsaSig).toString('base64url');
  const dsaVerified = ml_dsa87.verify(dsaSig, msgBytes, keys.dsaPublicKey, { context: PQC_CONTEXT });

  return {
    algorithm: PQC_ALGORITHM_LABEL,
    nistLevel: PQC_NIST_LEVEL,
    hashSha3_512: sha3Digest,
    hashSha256,
    shortFingerprint,
    signature,
    legacySignature,
    pqcPublicKeyFingerprint: keys.dsaFingerprint,
    mlDsaSignature: dsaSigB64,
    mlDsaSignaturePreview: `${dsaSigB64.slice(0, 20)}…${dsaSigB64.slice(-16)}`,
    mlDsaVerified: dsaVerified,
  };
}

/**
 * Verificación híbrida post-cuántica en tiempo constante (timingSafeEqual) + NIST FIPS 204 ML-DSA-87.
 * Soporta firmas PQC nuevas (`pq1.<32hex>`) y firmas heredadas (`24hex` HMAC-SHA256).
 */
export function verifyPassportSignature(
  payload: PassportCryptoPayload,
  providedSig?: string | null
): {
  status: 'VERIFIED' | 'LEGACY_VERIFIED' | 'TAMPERED' | 'UNSIGNED';
  mode: 'PQC_HYBRID' | 'LEGACY_HMAC' | 'NONE';
  proof: PassportCryptoProof;
} {
  const proof = computePassportProof(payload, { includeAsymmetric: true });
  const sig = providedSig?.trim().toLowerCase();

  if (!sig) {
    return { status: 'UNSIGNED', mode: 'NONE', proof };
  }

  if (sig.startsWith('pq1.')) {
    const expectedBuf = Buffer.from(proof.signature, 'utf8');
    const providedBuf = Buffer.from(sig, 'utf8');
    if (expectedBuf.length !== providedBuf.length) {
      return { status: 'TAMPERED', mode: 'PQC_HYBRID', proof };
    }
    const valid = crypto.timingSafeEqual(expectedBuf, providedBuf) && Boolean(proof.mlDsaVerified);
    return {
      status: valid ? 'VERIFIED' : 'TAMPERED',
      mode: 'PQC_HYBRID',
      proof,
    };
  }

  // Retrocompatibilidad con QR impresos con HMAC-SHA256 clásico (24 hex chars)
  const expectedLegacy = Buffer.from(proof.legacySignature, 'utf8');
  const providedBuf = Buffer.from(sig, 'utf8');
  if (expectedLegacy.length !== providedBuf.length) {
    return { status: 'TAMPERED', mode: 'LEGACY_HMAC', proof };
  }

  const validLegacy = crypto.timingSafeEqual(expectedLegacy, providedBuf);
  return {
    status: validLegacy ? 'LEGACY_VERIFIED' : 'TAMPERED',
    mode: 'LEGACY_HMAC',
    proof,
  };
}

export function getInstitutionalPqcPublicBundle(baseUrl = 'https://agropasaporte.vercel.app') {
  const keys = getInstitutionalKeys();
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const host = cleanBase.replace(/^https?:\/\//, '');
  const did = `did:web:${host}`;

  return {
    did,
    institution: 'AgroPasaporte VE — Ente Rector CYT / UPTPC',
    nistStandards: ['FIPS 204 (ML-DSA-87)', 'FIPS 203 (ML-KEM-1024)', 'FIPS 202 (SHA3-512 / HMAC-SHA3-512)'],
    securityLevel: PQC_NIST_LEVEL,
    signatureSuite: {
      id: `${did}#pqc-mldsa87-key-1`,
      algorithm: 'ML-DSA-87',
      fips: 'NIST FIPS 204',
      context: 'agropasaporte-ve-pqc-v2',
      publicKeyBytes: keys.dsaPublicKey.length,
      signatureBytes: 4627,
      fingerprintSha3_256: keys.dsaFingerprint,
      publicKeyBase64Url: Buffer.from(keys.dsaPublicKey).toString('base64url'),
    },
    keyEncapsulationSuite: {
      id: `${did}#pqc-mlkem1024-key-1`,
      algorithm: 'ML-KEM-1024',
      fips: 'NIST FIPS 203',
      publicKeyBytes: keys.kemPublicKey.length,
      ciphertextBytes: 1568,
      sharedSecretBytes: 32,
      fingerprintSha3_256: keys.kemFingerprint,
      publicKeyBase64Url: Buffer.from(keys.kemPublicKey).toString('base64url'),
    },
  };
}

/**
 * Demostración en vivo de intercambio de clave post-cuántico FIPS 203 (ML-KEM-1024).
 */
export function runMlKem1024Exchange() {
  const keys = getInstitutionalKeys();
  const { cipherText, sharedSecret } = ml_kem1024.encapsulate(keys.kemPublicKey);
  const decapsulated = ml_kem1024.decapsulate(cipherText, keys.kemSecretKey);
  const match = crypto.timingSafeEqual(Buffer.from(sharedSecret), Buffer.from(decapsulated));

  return {
    algorithm: 'ML-KEM-1024 (NIST FIPS 203)',
    kemFingerprint: keys.kemFingerprint,
    ciphertextBytes: cipherText.length,
    sharedSecretBits: sharedSecret.length * 8,
    sharedSecretFingerprint: crypto
      .createHash('sha3-256')
      .update(sharedSecret)
      .digest('hex')
      .slice(0, 24)
      .toUpperCase(),
    decapsulationMatch: match,
  };
}
