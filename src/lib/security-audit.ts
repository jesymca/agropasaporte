import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { securityAuditLogs } from '@/db/schema';
import { count } from 'drizzle-orm';
import { hashSha3_512 } from '@/lib/crypto-passport';
import { extractClientIpInfo } from '@/lib/visit-logger';

export type SecuritySeverity = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type SecurityOutcome = 'VERIFICADO' | 'BLOQUEADO' | 'MITIGADO' | 'DETECTADO';

export async function logSecurityAuditEvent(input: {
  headers?: Headers;
  ipOverride?: string;
  evento: string;
  categoria: string;
  severidad: SecuritySeverity;
  resultado: SecurityOutcome;
  origen: string;
  endpoint: string;
  codigoLote?: string | null;
  payloadEnviado: unknown;
  detalleDefensa: string;
}) {
  await ensureDatabaseReady();

  const ipAddress = input.ipOverride || (input.headers ? extractClientIpInfo(input.headers).ipAddress : '127.0.0.1');
  const id = crypto.randomUUID();
  const payloadStr =
    typeof input.payloadEnviado === 'string'
      ? input.payloadEnviado
      : JSON.stringify(input.payloadEnviado);
  const now = new Date();
  const sha3Hash = hashSha3_512(
    `${id}|${input.evento}|${input.severidad}|${input.resultado}|${ipAddress}|${payloadStr}|${now.toISOString()}`
  );

  await db.insert(securityAuditLogs).values({
    id,
    evento: input.evento,
    categoria: input.categoria,
    severidad: input.severidad,
    resultado: input.resultado,
    origen: input.origen,
    ipAddress,
    endpoint: input.endpoint,
    codigoLote: input.codigoLote ?? null,
    payloadEnviado: payloadStr.slice(0, 1200),
    detalleDefensa: input.detalleDefensa.slice(0, 600),
    sha3Hash,
    createdAt: now,
  });

  return { id, sha3Hash, ipAddress };
}

export async function ensureInitialSecurityExamples() {
  await ensureDatabaseReady();
  const [{ value }] = await db.select({ value: count() }).from(securityAuditLogs);
  if (value > 0) return;

  const base = Date.now();
  const examples: Array<typeof securityAuditLogs.$inferInsert> = [
    {
      id: 'sec-seed-1',
      evento: 'API_PQC_VERIFY_SUCCESS',
      categoria: 'USO_API',
      severidad: 'INFO',
      resultado: 'VERIFICADO',
      origen: 'API_EXTERNA',
      ipAddress: '190.202.41.18',
      endpoint: 'GET /api/passport/VE-CACAO-2026-001/verify',
      codigoLote: 'VE-CACAO-2026-001',
      payloadEnviado: '{"codigoQr":"VE-CACAO-2026-001","sig":"pq1.7c7829a4..."}',
      detalleDefensa:
        'Verificación exitosa con HMAC-SHA3-512 (timingSafeEqual) y firma asimétrica NIST FIPS 204 ML-DSA-87.',
      sha3Hash: hashSha3_512('sec-seed-1|API_PQC_VERIFY_SUCCESS'),
      createdAt: new Date(base - 180000),
    },
    {
      id: 'sec-seed-2',
      evento: 'PQC_ML_KEM_1024_KEY_EXCHANGE',
      categoria: 'POST_CUANTICO',
      severidad: 'LOW',
      resultado: 'VERIFICADO',
      origen: 'SIMULADOR_SOC',
      ipAddress: '186.91.112.40',
      endpoint: 'POST /api/pqc/public-key',
      codigoLote: null,
      payloadEnviado: '{"kem":"ML-KEM-1024","securityLevel":"NIST-5"}',
      detalleDefensa:
        'Encapsulación y desencapsulación ML-KEM-1024 completada (1568B ciphertext, secreto compartido de 256 bits).',
      sha3Hash: hashSha3_512('sec-seed-2|PQC_ML_KEM_1024_KEY_EXCHANGE'),
      createdAt: new Date(base - 120000),
    },
    {
      id: 'sec-seed-3',
      evento: 'ATTACK_SQL_INJECTION_PROBE',
      categoria: 'INTRUSION',
      severidad: 'HIGH',
      resultado: 'MITIGADO',
      origen: 'SIMULADOR_SOC',
      ipAddress: '45.142.212.19',
      endpoint: 'GET /api/passport/%27%20OR%201%3D1--/verify',
      codigoLote: "' OR 1=1--",
      payloadEnviado: '{"codigoQr":"\' OR 1=1; DROP TABLE lotes;--"}',
      detalleDefensa:
        'Consultas parametrizadas Drizzle ORM + validación estricta de código QR neutralizaron el vector SQLi sin acceso a BD.',
      sha3Hash: hashSha3_512('sec-seed-3|ATTACK_SQL_INJECTION_PROBE'),
      createdAt: new Date(base - 60000),
    },
    {
      id: 'sec-seed-4',
      evento: 'ATTACK_TAMPERED_QR_SIGNATURE',
      categoria: 'ATAQUE_FALSIFICACION',
      severidad: 'CRITICAL',
      resultado: 'BLOQUEADO',
      origen: 'VERIFICADOR_QR',
      ipAddress: '181.209.77.54',
      endpoint: 'GET /p/VE-CACAO-2026-001?sig=pq1.deadbeef0000',
      codigoLote: 'VE-CACAO-2026-001',
      payloadEnviado: '{"codigoQr":"VE-CACAO-2026-001","sig":"pq1.deadbeef0000deadbeef0000"}',
      detalleDefensa:
        'Alerta Roja disparada: firma QR falsificada rechazada por crypto.timingSafeEqual y huella SHA3-512.',
      sha3Hash: hashSha3_512('sec-seed-4|ATTACK_TAMPERED_QR_SIGNATURE'),
      createdAt: new Date(base - 20000),
    },
  ];

  await db.insert(securityAuditLogs).values(examples);
}
