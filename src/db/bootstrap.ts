import { libsqlClient, db } from './index';
import { users, configuracionSistema, planesMonetizacion } from './schema';
import { count, eq } from 'drizzle-orm';
import { seedDemoDataset } from './demo-seed';

let initialized = false;
let initPromise: Promise<void> | null = null;

async function ensureColumnMigrations() {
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
    // Columnas ya presentes
  }

  try {
    const cfgInfo = await libsqlClient.execute(`PRAGMA table_info(configuracion_sistema)`);
    const cfgCols = new Set(
      cfgInfo.rows.map((r) => String((r as unknown as { name?: string })?.name ?? r[1] ?? ''))
    );
    if (!cfgCols.has('modo_produccion')) {
      await libsqlClient.execute(
        `ALTER TABLE configuracion_sistema ADD COLUMN modo_produccion INTEGER NOT NULL DEFAULT 0`
      );
    }
  } catch {
    // Columna ya presente
  }
}

async function runDDLAndSeed() {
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
        modo_produccion INTEGER NOT NULL DEFAULT 0,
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
      `CREATE TABLE IF NOT EXISTS security_audit_logs (
        id TEXT PRIMARY KEY,
        evento TEXT NOT NULL,
        categoria TEXT NOT NULL,
        severidad TEXT NOT NULL DEFAULT 'INFO',
        resultado TEXT NOT NULL DEFAULT 'DETECTADO',
        origen TEXT NOT NULL DEFAULT 'SIMULADOR_SOC',
        ip_address TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        codigo_lote TEXT,
        payload_enviado TEXT NOT NULL,
        detalle_defensa TEXT NOT NULL,
        sha3_hash TEXT NOT NULL,
        created_at INTEGER
      )`,
      `CREATE INDEX IF NOT EXISTS idx_sec_audit_created_at ON security_audit_logs (created_at DESC)`,
    ],
    'write'
  );

  await ensureColumnMigrations();

  const existingConfig = await db.query.configuracionSistema.findFirst({
    where: eq(configuracionSistema.id, 'global'),
  });

  if (existingConfig) {
    if (/norven/i.test(existingConfig.nombreSello)) {
      await db
        .update(configuracionSistema)
        .set({ nombreSello: 'CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE' })
        .where(eq(configuracionSistema.id, 'global'));
    }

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

    // Si NO está en Modo Producción, asegurar los 6 ejemplos reales con logos propios de haciendas
    if (!existingConfig.modoProduccion) {
      await seedDemoDataset({ upgradeExistingLogos: true });
    }
    return;
  }

  try {
    await libsqlClient.execute(`ALTER TABLE lotes ADD COLUMN notas_integracion_blend TEXT`);
  } catch {
    // La columna ya existe
  }

  await db.insert(configuracionSistema).values({
    id: 'global',
    monetizacionActiva: false,
    modoProduccion: false,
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
    await db.insert(users).values({
      id: 'super-admin-cyt',
      name: 'Super Administrador Ciencia y Tecnología',
      email: 'admin@agropasaporte.gob.ve',
      role: 'SUPER_ADMIN',
      activo: true,
      emailContacto: 'cyt@uptpc.edu.ve',
      sitioWeb: 'https://agropasaporte.gob.ve',
      instagram: '@agropasaporteve',
    });

    await seedDemoDataset({ upgradeExistingLogos: true });
  }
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
