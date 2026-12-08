import { db } from './index';
import {
  users,
  empresas,
  lotes,
  loteOrigenes,
  configuracionSistema,
  emisionesPasaporte,
  iotLecturas,
  bitacoraVisitas,
} from './schema';
import { eq, inArray, like, notLike, or, count } from 'drizzle-orm';
import { hashSha3_512 } from '@/lib/crypto-passport';
import { buildEudrPolygonFromPoint } from '@/lib/eudr';

const DEMO_USERS: Array<typeof users.$inferInsert> = [
  {
    id: 'demo-producer-1',
    name: 'Hacienda Cacao & Montaña',
    email: 'productor@cacaomontana.ve',
    role: 'PRODUCER',
    activo: true,
    emailContacto: 'exportaciones@cacaomontana.ve',
    telefono: '+58 412-5550192',
    sitioWeb: 'https://cacaomontana.ve',
    instagram: '@cacaomontana.ve',
    facebook: 'CacaoMontanaVE',
    xTwitter: '@cacaomontana',
  },
  {
    id: 'demo-producer-2',
    name: 'Consorcio Cacaotero Costa Central',
    email: 'chuao@cacaoreal.ve',
    role: 'PRODUCER',
    activo: true,
    emailContacto: 'ventas@cacaoreal.ve',
    telefono: '+58 414-3458821',
    sitioWeb: 'https://cacaoreal.ve',
    instagram: '@cacaorealchuao',
  },
  {
    id: 'demo-producer-3',
    name: 'Alianza Cafetalera & Paria Oriente',
    email: 'oriente@pariaandes.ve',
    role: 'PRODUCER',
    activo: true,
    emailContacto: 'comercio@pariaandes.ve',
    telefono: '+58 424-8891204',
    sitioWeb: 'https://pariaandes.ve',
    instagram: '@pariaandes',
  },
];

interface DemoEmpresaSpec {
  id: string;
  userId: string;
  nombreComercial: string;
  rif: string;
  nombreFinca: string;
  estado: string;
  municipio: string;
  altitudMsnm: number;
  lat: number;
  lng: number;
  areaHa: number;
  logoUrl: string;
  historiaFinca: string;
  emailContacto: string;
  telefono: string;
  sitioWeb: string;
  instagram: string;
}

const DEMO_EMPRESA_SPECS: DemoEmpresaSpec[] = [
  {
    id: 'demo-empresa-cacao',
    userId: 'demo-producer-1',
    nombreComercial: 'Cacao Ancestral Chuao-Patanemo',
    rif: 'J-40981234-5',
    nombreFinca: 'Hacienda Valle Verde',
    estado: 'Carabobo',
    municipio: 'Puerto Cabello (Patanemo)',
    altitudMsnm: 185,
    lat: 10.4432,
    lng: -67.9214,
    areaHa: 6.8,
    logoUrl: '/img/demos/hacienda-valle-verde.webp',
    historiaFinca:
      'Cuarta generación cultivando Cacao Criollo Porcelana y Trinitario fino de aroma bajo sombra de bucares a orillas del Mar Caribe en Patanemo, Puerto Cabello.',
    emailContacto: 'exportaciones@cacaopatanemo.ve',
    telefono: '+58 412-5550192',
    sitioWeb: 'https://cacaopatanemo.ve',
    instagram: '@cacaopatanemo',
  },
  {
    id: 'demo-empresa-cafe',
    userId: 'demo-producer-1',
    nombreComercial: 'Café de Altura Sierra Nevada',
    rif: 'J-41209876-1',
    nombreFinca: 'Finca Las Nubes',
    estado: 'Mérida',
    municipio: 'Santos Marquina (Tabay)',
    altitudMsnm: 1820,
    lat: 8.6341,
    lng: -71.0782,
    areaHa: 5.2,
    logoUrl: '/img/demos/finca-las-nubes.webp',
    historiaFinca:
      'Micro-lotes de café Caturra y Geisha cultivados en laderas andinas a más de 1.800 metros, irrigados con aguas puras de deshielo glaciar.',
    emailContacto: 'cafe@sierranevada.ve',
    telefono: '+58 414-7770123',
    sitioWeb: 'https://cafesierranevada.ve',
    instagram: '@cafesierranevada.ve',
  },
  {
    id: 'demo-empresa-chuao',
    userId: 'demo-producer-2',
    nombreComercial: 'Cacao Real de Chuao',
    rif: 'J-31204567-8',
    nombreFinca: 'Hacienda San José de Chuao',
    estado: 'Aragua',
    municipio: 'Santiago Mariño (Chuao)',
    altitudMsnm: 65,
    lat: 10.4918,
    lng: -67.5269,
    areaHa: 8.4,
    logoUrl: '/img/demos/hacienda-chuao.webp',
    historiaFinca:
      'Valle cacaotero histórico rodeado por el Parque Nacional Henri Pittier, con beneficio artesanal en patios coloniales y fermentación tradicional en madera de samán.',
    emailContacto: 'chuao@cacaoreal.ve',
    telefono: '+58 414-3458821',
    sitioWeb: 'https://cacaorealchuao.ve',
    instagram: '@cacaorealchuao',
  },
  {
    id: 'demo-empresa-bocono',
    userId: 'demo-producer-3',
    nombreComercial: 'Agropecuaria Cumbre de Boconó',
    rif: 'J-40512988-3',
    nombreFinca: 'Finca Cumbre de Boconó',
    estado: 'Trujillo',
    municipio: 'Boconó (Niquitao)',
    altitudMsnm: 1680,
    lat: 9.2538,
    lng: -70.2486,
    areaHa: 6.1,
    logoUrl: '/img/demos/cumbre-bocono.webp',
    historiaFinca:
      'Caficultura regenerativa de alta montaña en el Jardín de Venezuela, especializada en procesos honey dorado y lavado prolongado bajo sombrío nativo.',
    emailContacto: 'lotes@cumbrebocono.ve',
    telefono: '+58 416-6724410',
    sitioWeb: 'https://cumbrebocono.ve',
    instagram: '@cumbrebocono',
  },
  {
    id: 'demo-empresa-riocaribe',
    userId: 'demo-producer-3',
    nombreComercial: 'Cacao Paria & Río Caribe',
    rif: 'J-41190233-4',
    nombreFinca: 'Finca Río Caribe Oro',
    estado: 'Sucre',
    municipio: 'Arismendi (Río Caribe)',
    altitudMsnm: 120,
    lat: 10.6975,
    lng: -63.1094,
    areaHa: 7.5,
    logoUrl: '/img/demos/rio-caribe-oro.webp',
    historiaFinca:
      'Selección genética de cacao Trinitario aromático en la Península de Paria, reconocida en Europa por su perfil afrutado a frutos rojos y especias.',
    emailContacto: 'paria@riocaribeoro.ve',
    telefono: '+58 424-8891204',
    sitioWeb: 'https://riocaribeoro.ve',
    instagram: '@riocaribeoro',
  },
  {
    id: 'demo-empresa-caripe',
    userId: 'demo-producer-3',
    nombreComercial: 'Café Guácharo Caripe',
    rif: 'J-40877120-9',
    nombreFinca: 'Finca El Paraíso de Caripe',
    estado: 'Monagas',
    municipio: 'Caripe (El Guácharo)',
    altitudMsnm: 1240,
    lat: 10.1722,
    lng: -63.5041,
    areaHa: 5.6,
    logoUrl: '/img/demos/paraiso-caripe.webp',
    historiaFinca:
      'Cultivo bajo microclima de bosque nublado en el Macizo del Turimiquire, con recolección selectiva manual grano a grano en su punto óptimo de maduración.',
    emailContacto: 'hola@paraisocaripe.ve',
    telefono: '+58 412-9034411',
    sitioWeb: 'https://paraisocaripe.ve',
    instagram: '@paraisocaripe',
  },
];

const DEMO_LOTES: Array<typeof lotes.$inferInsert> = [
  {
    id: 'demo-lote-cacao-001',
    codigoQr: 'VE-CACAO-2026-001',
    empresaId: 'demo-empresa-cacao',
    rubro: 'CACAO',
    variedad: 'Criollo Porcelana / Patanemo',
    fechaCosecha: '2026-10-15',
    pesoKg: 450,
    metodoFermentacion: 'Cajones escalonados de madera de cedro durante 6 días con volteos cada 24h',
    metodoSecado: 'Patios de secado solar natural con remoción gradual durante 7 días',
    humedadFinal: 6.8,
    puntajeCata: 91.5,
    notasCata: 'Aromas intensos a panela, ciruela pasa, jazmín silvestre y final prolongado a nuez tostada.',
    notasMaestroTostador: 'Tueste medio-bajo recomendado a 118°C por 18 min para preservar notas florales.',
    estadoEmision: 'CERTIFICADO',
    certificadoNorven: true,
    createdAt: new Date(Date.UTC(2026, 11, 8, 12, 0, 0)),
  },
  {
    id: 'demo-lote-cafe-001',
    codigoQr: 'VE-CAFE-2026-001',
    empresaId: 'demo-empresa-cafe',
    rubro: 'CAFE',
    variedad: 'Geisha & Caturra Rojo Lavado',
    fechaCosecha: '2026-11-02',
    pesoKg: 280,
    metodoFermentacion: 'Fermentación anaeróbica controlada en tanque durante 36 horas a 18°C',
    metodoSecado: 'Camas africanas elevadas bajo malla sombra durante 14 días',
    humedadFinal: 10.6,
    puntajeCata: 89.2,
    notasCata: 'Acidez brillante cítrica de mandarina, cuerpo sedoso de miel de azahar y retrogusto a durazno.',
    notasMaestroTostador: 'Perfil de tueste claro-medio (Agtron 62) ideal para métodos de filtrado V60 y Chemex.',
    estadoEmision: 'CERTIFICADO',
    certificadoNorven: true,
    createdAt: new Date(Date.UTC(2026, 11, 8, 11, 30, 0)),
  },
  {
    id: 'demo-lote-chuao-001',
    codigoQr: 'VE-CACAO-2026-002',
    empresaId: 'demo-empresa-chuao',
    rubro: 'CACAO',
    variedad: 'Criollo Ancestral de Chuao Selección Real',
    fechaCosecha: '2026-11-10',
    pesoKg: 620,
    metodoFermentacion: 'Cajones tradicionales de samán cubiertos con hojas de plátano durante 6 días',
    metodoSecado: 'Patio empedrado frente a la iglesia colonial con rastrillado solar por 6 días',
    humedadFinal: 6.6,
    puntajeCata: 93.1,
    notasCata: 'Explosión de mora silvestre, cacao puro, miel de caña, flor de naranjo y acidez vínica equilibrada.',
    notasMaestroTostador: 'Curva suave a 115°C por 16 min y conchado de 48h para tabletas Bean-to-Bar 75%.',
    estadoEmision: 'CERTIFICADO',
    certificadoNorven: true,
    createdAt: new Date(Date.UTC(2026, 11, 8, 11, 0, 0)),
  },
  {
    id: 'demo-lote-bocono-001',
    codigoQr: 'VE-CAFE-2026-002',
    empresaId: 'demo-empresa-bocono',
    rubro: 'CAFE',
    variedad: 'Bourbon Rosado Honey Dorado',
    fechaCosecha: '2026-11-14',
    pesoKg: 310,
    metodoFermentacion: 'Reposado en cereza 14h y despulpado con mucílago completo en micro-lote',
    metodoSecado: 'Secado lento en camas elevadas ventiladas durante 18 días a sombra parcial',
    humedadFinal: 10.8,
    puntajeCata: 90.8,
    notasCata: 'Dulzor intenso a caramelo de caña, mango maduro, té negro bergamota y crema de cacao.',
    notasMaestroTostador: 'Desarrollo moderado (14% DTR) ideal para espresso de especialidad y AeroPress.',
    estadoEmision: 'CERTIFICADO',
    certificadoNorven: true,
    createdAt: new Date(Date.UTC(2026, 11, 8, 10, 30, 0)),
  },
  {
    id: 'demo-lote-paria-001',
    codigoQr: 'VE-CACAO-2026-003',
    empresaId: 'demo-empresa-riocaribe',
    rubro: 'CACAO',
    variedad: 'Trinitario Río Caribe Selección Paria',
    fechaCosecha: '2026-11-16',
    pesoKg: 520,
    metodoFermentacion: 'Cajas dobles de laurel marino durante 5 días con aireación programada cada 24h',
    metodoSecado: 'Túnel solar ventilado con mesas de madera durante 8 días',
    humedadFinal: 6.9,
    puntajeCata: 90.4,
    notasCata: 'Frambuesa madura, madera especiada, vainilla natural, almendra tostada y cacao persistente.',
    notasMaestroTostador: 'Tueste medio a 122°C por 20 min para potenciar notas frutales y especiadas de Paria.',
    estadoEmision: 'CERTIFICADO',
    certificadoNorven: true,
    createdAt: new Date(Date.UTC(2026, 11, 8, 10, 0, 0)),
  },
  {
    id: 'demo-lote-caripe-001',
    codigoQr: 'VE-CAFE-2026-003',
    empresaId: 'demo-empresa-caripe',
    rubro: 'CAFE',
    variedad: 'Catuaí Amarillo & Typica Natural',
    fechaCosecha: '2026-11-20',
    pesoKg: 240,
    metodoFermentacion: 'Fermentación natural en cereza entera con monitoreo térmico por 48 horas',
    metodoSecado: 'Secadero parabólico de montaña durante 21 días con volteo manual cada 4 horas',
    humedadFinal: 11.0,
    puntajeCata: 88.9,
    notasCata: 'Notas a piña caramelizada, chocolate con leche, avellana dulce y cuerpo jugoso redondo.',
    notasMaestroTostador: 'Tueste medio (Agtron 58) recomendado para prensa francesa, moka y filtrado Kalita.',
    estadoEmision: 'ACTIVO',
    certificadoNorven: false,
    createdAt: new Date(Date.UTC(2026, 11, 8, 9, 30, 0)),
  },
  {
    id: 'demo-lote-blend-001',
    codigoQr: 'VE-BLEND-2026-001',
    empresaId: 'demo-empresa-cacao',
    rubro: 'CACAO',
    variedad: 'Blend Bicentenario Costa & Andes (60/40)',
    fechaCosecha: '2026-11-18',
    pesoKg: 350,
    metodoFermentacion:
      'Fermentación separada por origen (6 días en cedro para Patanemo + 4 días controlados para altura) y post-fermentación conjunta',
    metodoSecado: 'Secado solar en patio y camas elevadas hasta equilibrar humedad al 6.9%',
    humedadFinal: 6.9,
    puntajeCata: 92.4,
    notasCata:
      'Equilibrio magistral entre notas cítricas/florales de costa caribeña y cuerpo profundo achocolatado con caramelo de altura.',
    notasMaestroTostador:
      'Tueste en perfil dual (116°C costa / 121°C altura) antes del conchado conjunto de 36 horas.',
    notasIntegracionBlend:
      'Se integró 60% cacao Criollo de Patanemo (base aromática cítrica-floral) con 40% grano seleccionado de altura andina para aportar estructura, cuerpo sedoso y persistencia en boca.',
    estadoEmision: 'CERTIFICADO',
    certificadoNorven: true,
    createdAt: new Date(Date.UTC(2026, 11, 8, 9, 0, 0)),
  },
];

function buildDemoIotRowsForLot(
  loteId: string,
  deviceId: string,
  protocolo: string,
  baseTs: number,
  curve: Array<{ idSuffix: string; h: number; etapa: 'FERMENTACION' | 'SECADO'; temp: number; hr: number; hg: number; ph: number; bat: number }>
): Array<typeof iotLecturas.$inferInsert> {
  return curve.map((p) => {
    const ts = new Date(baseTs + p.h * 3600 * 1000);
    return {
      id: `iot-demo-${loteId}-${p.idSuffix}`,
      loteId,
      deviceId,
      protocolo,
      etapa: p.etapa,
      temperaturaC: p.temp,
      humedadRelativaPct: p.hr,
      humedadGranoPct: p.hg,
      ph: p.ph,
      bateriaPct: p.bat,
      sha3Hash: hashSha3_512(
        `${loteId}|${deviceId}|${p.etapa}|${p.temp}|${p.hg}|${p.ph}|${ts.toISOString()}`
      ),
      recordedAt: ts,
    };
  });
}

export async function seedDemoDataset(options: { upgradeExistingLogos?: boolean } = {}) {
  for (const u of DEMO_USERS) {
    const exists = await db.query.users.findFirst({ where: eq(users.id, u.id) });
    if (!exists) {
      await db.insert(users).values(u);
    }
  }

  for (const spec of DEMO_EMPRESA_SPECS) {
    const poly = buildEudrPolygonFromPoint(spec.lat, spec.lng, spec.areaHa, spec.nombreFinca);
    const exists = await db.query.empresas.findFirst({ where: eq(empresas.id, spec.id) });
    if (!exists) {
      await db.insert(empresas).values({
        id: spec.id,
        userId: spec.userId,
        nombreComercial: spec.nombreComercial,
        rif: spec.rif,
        nombreFinca: spec.nombreFinca,
        estado: spec.estado,
        municipio: spec.municipio,
        altitudMsnm: spec.altitudMsnm,
        coordenadasGps: `${spec.lat.toFixed(5)}, ${spec.lng.toFixed(5)}`,
        logoUrl: spec.logoUrl,
        historiaFinca: spec.historiaFinca,
        emailContacto: spec.emailContacto,
        telefono: spec.telefono,
        sitioWeb: spec.sitioWeb,
        instagram: spec.instagram,
        verificadaPorAdmin: true,
        selloNorven: true,
        areaHectareas: poly.properties.areaHectares,
        eudrGeoJson: JSON.stringify(poly),
        eudrEstado: 'VERIFICADO_DEFORESTACION_CERO',
        eudrFechaCorte: '2020-12-31',
      });
    } else if (
      options.upgradeExistingLogos &&
      (!exists.logoUrl || exists.logoUrl === '/img/logo.png' || !exists.eudrGeoJson)
    ) {
      await db
        .update(empresas)
        .set({
          logoUrl:
            !exists.logoUrl || exists.logoUrl === '/img/logo.png' ? spec.logoUrl : exists.logoUrl,
          areaHectareas: exists.eudrGeoJson ? exists.areaHectareas : poly.properties.areaHectares,
          eudrGeoJson: exists.eudrGeoJson || JSON.stringify(poly),
          eudrEstado: exists.eudrEstado || 'VERIFICADO_DEFORESTACION_CERO',
          eudrFechaCorte: exists.eudrFechaCorte || '2020-12-31',
        })
        .where(eq(empresas.id, spec.id));
    }
  }

  for (const lote of DEMO_LOTES) {
    const exists = await db.query.lotes.findFirst({ where: eq(lotes.id, lote.id) });
    if (!exists) {
      await db.insert(lotes).values(lote);
    }
  }

  const blendOrigens = [
    {
      id: 'origen-blend-1',
      loteId: 'demo-lote-blend-001',
      empresaId: 'demo-empresa-cacao',
      porcentaje: 60,
      aporteSensorial: 'Aromas florales de jazmín, panela y acidez cítrica brillante de costa.',
      orden: 1,
    },
    {
      id: 'origen-blend-2',
      loteId: 'demo-lote-blend-001',
      empresaId: 'demo-empresa-cafe',
      porcentaje: 40,
      aporteSensorial: 'Cuerpo aterciopelado, notas profundas achocolatadas y final prolongado.',
      orden: 2,
    },
  ];
  for (const o of blendOrigens) {
    const exists = await db.query.loteOrigenes.findFirst({ where: eq(loteOrigenes.id, o.id) });
    if (!exists) {
      await db.insert(loteOrigenes).values(o);
    }
  }

  const demoEmisiones: Array<typeof emisionesPasaporte.$inferInsert> = [
    {
      id: 'emision-demo-1',
      loteId: 'demo-lote-cacao-001',
      empresaId: 'demo-empresa-cacao',
      planId: 'plan-sello-norven',
      montoUsd: 0,
      estadoPago: 'EXONERADO',
      metodoPago: 'EXONERACION_INNOVA_2026',
      referenciaPago: 'INNOVA-2026-CACAO-01',
      certificadoInternacional: true,
      observaciones: 'Lote insignia Patanemo — Innova Venezuela 2026',
    },
    {
      id: 'emision-demo-2',
      loteId: 'demo-lote-cafe-001',
      empresaId: 'demo-empresa-cafe',
      planId: 'plan-sello-norven',
      montoUsd: 0,
      estadoPago: 'EXONERADO',
      metodoPago: 'EXONERACION_INNOVA_2026',
      referenciaPago: 'INNOVA-2026-CAFE-01',
      certificadoInternacional: true,
      observaciones: 'Lote insignia Sierra Nevada Mérida',
    },
    {
      id: 'emision-demo-3',
      loteId: 'demo-lote-chuao-001',
      empresaId: 'demo-empresa-chuao',
      planId: 'plan-sello-norven',
      montoUsd: 0,
      estadoPago: 'EXONERADO',
      metodoPago: 'EXONERACION_INNOVA_2026',
      referenciaPago: 'INNOVA-2026-CHUAO-02',
      certificadoInternacional: true,
      observaciones: 'Cacao Real de Chuao Certificado',
    },
    {
      id: 'emision-demo-4',
      loteId: 'demo-lote-bocono-001',
      empresaId: 'demo-empresa-bocono',
      planId: 'plan-sello-norven',
      montoUsd: 0,
      estadoPago: 'EXONERADO',
      metodoPago: 'EXONERACION_INNOVA_2026',
      referenciaPago: 'INNOVA-2026-BOCONO-02',
      certificadoInternacional: true,
      observaciones: 'Bourbon Rosado Honey Dorado Trujillo',
    },
    {
      id: 'emision-demo-5',
      loteId: 'demo-lote-paria-001',
      empresaId: 'demo-empresa-riocaribe',
      planId: 'plan-sello-norven',
      montoUsd: 0,
      estadoPago: 'EXONERADO',
      metodoPago: 'EXONERACION_INNOVA_2026',
      referenciaPago: 'INNOVA-2026-PARIA-03',
      certificadoInternacional: true,
      observaciones: 'Trinitario Río Caribe Península de Paria',
    },
    {
      id: 'emision-demo-6',
      loteId: 'demo-lote-caripe-001',
      empresaId: 'demo-empresa-caripe',
      planId: 'plan-semilla-2026',
      montoUsd: 0,
      estadoPago: 'EXONERADO',
      metodoPago: 'EXONERACION_INNOVA_2026',
      referenciaPago: 'INNOVA-2026-CARIPE-03',
      certificadoInternacional: false,
      observaciones: 'Café de Altura Caripe Monagas',
    },
  ];
  for (const em of demoEmisiones) {
    const exists = await db.query.emisionesPasaporte.findFirst({ where: eq(emisionesPasaporte.id, em.id) });
    if (!exists) {
      await db.insert(emisionesPasaporte).values(em);
    }
  }

  // Sembrar curvas IoT para cada lote demo si no tiene lecturas aún
  const iotSpecs: Array<{
    loteId: string;
    deviceId: string;
    protocolo: string;
    baseTs: number;
    curve: Array<{ idSuffix: string; h: number; etapa: 'FERMENTACION' | 'SECADO'; temp: number; hr: number; hg: number; ph: number; bat: number }>;
  }> = [
    {
      loteId: 'demo-lote-cacao-001',
      deviceId: 'LORAWAN-PATANEMO-CAJON-01',
      protocolo: 'LORAWAN',
      baseTs: Date.UTC(2026, 9, 16, 12, 0, 0),
      curve: [
        { idSuffix: '1', h: 0, etapa: 'FERMENTACION', temp: 27.4, hr: 84, hg: 38.0, ph: 6.3, bat: 98 },
        { idSuffix: '2', h: 24, etapa: 'FERMENTACION', temp: 35.8, hr: 88, hg: 35.5, ph: 5.7, bat: 97 },
        { idSuffix: '3', h: 48, etapa: 'FERMENTACION', temp: 44.2, hr: 91, hg: 32.0, ph: 5.2, bat: 95 },
        { idSuffix: '4', h: 72, etapa: 'FERMENTACION', temp: 48.5, hr: 89, hg: 28.4, ph: 4.9, bat: 94 },
        { idSuffix: '5', h: 120, etapa: 'FERMENTACION', temp: 45.1, hr: 82, hg: 24.0, ph: 4.8, bat: 92 },
        { idSuffix: '6', h: 168, etapa: 'SECADO', temp: 39.0, hr: 61, hg: 14.2, ph: 4.8, bat: 91 },
        { idSuffix: '7', h: 240, etapa: 'SECADO', temp: 34.5, hr: 54, hg: 6.8, ph: 4.8, bat: 90 },
      ],
    },
    {
      loteId: 'demo-lote-cafe-001',
      deviceId: 'ESP32-MERIDA-BIOREACTOR-02',
      protocolo: 'ESP32_MQTT',
      baseTs: Date.UTC(2026, 10, 2, 10, 0, 0),
      curve: [
        { idSuffix: '1', h: 0, etapa: 'FERMENTACION', temp: 17.8, hr: 82, hg: 52.0, ph: 5.6, bat: 99 },
        { idSuffix: '2', h: 18, etapa: 'FERMENTACION', temp: 18.4, hr: 85, hg: 49.0, ph: 4.5, bat: 98 },
        { idSuffix: '3', h: 36, etapa: 'FERMENTACION', temp: 18.9, hr: 86, hg: 46.5, ph: 4.0, bat: 97 },
        { idSuffix: '4', h: 120, etapa: 'SECADO', temp: 24.5, hr: 60, hg: 22.4, ph: 4.0, bat: 95 },
        { idSuffix: '5', h: 280, etapa: 'SECADO', temp: 23.2, hr: 52, hg: 10.6, ph: 4.0, bat: 93 },
      ],
    },
    {
      loteId: 'demo-lote-chuao-001',
      deviceId: 'LORAWAN-CHUAO-PATIO-01',
      protocolo: 'LORAWAN',
      baseTs: Date.UTC(2026, 10, 10, 9, 0, 0),
      curve: [
        { idSuffix: '1', h: 0, etapa: 'FERMENTACION', temp: 28.0, hr: 86, hg: 39.2, ph: 6.4, bat: 99 },
        { idSuffix: '2', h: 48, etapa: 'FERMENTACION', temp: 45.6, hr: 90, hg: 33.1, ph: 5.1, bat: 97 },
        { idSuffix: '3', h: 96, etapa: 'FERMENTACION', temp: 49.1, hr: 87, hg: 27.5, ph: 4.8, bat: 96 },
        { idSuffix: '4', h: 168, etapa: 'SECADO', temp: 40.4, hr: 59, hg: 12.1, ph: 4.7, bat: 95 },
        { idSuffix: '5', h: 240, etapa: 'SECADO', temp: 36.2, hr: 52, hg: 6.6, ph: 4.7, bat: 94 },
      ],
    },
    {
      loteId: 'demo-lote-bocono-001',
      deviceId: 'ESP32-BOCONO-CAMAS-01',
      protocolo: 'ESP32_MQTT',
      baseTs: Date.UTC(2026, 10, 14, 8, 0, 0),
      curve: [
        { idSuffix: '1', h: 0, etapa: 'FERMENTACION', temp: 16.5, hr: 80, hg: 50.0, ph: 5.5, bat: 98 },
        { idSuffix: '2', h: 14, etapa: 'FERMENTACION', temp: 19.2, hr: 83, hg: 47.0, ph: 4.6, bat: 97 },
        { idSuffix: '3', h: 144, etapa: 'SECADO', temp: 25.8, hr: 58, hg: 21.0, ph: 4.4, bat: 95 },
        { idSuffix: '4', h: 360, etapa: 'SECADO', temp: 23.9, hr: 50, hg: 10.8, ph: 4.4, bat: 93 },
      ],
    },
    {
      loteId: 'demo-lote-paria-001',
      deviceId: 'LORAWAN-PARIA-TUNEL-01',
      protocolo: 'LORAWAN',
      baseTs: Date.UTC(2026, 10, 16, 11, 0, 0),
      curve: [
        { idSuffix: '1', h: 0, etapa: 'FERMENTACION', temp: 28.6, hr: 85, hg: 37.8, ph: 6.2, bat: 99 },
        { idSuffix: '2', h: 48, etapa: 'FERMENTACION', temp: 46.0, hr: 89, hg: 30.2, ph: 5.0, bat: 96 },
        { idSuffix: '3', h: 120, etapa: 'SECADO', temp: 41.2, hr: 62, hg: 15.8, ph: 4.9, bat: 94 },
        { idSuffix: '4', h: 216, etapa: 'SECADO', temp: 35.1, hr: 55, hg: 6.9, ph: 4.9, bat: 92 },
      ],
    },
    {
      loteId: 'demo-lote-caripe-001',
      deviceId: 'WIFI-CARIPE-PARABOLICO-01',
      protocolo: 'WIFI_HTTP',
      baseTs: Date.UTC(2026, 10, 20, 7, 30, 0),
      curve: [
        { idSuffix: '1', h: 0, etapa: 'FERMENTACION', temp: 20.1, hr: 84, hg: 54.0, ph: 5.7, bat: 97 },
        { idSuffix: '2', h: 48, etapa: 'FERMENTACION', temp: 23.4, hr: 87, hg: 48.2, ph: 4.7, bat: 95 },
        { idSuffix: '3', h: 240, etapa: 'SECADO', temp: 27.6, hr: 61, hg: 24.5, ph: 4.6, bat: 92 },
        { idSuffix: '4', h: 480, etapa: 'SECADO', temp: 24.8, hr: 53, hg: 11.0, ph: 4.6, bat: 89 },
      ],
    },
  ];

  for (const spec of iotSpecs) {
    const existingLotReadings = await db
      .select({ value: count() })
      .from(iotLecturas)
      .where(eq(iotLecturas.loteId, spec.loteId));
    if ((existingLotReadings[0]?.value ?? 0) === 0) {
      const lotExists = await db.query.lotes.findFirst({ where: eq(lotes.id, spec.loteId) });
      if (lotExists) {
        const rows = buildDemoIotRowsForLot(
          spec.loteId,
          spec.deviceId,
          spec.protocolo,
          spec.baseTs,
          spec.curve
        );
        await db.insert(iotLecturas).values(rows);
      }
    }
  }
}

export async function getDemoDatasetSummary() {
  const [
    [demoUsers],
    [demoEmpresas],
    [demoLotes],
    [demoEmisiones],
    [realEmpresas],
    [realLotes],
  ] = await Promise.all([
    db.select({ value: count() }).from(users).where(like(users.id, 'demo-producer-%')),
    db.select({ value: count() }).from(empresas).where(like(empresas.id, 'demo-empresa-%')),
    db.select({ value: count() }).from(lotes).where(like(lotes.id, 'demo-lote-%')),
    db
      .select({ value: count() })
      .from(emisionesPasaporte)
      .where(like(emisionesPasaporte.id, 'emision-demo-%')),
    db.select({ value: count() }).from(empresas).where(notLike(empresas.id, 'demo-empresa-%')),
    db.select({ value: count() }).from(lotes).where(notLike(lotes.id, 'demo-lote-%')),
  ]);

  return {
    demoCounts: {
      users: demoUsers?.value ?? 0,
      empresas: demoEmpresas?.value ?? 0,
      lotes: demoLotes?.value ?? 0,
      emisiones: demoEmisiones?.value ?? 0,
    },
    realCounts: {
      empresas: realEmpresas?.value ?? 0,
      lotes: realLotes?.value ?? 0,
    },
  };
}

/**
 * Elimina de forma segura únicamente los datos de demostración y activa modoProduccion=true
 * para que ningún arranque futuro vuelva a sembrar ejemplos de prueba.
 */
export async function purgeDemoDataset(options: { clearBitacora?: boolean } = {}) {
  const before = await getDemoDatasetSummary();

  await db
    .update(configuracionSistema)
    .set({ modoProduccion: true, updatedAt: new Date() })
    .where(eq(configuracionSistema.id, 'global'));

  await db
    .delete(emisionesPasaporte)
    .where(
      or(
        like(emisionesPasaporte.id, 'emision-demo-%'),
        like(emisionesPasaporte.loteId, 'demo-lote-%'),
        like(emisionesPasaporte.empresaId, 'demo-empresa-%')
      )
    );

  await db
    .delete(iotLecturas)
    .where(
      or(
        like(iotLecturas.loteId, 'demo-lote-%'),
        like(iotLecturas.id, 'iot-cacao-%'),
        like(iotLecturas.id, 'iot-cafe-%'),
        like(iotLecturas.id, 'iot-demo-%')
      )
    );

  await db
    .delete(loteOrigenes)
    .where(
      or(
        like(loteOrigenes.loteId, 'demo-lote-%'),
        like(loteOrigenes.empresaId, 'demo-empresa-%'),
        inArray(loteOrigenes.id, ['origen-blend-1', 'origen-blend-2'])
      )
    );

  await db.delete(lotes).where(like(lotes.id, 'demo-lote-%'));
  await db.delete(empresas).where(like(empresas.id, 'demo-empresa-%'));
  await db.delete(users).where(like(users.id, 'demo-producer-%'));

  if (options.clearBitacora) {
    await db.delete(bitacoraVisitas);
  }

  return {
    purged: before.demoCounts,
    realPreserved: before.realCounts,
    clearedBitacora: Boolean(options.clearBitacora),
  };
}
