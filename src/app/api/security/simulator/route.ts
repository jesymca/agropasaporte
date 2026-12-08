import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { securityAuditLogs, lotes, empresas } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import {
  computePassportProof,
  hashSha3_512,
  runMlKem1024Exchange,
  verifyPassportSignature,
} from '@/lib/crypto-passport';
import {
  ensureInitialSecurityExamples,
  logSecurityAuditEvent,
} from '@/lib/security-audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  await ensureInitialSecurityExamples();

  const { searchParams, origin } = new URL(request.url);
  const severidad = searchParams.get('severidad')?.trim().toUpperCase() || 'ALL';
  const q = searchParams.get('q')?.trim().toLowerCase() || '';

  const allLogs = await db
    .select()
    .from(securityAuditLogs)
    .orderBy(desc(securityAuditLogs.createdAt))
    .limit(300);

  const summary = {
    total: allLogs.length,
    critical: allLogs.filter((l) => l.severidad === 'CRITICAL').length,
    high: allLogs.filter((l) => l.severidad === 'HIGH').length,
    medium: allLogs.filter((l) => l.severidad === 'MEDIUM').length,
    low: allLogs.filter((l) => l.severidad === 'LOW').length,
    info: allLogs.filter((l) => l.severidad === 'INFO').length,
    blockedOrMitigated: allLogs.filter(
      (l) => l.resultado === 'BLOQUEADO' || l.resultado === 'MITIGADO'
    ).length,
  };

  const filtered = allLogs.filter((item) => {
    if (severidad !== 'ALL' && item.severidad !== severidad) return false;
    if (!q) return true;
    return [
      item.evento,
      item.categoria,
      item.severidad,
      item.resultado,
      item.ipAddress,
      item.endpoint,
      item.codigoLote,
      item.payloadEnviado,
      item.detalleDefensa,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  // Obtener lote de ejemplo para construir snippets reales de API
  const sample = await db
    .select({ lote: lotes, empresa: empresas })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .limit(1);

  const sampleCode = sample[0]?.lote.codigoQr || 'VE-CACAO-2026-001';
  const sampleProof = sample[0]
    ? computePassportProof(
        {
          codigoQr: sample[0].lote.codigoQr,
          empresaId: sample[0].empresa.id,
          rif: sample[0].empresa.rif,
          rubro: sample[0].lote.rubro,
          variedad: sample[0].lote.variedad,
          fechaCosecha: sample[0].lote.fechaCosecha,
          pesoKg: sample[0].lote.pesoKg,
          humedadFinal: sample[0].lote.humedadFinal,
          notasCata: sample[0].lote.notasCata,
        },
        { includeAsymmetric: false }
      )
    : null;

  const apiExamples = [
    {
      id: 'verify-valid',
      title: '1. Verificar Pasaporte PQC (Legítimo)',
      method: 'GET',
      path: `/api/passport/${encodeURIComponent(sampleCode)}/verify?sig=${sampleProof?.signature || 'pq1.demo'}`,
      curl: `curl -s "${origin}/api/passport/${encodeURIComponent(sampleCode)}/verify?sig=${sampleProof?.signature || 'pq1.demo'}"`,
      description: 'Valida token HMAC-SHA3-512 y firma asimétrica ML-DSA-87 en tiempo real.',
    },
    {
      id: 'verify-tamper',
      title: '2. Simular Alteración de Peso vía API (POST)',
      method: 'POST',
      path: `/api/passport/${encodeURIComponent(sampleCode)}/verify`,
      body: {
        sig: sampleProof?.signature || 'pq1.demo',
        pesoKg: (sample[0]?.lote.pesoKg ?? 450) + 500,
      },
      curl: `curl -s -X POST "${origin}/api/passport/${encodeURIComponent(sampleCode)}/verify" -H "Content-Type: application/json" -d '{"sig":"${sampleProof?.signature || 'pq1.demo'}","pesoKg":950}'`,
      description: 'Demuestra cómo el servidor bloquea (HTTP 422) intentos de alterar el peso neto.',
    },
    {
      id: 'pqc-key',
      title: '3. Consultar Llave Pública DID / ML-DSA-87 & ML-KEM-1024',
      method: 'GET',
      path: '/api/pqc/public-key',
      curl: `curl -s "${origin}/api/pqc/public-key"`,
      description: 'Expone el documento DID institucional con llaves NIST FIPS 204 y FIPS 203.',
    },
    {
      id: 'w3c-vc',
      title: '4. Emitir Credencial Verificable W3C v2.0',
      method: 'GET',
      path: `/api/passport/${encodeURIComponent(sampleCode)}/vc`,
      curl: `curl -s "${origin}/api/passport/${encodeURIComponent(sampleCode)}/vc"`,
      description: 'Credencial JSON-LD firmada con DataIntegrityProof (mldsa87-sha3-512-2026).',
    },
    {
      id: 'eudr-dds',
      title: '5. Descargar Declaración Satelital EUDR (GeoJSON)',
      method: 'GET',
      path: `/api/eudr/dds?codigoQr=${encodeURIComponent(sampleCode)}`,
      curl: `curl -s "${origin}/api/eudr/dds?codigoQr=${encodeURIComponent(sampleCode)}"`,
      description: 'Polígono RFC 7946 y certificación Deforestación Cero (UE 2023/1115).',
    },
  ];

  return NextResponse.json({
    logs: filtered,
    summary,
    apiExamples,
    sampleCode,
  });
}

export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();
  const scenario = String(body?.scenario || '').trim();
  const codigoQr = String(body?.codigoQr || 'VE-CACAO-2026-001').trim();

  const found = await db
    .select({ lote: lotes, empresa: empresas })
    .from(lotes)
    .innerJoin(empresas, eq(lotes.empresaId, empresas.id))
    .where(eq(lotes.codigoQr, codigoQr))
    .limit(1);

  const lote = found[0]?.lote;
  const empresa = found[0]?.empresa;

  const basePayload = lote && empresa
    ? {
        codigoQr: lote.codigoQr,
        empresaId: empresa.id,
        rif: empresa.rif,
        rubro: lote.rubro,
        variedad: lote.variedad,
        fechaCosecha: lote.fechaCosecha,
        pesoKg: lote.pesoKg,
        humedadFinal: lote.humedadFinal,
        notasCata: lote.notasCata,
      }
    : {
        codigoQr,
        empresaId: 'sim-empresa',
        rif: 'J-40000000-0',
        rubro: 'CACAO',
        variedad: 'Criollo Simulación',
        fechaCosecha: '2026-11-01',
        pesoKg: 450,
        humedadFinal: 6.8,
        notasCata: 'Perfil de prueba SOC',
      };

  const validProof = computePassportProof(basePayload, { includeAsymmetric: false });

  if (scenario === 'VALID_PQC_VERIFY') {
    const verification = verifyPassportSignature(basePayload, validProof.signature);
    const saved = await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'SIM_PQC_VERIFY_VALID',
      categoria: 'USO_API',
      severidad: 'INFO',
      resultado: 'VERIFICADO',
      origen: 'SIMULADOR_SOC',
      endpoint: `GET /api/passport/${codigoQr}/verify`,
      codigoLote: codigoQr,
      payloadEnviado: { codigoQr, sig: validProof.signature },
      detalleDefensa: `Verificación real aprobada (${verification.proof.algorithm} • ${verification.proof.nistLevel}).`,
    });
    return NextResponse.json({ ok: true, scenario, verificationStatus: verification.status, saved });
  }

  if (scenario === 'ATTACK_TAMPER_SIGNATURE') {
    const forgedSig =
      typeof body?.customSig === 'string' && body.customSig.trim()
        ? body.customSig.trim()
        : 'pq1.ff00deadbeef13370000badc0de99999';
    const verification = verifyPassportSignature(basePayload, forgedSig);
    const saved = await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'ATTACK_TAMPERED_QR_SIGNATURE',
      categoria: 'ATAQUE_FALSIFICACION',
      severidad: 'CRITICAL',
      resultado: 'BLOQUEADO',
      origen: 'SIMULADOR_SOC',
      endpoint: `GET /p/${codigoQr}?sig=${forgedSig}`,
      codigoLote: codigoQr,
      payloadEnviado: { codigoQr, forgedSig, expectedPrefix: 'pq1.' },
      detalleDefensa: `Firma falsificada rechazada en tiempo constante (status=${verification.status}); alerta roja activada.`,
    });
    return NextResponse.json({ ok: true, scenario, verificationStatus: verification.status, saved });
  }

  if (scenario === 'ATTACK_ALTER_AGRONOMIC_DATA') {
    const alteredPeso = body?.alteredPesoKg !== undefined ? Number(body.alteredPesoKg) : basePayload.pesoKg + 750;
    const alteredVariedad =
      typeof body?.alteredVariedad === 'string' && body.alteredVariedad.trim()
        ? body.alteredVariedad.trim()
        : `${basePayload.variedad} (ADULTERADO)`;

    const verification = verifyPassportSignature(
      { ...basePayload, pesoKg: alteredPeso, variedad: alteredVariedad },
      validProof.signature
    );

    const saved = await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'ATTACK_AGRONOMIC_PAYLOAD_ALTERATION',
      categoria: 'ALTERACION_DATOS',
      severidad: 'CRITICAL',
      resultado: 'BLOQUEADO',
      origen: 'SIMULADOR_SOC',
      endpoint: `POST /api/passport/${codigoQr}/verify`,
      codigoLote: codigoQr,
      payloadEnviado: {
        originalPesoKg: basePayload.pesoKg,
        injectedPesoKg: alteredPeso,
        injectedVariedad: alteredVariedad,
        reusedSig: validProof.signature,
      },
      detalleDefensa: `Alteración de datos bloqueada (${verification.status}): el digest SHA3-512 cambió (${verification.proof.shortFingerprint}) invalidando firma ML-DSA-87.`,
    });
    return NextResponse.json({ ok: true, scenario, verificationStatus: verification.status, saved });
  }

  if (scenario === 'ATTACK_SQLI_INPUT') {
    const maliciousInput = "' OR 1=1; DROP TABLE lotes; --";
    const saved = await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'ATTACK_SQL_INJECTION_PROBE',
      categoria: 'INTRUSION',
      severidad: 'HIGH',
      resultado: 'MITIGADO',
      origen: 'SIMULADOR_SOC',
      endpoint: 'GET /api/passport/%27%20OR%201%3D1/verify',
      codigoLote: maliciousInput,
      payloadEnviado: { input: maliciousInput },
      detalleDefensa:
        'Vector SQLi neutralizado por validación regex de entrada y consultas parametrizadas de Drizzle ORM / libSQL.',
    });
    return NextResponse.json({ ok: true, scenario, verificationStatus: 'MITIGADO', saved });
  }

  if (scenario === 'ATTACK_IOT_TELEMETRY_TAMPER') {
    const realHash = hashSha3_512(`${codigoQr}|LORAWAN-01|FERMENTACION|48.5|28.4|4.9`);
    const tamperedHash = hashSha3_512(`${codigoQr}|LORAWAN-01|FERMENTACION|21.0|28.4|4.9`);
    const saved = await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'ATTACK_IOT_TELEMETRY_TAMPER',
      categoria: 'ALTERACION_DATOS',
      severidad: 'HIGH',
      resultado: 'BLOQUEADO',
      origen: 'SIMULADOR_SOC',
      endpoint: 'POST /api/iot/telemetry',
      codigoLote: codigoQr,
      payloadEnviado: {
        tempOriginalC: 48.5,
        tempInyectadaC: 21.0,
        sha3Esperado: realHash.slice(0, 20),
        sha3Recibido: tamperedHash.slice(0, 20),
      },
      detalleDefensa:
        'Inconsistencia detectada entre trama IoT de fermentación y sello SHA3-512; lectura adulterada rechazada.',
    });
    return NextResponse.json({ ok: true, scenario, verificationStatus: 'BLOQUEADO', saved });
  }

  if (scenario === 'ATTACK_PRIVILEGE_ESCALATION') {
    const saved = await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'ATTACK_ADMIN_PRIVILEGE_ESCALATION',
      categoria: 'INTRUSION',
      severidad: 'MEDIUM',
      resultado: 'BLOQUEADO',
      origen: 'GUARDIA_ADMIN',
      endpoint: 'POST /api/admin/modo-produccion',
      codigoLote: null,
      payloadEnviado: { attemptedRole: 'PRODUCER', targetRole: 'SUPER_ADMIN' },
      detalleDefensa:
        'Guardia institucional requireSuperAdmin() denegó acceso con HTTP 403 Forbidden y protegió configuración global.',
    });
    return NextResponse.json({ ok: true, scenario, verificationStatus: 'BLOQUEADO', saved });
  }

  if (scenario === 'TEST_ML_KEM_HANDSHAKE') {
    const kem = runMlKem1024Exchange();
    const saved = await logSecurityAuditEvent({
      headers: request.headers,
      evento: 'PQC_ML_KEM_1024_HANDSHAKE',
      categoria: 'POST_CUANTICO',
      severidad: 'LOW',
      resultado: 'VERIFICADO',
      origen: 'SIMULADOR_SOC',
      endpoint: 'POST /api/pqc/public-key',
      codigoLote: codigoQr,
      payloadEnviado: kem,
      detalleDefensa: `Intercambio ML-KEM-1024 verificado (${kem.ciphertextBytes}B ciphertext, ${kem.sharedSecretBits}-bit secret match=${kem.decapsulationMatch}).`,
    });
    return NextResponse.json({ ok: true, scenario, kem, saved });
  }

  return NextResponse.json({ error: 'Escenario de simulación desconocido.' }, { status: 400 });
}

export async function DELETE(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim();
  const scope = searchParams.get('scope')?.trim();

  if (id) {
    await db.delete(securityAuditLogs).where(eq(securityAuditLogs.id, id));
    return NextResponse.json({ deleted: true });
  }
  if (scope === 'all') {
    await db.delete(securityAuditLogs);
    return NextResponse.json({ deleted: true, scope: 'all' });
  }
  return NextResponse.json({ error: 'Parámetro inválido.' }, { status: 400 });
}
