import { libsqlClient, db } from './index';
import {
  users,
  empresas,
  lotes,
  loteOrigenes,
  configuracionSistema,
  planesMonetizacion,
  emisionesPasaporte,
  iotLecturas,
} from './schema';
import { count, eq } from 'drizzle-orm';
import { hashSha3_512 } from '@/lib/crypto-passport';
import { buildEudrPolygonFromPoint } from '@/lib/eudr';

let initialized = false;
let initPromise: Promise<void> | null = null;

async function ensureEudrAndIotMigrations() {
  try {
    const info = await libsqlClient.execute(`PRAGMA table_info(empresas)`);
    const existingCols = new Set(
      info.rows.map((r) => String((r as unknown as { name?: string })?.name ?? r[1] ?? ''))
    );
    const statements: string[] = [];
    if (!existingCols.has('area_hectareas')) {
      statements.push(`ALTER TABLE empresas ADD COLUMN area_hectareas REAL NOT NULL DEFAULT 4.5`);
    }
    if (!existingCols.has('eudr_geojson')) {
      statements.push(`ALTER TABLE empresas ADD COLUMN eudr_geojson TEXT`);
    }
    if (!existingCols.has('eudr_estado')) {
      statements.push(
        `ALTER TABLE empresas ADD COLUMN eudr_estado TEXT NOT NULL DEFAULT 'VERIFICADO_DEFORESTACION_CERO'`
      );
    }
    if (!existingCols.has('eudr_fecha_corte')) {
      statements.push(`ALTER TABLE empresas ADD COLUMN eudr_fecha_corte TEXT NOT NULL DEFAULT '2020-12-31'`);
    }
    if (statements.length > 0) {
      await libsqlClient.batch(statements, 'write');
    }
  } catch {
    // Columnas ya presentes o tabla recién creada
  }
}

async function seedDemoIotAndEudrIfEmpty() {
  // Asegurar polígonos GeoJSON EUDR en las fincas demo si aún no lo tienen
  const cacaoEmpresa = await db.query.empresas.findFirst({
    where: eq(empresas.id, 'demo-empresa-cacao'),
  });
  if (cacaoEmpresa && !cacaoEmpresa.eudrGeoJson) {
    const poly = buildEudrPolygonFromPoint(10.4432, -67.9214, 6.8, cacaoEmpresa.nombreFinca);
    await db
      .update(empresas)
      .set({
        areaHectareas: poly.properties.areaHectares,
        eudrGeoJson: JSON.stringify(poly),
        eudrEstado: 'VERIFICADO_DEFORESTACION_CERO',
        eudrFechaCorte: '2020-12-31',
      })
      .where(eq(empresas.id, 'demo-empresa-cacao'));
  }

  const cafeEmpresa = await db.query.empresas.findFirst({
    where: eq(empresas.id, 'demo-empresa-cafe'),
  });
  if (cafeEmpresa && !cafeEmpresa.eudrGeoJson) {
    const poly = buildEudrPolygonFromPoint(8.6341, -71.0782, 5.2, cafeEmpresa.nombreFinca);
    await db
      .update(empresas)
      .set({
        areaHectareas: poly.properties.areaHectares,
        eudrGeoJson: JSON.stringify(poly),
        eudrEstado: 'VERIFICADO_DEFORESTACION_CERO',
        eudrFechaCorte: '2020-12-31',
      })
      .where(eq(empresas.id, 'demo-empresa-cafe'));
  }

  const [{ value: iotCount }] = await db.select({ value: count() }).from(iotLecturas);
  if (iotCount > 0) return;

  const demoCacao = await db.query.lotes.findFirst({ where: eq(lotes.id, 'demo-lote-cacao-001') });
  const demoCafe = await db.query.lotes.findFirst({ where: eq(lotes.id, 'demo-lote-cafe-001') });

  const baseTs = Date.UTC(2026, 9, 16, 12, 0, 0);
  const rows: Array<typeof iotLecturas.$inferInsert> = [];

  if (demoCacao) {
    const cacaoCurve = [
      { id: 'iot-cacao-1', h: 0, etapa: 'FERMENTACION' as const, temp: 27.4, hr: 84, hg: 38.0, ph: 6.3, bat: 98 },
      { id: 'iot-cacao-2', h: 24, etapa: 'FERMENTACION' as const, temp: 35.8, hr: 88, hg: 35.5, ph: 5.7, bat: 97 },
      { id: 'iot-cacao-3', h: 48, etapa: 'FERMENTACION' as const, temp: 44.2, hr: 91, hg: 32.0, ph: 5.2, bat: 95 },
      { id: 'iot-cacao-4', h: 72, etapa: 'FERMENTACION' as const, temp: 48.5, hr: 89, hg: 28.4, ph: 4.9, bat: 94 },
      { id: 'iot-cacao-5', h: 120, etapa: 'FERMENTACION' as const, temp: 45.1, hr: 82, hg: 24.0, ph: 4.8, bat: 92 },
      { id: 'iot-cacao-6', h: 168, etapa: 'SECADO' as const, temp: 39.0, hr: 61, hg: 14.2, ph: 4.8, bat: 91 },
      { id: 'iot-cacao-7', h: 240, etapa: 'SECADO' as const, temp: 34.5, hr: 54, hg: 6.8, ph: 4.8, bat: 90 },
    ];
    for (const p of cacaoCurve) {
      const ts = new Date(baseTs + p.h * 3600 * 1000);
      rows.push({
        id: p.id,
        loteId: demoCacao.id,
        deviceId: 'LORAWAN-PATANEMO-CAJON-01',
        protocolo: 'LORAWAN',
        etapa: p.etapa,
        temperaturaC: p.temp,
        humedadRelativaPct: p.hr,
        humedadGranoPct: p.hg,
        ph: p.ph,
        bateriaPct: p.bat,
        sha3Hash: hashSha3_512(
          `${demoCacao.id}|LORAWAN-PATANEMO-CAJON-01|${p.etapa}|${p.temp}|${p.hg}|${p.ph}|${ts.toISOString()}`
        ),
        recordedAt: ts,
      });
    }
  }

  if (demoCafe) {
    const cafeBase = Date.UTC(2026, 10, 2, 10, 0, 0);
    const cafeCurve = [
      { id: 'iot-cafe-1', h: 0, etapa: 'FERMENTACION' as const, temp: 17.8, hr: 82, hg: 52.0, ph: 5.6, bat: 99 },
      { id: 'iot-cafe-2', h: 18, etapa: 'FERMENTACION' as const, temp: 18.4, hr: 85, hg: 49.0, ph: 4.5, bat: 98 },
      { id: 'iot-cafe-3', h: 36, etapa: 'FERMENTACION' as const, temp: 18.9, hr: 86, hg: 46.5, ph: 4.0, bat: 97 },
      { id: 'iot-cafe-4', h: 120, etapa: 'SECADO' as const, temp: 24.5, hr: 60, hg: 22.4, ph: 4.0, bat: 95 },
      { id: 'iot-cafe-5', h: 280, etapa: 'SECADO' as const, temp: 23.2, hr: 52, hg: 10.6, ph: 4.0, bat: 93 },
    ];
    for (const p of cafeCurve) {
      const ts = new Date(cafeBase + p.h * 3600 * 1000);
      rows.push({
        id: p.id,
        loteId: demoCafe.id,
        deviceId: 'ESP32-MERIDA-BIOREACTOR-02',
        protocolo: 'ESP32_MQTT',
        etapa: p.etapa,
        temperaturaC: p.temp,
        humedadRelativaPct: p.hr,
        humedadGranoPct: p.hg,
        ph: p.ph,
        bateriaPct: p.bat,
        sha3Hash: hashSha3_512(
          `${demoCafe.id}|ESP32-MERIDA-BIOREACTOR-02|${p.etapa}|${p.temp}|${p.hg}|${p.ph}|${ts.toISOString()}`
        ),
        recordedAt: ts,
      });
    }
  }

  if (rows.length > 0) {
    await db.insert(iotLecturas).values(rows);
  }
}

async function runDDLAndSeed() {
  // Batch único: reduce de 7 round-trips secuenciales a 1 sola llamada HTTP a Turso
  await libsqlClient.batch(
    [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT NOT NULL UNIQUE,
        image TEXT,
        role TEXT NOT NULL DEFAULT 'PRODUCER',
        activo INTEGER NOT NULL DEFAULT 1,
        email_contacto TEXT,
        telefono TEXT,
        sitio_web TEXT,
        instagram TEXT,
        facebook TEXT,
        x_twitter TEXT,
        tiktok TEXT,
        linkedin TEXT,
        youtube TEXT,
        created_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS empresas (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        nombre_comercial TEXT NOT NULL,
        rif TEXT NOT NULL,
        nombre_finca TEXT NOT NULL,
        estado TEXT NOT NULL,
        municipio TEXT NOT NULL,
        altitud_msnm INTEGER NOT NULL,
        coordenadas_gps TEXT,
        logo_url TEXT,
        historia_finca TEXT,
        email_contacto TEXT,
        telefono TEXT,
        sitio_web TEXT,
        instagram TEXT,
        facebook TEXT,
        x_twitter TEXT,
        tiktok TEXT,
        linkedin TEXT,
        youtube TEXT,
        verificada_por_admin INTEGER NOT NULL DEFAULT 0,
        sello_norven INTEGER NOT NULL DEFAULT 0,
        area_hectareas REAL NOT NULL DEFAULT 4.5,
        eudr_geojson TEXT,
        eudr_estado TEXT NOT NULL DEFAULT 'VERIFICADO_DEFORESTACION_CERO',
        eudr_fecha_corte TEXT NOT NULL DEFAULT '2020-12-31',
        created_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS lotes (
        id TEXT PRIMARY KEY,
        codigo_qr TEXT NOT NULL UNIQUE,
        empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
        rubro TEXT NOT NULL,
        variedad TEXT NOT NULL,
        fecha_cosecha TEXT NOT NULL,
        peso_kg REAL NOT NULL,
        metodo_fermentacion TEXT NOT NULL,
        metodo_secado TEXT NOT NULL,
        humedad_final REAL NOT NULL,
        puntaje_cata REAL,
        notas_cata TEXT NOT NULL,
        notas_maestro_tostador TEXT,
        notas_integracion_blend TEXT,
        estado_emision TEXT NOT NULL DEFAULT 'ACTIVO',
        certificado_norven INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS lote_origenes (
        id TEXT PRIMARY KEY,
        lote_id TEXT NOT NULL REFERENCES lotes(id) ON DELETE CASCADE,
        empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
        porcentaje REAL NOT NULL,
        aporte_sensorial TEXT,
        orden INTEGER NOT NULL DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS configuracion_sistema (
        id TEXT PRIMARY KEY,
        monetizacion_activa INTEGER NOT NULL DEFAULT 0,
        modo_cobro TEXT NOT NULL DEFAULT 'POR_LOTE',
        precio_base_pasaporte_usd REAL NOT NULL DEFAULT 5.0,
        precio_sello_norven_usd REAL NOT NULL DEFAULT 25.0,
        nombre_sello TEXT NOT NULL DEFAULT 'CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE',
        mensaje_pasarela TEXT NOT NULL DEFAULT 'Fase de Lanzamiento Innova Venezuela 2026 — Emisión Gratuita Habilitada',
        updated_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS planes_monetizacion (
        id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        codigo TEXT NOT NULL UNIQUE,
        descripcion TEXT NOT NULL,
        precio_usd REAL NOT NULL,
        tipo TEXT NOT NULL DEFAULT 'POR_LOTE',
        incluye_sello_norven INTEGER NOT NULL DEFAULT 0,
        activo INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS emisiones_pasaporte (
        id TEXT PRIMARY KEY,
        lote_id TEXT NOT NULL REFERENCES lotes(id) ON DELETE CASCADE,
        empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
        plan_id TEXT REFERENCES planes_monetizacion(id) ON DELETE SET NULL,
        monto_usd REAL NOT NULL DEFAULT 0,
        estado_pago TEXT NOT NULL DEFAULT 'EXONERADO',
        metodo_pago TEXT NOT NULL DEFAULT 'EXONERACION_INNOVA_2026',
        referencia_pago TEXT,
        certificado_internacional INTEGER NOT NULL DEFAULT 0,
        observaciones TEXT,
        created_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS iot_lecturas (
        id TEXT PRIMARY KEY,
        lote_id TEXT NOT NULL REFERENCES lotes(id) ON DELETE CASCADE,
        device_id TEXT NOT NULL,
        protocolo TEXT NOT NULL DEFAULT 'LORAWAN',
        etapa TEXT NOT NULL DEFAULT 'FERMENTACION',
        temperatura_c REAL NOT NULL,
        humedad_relativa_pct REAL,
        humedad_grano_pct REAL,
        ph REAL,
        bateria_pct REAL,
        sha3_hash TEXT NOT NULL,
        recorded_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS bitacora_visitas (
        id TEXT PRIMARY KEY,
        ip_address TEXT NOT NULL,
        ip_source TEXT NOT NULL,
        ruta TEXT NOT NULL,
        metodo TEXT NOT NULL DEFAULT 'GET',
        canal TEXT NOT NULL DEFAULT 'WEB',
        codigo_lote TEXT,
        pais TEXT,
        region TEXT,
        ciudad TEXT,
        referer TEXT,
        user_agent TEXT,
        dispositivo TEXT,
        navegador TEXT,
        sistema_operativo TEXT,
        usuario_id TEXT,
        usuario_email TEXT,
        usuario_rol TEXT,
        sha3_hash TEXT NOT NULL,
        created_at INTEGER
      )`,
      `CREATE INDEX IF NOT EXISTS idx_bitacora_created_at ON bitacora_visitas (created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_bitacora_ip ON bitacora_visitas (ip_address)`,
    ],
    'write'
  );

  await ensureEudrAndIotMigrations();

  // Fast-path: verificar si la BD ya fue sembrada previamente
  const existingConfig = await db.query.configuracionSistema.findFirst({
    where: eq(configuracionSistema.id, 'global'),
  });

  if (existingConfig) {
    // Migrar nombre de sello anterior si contenía texto de ejemplo
    if (/norven/i.test(existingConfig.nombreSello)) {
      await db
        .update(configuracionSistema)
        .set({ nombreSello: 'CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE' })
        .where(eq(configuracionSistema.id, 'global'));
    }

    // Migrar plan de certificación si una BD previa aún conserva textos de NORVEN
    const existingPlans = await db.select().from(planesMonetizacion);
    for (const plan of existingPlans) {
      if (/norven/i.test(`${plan.nombre} ${plan.codigo} ${plan.descripcion}`)) {
        await db
          .update(planesMonetizacion)
          .set({
            nombre: 'Certificación Calidad Internacional AGROPASAPORTE-VE',
            codigo: /norven/i.test(plan.codigo) ? 'CALIDAD-AGROVE' : plan.codigo,
            descripcion:
              'Auditoría institucional CYT/UPTPC y emisión del Sello de Calidad Internacional AGROPASAPORTE-VE para exportación.',
          })
          .where(eq(planesMonetizacion.id, plan.id));
      }
    }
    await seedDemoIotAndEudrIfEmpty();
    return;
  }

  // Migración segura para columna blend si la tabla venía de una versión previa
  try {
    await libsqlClient.execute(`ALTER TABLE lotes ADD COLUMN notas_integracion_blend TEXT`);
  } catch {
    // La columna ya existe
  }

  await db.insert(configuracionSistema).values({
    id: 'global',
    monetizacionActiva: false,
    modoCobro: 'POR_LOTE',
    precioBasePasaporteUsd: 5.0,
    precioSelloNorvenUsd: 25.0,
    nombreSello: 'CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE',
    mensajePasarela: 'Fase de Lanzamiento Innova Venezuela 2026 — Emisión Gratuita Habilitada',
  });

  const [{ value: planCount }] = await db.select({ value: count() }).from(planesMonetizacion);
  if (planCount === 0) {
    await db.insert(planesMonetizacion).values([
      {
        id: 'plan-semilla-2026',
        nombre: 'Plan Semilla (Innova 2026)',
        codigo: 'SEMILLA-FREE',
        descripcion: 'Emisión gratuita de pasaporte digital QR para productores venezolanos en fase de lanzamiento.',
        precioUsd: 0,
        tipo: 'POR_LOTE',
        incluyeSelloNorven: false,
        activo: true,
      },
      {
        id: 'plan-exportador-pro',
        nombre: 'Pasaporte Exportación Estándar',
        codigo: 'EXPORT-STD',
        descripcion: 'Pasaporte digital verificable por lote con almacenamiento en la nube y trazabilidad completa.',
        precioUsd: 5,
        tipo: 'POR_LOTE',
        incluyeSelloNorven: false,
        activo: true,
      },
      {
        id: 'plan-sello-norven',
        nombre: 'Certificación Calidad Internacional AGROPASAPORTE-VE',
        codigo: 'CALIDAD-AGROVE',
        descripcion:
          'Auditoría institucional CYT/UPTPC y emisión del Sello de Calidad Internacional AGROPASAPORTE-VE para exportación.',
        precioUsd: 25,
        tipo: 'CERTIFICACION_NORVEN',
        incluyeSelloNorven: true,
        activo: true,
      },
    ]);
  }

  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  if (userCount === 0) {
    await db.insert(users).values([
      {
        id: 'super-admin-cyt',
        name: 'Super Administrador Ciencia y Tecnología',
        email: 'admin@agropasaporte.gob.ve',
        role: 'SUPER_ADMIN',
        activo: true,
        emailContacto: 'cyt@uptpc.edu.ve',
        sitioWeb: 'https://agropasaporte.gob.ve',
        instagram: '@agropasaporteve',
      },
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
    ]);

    await db.insert(empresas).values([
      {
        id: 'demo-empresa-cacao',
        userId: 'demo-producer-1',
        nombreComercial: 'Cacao Ancestral Chuao-Patanemo',
        rif: 'J-40981234-5',
        nombreFinca: 'Hacienda Valle Verde',
        estado: 'Carabobo',
        municipio: 'Puerto Cabello (Patanemo)',
        altitudMsnm: 185,
        coordenadasGps: '10.44320, -67.92140',
        logoUrl: '/img/logo.png',
        historiaFinca:
          'Cuarta generación cultivando Cacao Criollo Porcelana y Trinitario fino de aroma bajo sombra de bucares a orillas del Mar Caribe en Patanemo, Puerto Cabello.',
        emailContacto: 'exportaciones@cacaopatanemo.ve',
        telefono: '+58 412-5550192',
        sitioWeb: 'https://cacaopatanemo.ve',
        instagram: '@cacaopatanemo',
        verificadaPorAdmin: true,
        selloNorven: true,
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
        coordenadasGps: '8.63410, -71.07820',
        logoUrl: '/img/logo.png',
        historiaFinca:
          'Micro-lotes de café Caturra y Geisha cultivados en laderas andinas a más de 1.800 metros, irrigados con aguas puras de deshielo glaciar.',
        emailContacto: 'cafe@sierranevada.ve',
        telefono: '+58 414-7770123',
        sitioWeb: 'https://cafesierranevada.ve',
        instagram: '@cafesierranevada.ve',
        verificadaPorAdmin: true,
        selloNorven: true,
      },
    ]);

    await db.insert(lotes).values([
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
      },
    ]);

    await db.insert(loteOrigenes).values([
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
    ]);

    await db.insert(emisionesPasaporte).values([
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
        observaciones: 'Lote insignia de demostración Innova Venezuela 2026',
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
        observaciones: 'Lote insignia de café de altura Mérida',
      },
    ]);
  }

  await seedDemoIotAndEudrIfEmpty();
}

export async function ensureDatabaseReady() {
  if (initialized) return;
  if (!initPromise) {
    initPromise = runDDLAndSeed()
      .then(() => {
        initialized = true;
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  await initPromise;
}
