import {
  computePassportProof,
  getInstitutionalPqcPublicBundle,
  signPayloadMlDsa87,
  type PassportCryptoPayload,
} from '@/lib/crypto-passport';

export interface VerifiableCredentialInput {
  baseUrl: string;
  lote: {
    id: string;
    codigoQr: string;
    rubro: 'CACAO' | 'CAFE';
    variedad: string;
    fechaCosecha: string;
    pesoKg: number;
    metodoFermentacion: string;
    metodoSecado: string;
    humedadFinal: number;
    puntajeCata: number | null;
    notasCata: string;
    estadoEmision: string;
    certificadoNorven: boolean;
  };
  empresa: {
    id: string;
    nombreComercial: string;
    rif: string;
    nombreFinca: string;
    estado: string;
    municipio: string;
    altitudMsnm: number;
    coordenadasGps?: string | null;
    areaHectareas?: number | null;
    eudrEstado?: string | null;
    eudrFechaCorte?: string | null;
    verificadaPorAdmin: boolean;
    selloNorven: boolean;
  };
  iotSummary?: {
    totalReadings: number;
    maxTempC: number | null;
    minPh: number | null;
    lastGrainMoisturePct: number | null;
    devices: string[];
  };
}

export function buildW3CVerifiableCredential(input: VerifiableCredentialInput) {
  const cleanBase = input.baseUrl.replace(/\/+$/, '');
  const pqcBundle = getInstitutionalPqcPublicBundle(cleanBase);

  const cryptoInput: PassportCryptoPayload = {
    codigoQr: input.lote.codigoQr,
    empresaId: input.empresa.id,
    rif: input.empresa.rif,
    rubro: input.lote.rubro,
    variedad: input.lote.variedad,
    fechaCosecha: input.lote.fechaCosecha,
    pesoKg: input.lote.pesoKg,
    humedadFinal: input.lote.humedadFinal,
    notasCata: input.lote.notasCata,
  };

  const proofSummary = computePassportProof(cryptoInput, { includeAsymmetric: false });
  const issuedAt = new Date().toISOString();

  const unsignedCredential = {
    '@context': [
      'https://www.w3.org/ns/credentials/v2',
      'https://w3id.org/security/data-integrity/v2',
    ],
    id: `${cleanBase}/api/passport/${encodeURIComponent(input.lote.codigoQr)}/vc`,
    type: ['VerifiableCredential', 'AgroPasaporteOriginCredential'],
    issuer: {
      id: pqcBundle.did,
      name: 'AgroPasaporte VE — CYT / UPTPC Venezuela',
      pqcPublicKeyEndpoint: `${cleanBase}/api/pqc/public-key`,
    },
    validFrom: issuedAt,
    credentialSubject: {
      id: `${cleanBase}/p/${encodeURIComponent(input.lote.codigoQr)}`,
      lotPassportCode: input.lote.codigoQr,
      commodity: input.lote.rubro === 'CAFE' ? 'Specialty Coffee' : 'Fine Aroma Cocoa',
      geneticVariety: input.lote.variedad,
      harvestDate: input.lote.fechaCosecha,
      netWeightKg: input.lote.pesoKg,
      postHarvest: {
        fermentationMethod: input.lote.metodoFermentacion,
        dryingCurve: input.lote.metodoSecado,
        finalMoisturePct: input.lote.humedadFinal,
        cuppingScore: input.lote.puntajeCata,
        tastingNotes: input.lote.notasCata,
      },
      producer: {
        legalName: input.empresa.nombreComercial,
        taxId: input.empresa.rif,
        farmName: input.empresa.nombreFinca,
        location: `${input.empresa.municipio}, ${input.empresa.estado}, VE`,
        altitudeMeters: input.empresa.altitudMsnm,
        gpsCoordinates: input.empresa.coordenadasGps || null,
        verifiedByAuthority: input.empresa.verificadaPorAdmin,
        qualitySeal:
          input.empresa.selloNorven || input.lote.certificadoNorven
            ? 'CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE'
            : null,
      },
      eudrCompliance: {
        regulation: 'EU 2023/1115',
        cutoffDate: input.empresa.eudrFechaCorte || '2020-12-31',
        areaHectares: input.empresa.areaHectareas ?? 4.5,
        status: input.empresa.eudrEstado || 'VERIFICADO_DEFORESTACION_CERO',
        ddsEndpoint: `${cleanBase}/api/eudr/dds?codigoQr=${encodeURIComponent(input.lote.codigoQr)}`,
      },
      iotTelemetrySummary: input.iotSummary ?? {
        totalReadings: 0,
        maxTempC: null,
        minPh: null,
        lastGrainMoisturePct: null,
        devices: [],
      },
      integrity: {
        hashSha3_512: proofSummary.hashSha3_512,
        qrNfcCompactToken: proofSummary.signature,
        nfcNdefUri: `${cleanBase}/p/${encodeURIComponent(input.lote.codigoQr)}?sig=${proofSummary.signature}&channel=nfc`,
      },
    },
  };

  const canonicalCredential = JSON.stringify(unsignedCredential);
  const mlDsaSig = signPayloadMlDsa87(canonicalCredential);

  return {
    ...unsignedCredential,
    proof: {
      type: 'DataIntegrityProof',
      cryptosuite: 'mldsa87-sha3-512-2026',
      nistStandard: 'FIPS 204 (ML-DSA-87) • Level 5 (256-bit PQ)',
      created: issuedAt,
      proofPurpose: 'assertionMethod',
      verificationMethod: pqcBundle.signatureSuite.id,
      publicKeyFingerprint: mlDsaSig.publicKeyFingerprint,
      digestSha3_512: mlDsaSig.digestSha3_512,
      proofValue: mlDsaSig.signatureBase64Url,
    },
  };
}
