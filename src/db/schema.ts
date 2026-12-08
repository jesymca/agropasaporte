import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').notNull().unique(),
  image: text('image'),
  role: text('role', { enum: ['PRODUCER', 'SUPER_ADMIN'] }).default('PRODUCER').notNull(),
  activo: integer('activo', { mode: 'boolean' }).default(true).notNull(),
  // Información estratégica editable por el usuario
  emailContacto: text('email_contacto'),
  telefono: text('telefono'),
  sitioWeb: text('sitio_web'),
  instagram: text('instagram'),
  facebook: text('facebook'),
  xTwitter: text('x_twitter'),
  tiktok: text('tiktok'),
  linkedin: text('linkedin'),
  youtube: text('youtube'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const empresas = sqliteTable('empresas', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  nombreComercial: text('nombre_comercial').notNull(),
  rif: text('rif').notNull(),
  nombreFinca: text('nombre_finca').notNull(),
  estado: text('estado').notNull(),
  municipio: text('municipio').notNull(),
  altitudMsnm: integer('altitud_msnm').notNull(),
  coordenadasGps: text('coordenadas_gps'),
  logoUrl: text('logo_url'),
  historiaFinca: text('historia_finca'),
  // Información estratégica de contacto comercial de la empresa/finca
  emailContacto: text('email_contacto'),
  telefono: text('telefono'),
  sitioWeb: text('sitio_web'),
  instagram: text('instagram'),
  facebook: text('facebook'),
  xTwitter: text('x_twitter'),
  tiktok: text('tiktok'),
  linkedin: text('linkedin'),
  youtube: text('youtube'),
  verificadaPorAdmin: integer('verificada_por_admin', { mode: 'boolean' }).default(false).notNull(),
  selloNorven: integer('sello_norven', { mode: 'boolean' }).default(false).notNull(),
  areaHectareas: real('area_hectareas').default(4.5).notNull(),
  eudrGeoJson: text('eudr_geojson'),
  eudrEstado: text('eudr_estado').default('VERIFICADO_DEFORESTACION_CERO').notNull(),
  eudrFechaCorte: text('eudr_fecha_corte').default('2020-12-31').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const lotes = sqliteTable('lotes', {
  id: text('id').primaryKey(),
  codigoQr: text('codigo_qr').notNull().unique(),
  empresaId: text('empresa_id').notNull().references(() => empresas.id, { onDelete: 'cascade' }),
  rubro: text('rubro', { enum: ['CACAO', 'CAFE'] }).notNull(),
  variedad: text('variedad').notNull(),
  fechaCosecha: text('fecha_cosecha').notNull(),
  pesoKg: real('peso_kg').notNull(),
  metodoFermentacion: text('metodo_fermentacion').notNull(),
  metodoSecado: text('metodo_secado').notNull(),
  humedadFinal: real('humedad_final').notNull(),
  puntajeCata: real('puntaje_cata'),
  notasCata: text('notas_cata').notNull(),
  notasMaestroTostador: text('notas_maestro_tostador'),
  notasIntegracionBlend: text('notas_integracion_blend'),
  estadoEmision: text('estado_emision', { enum: ['BORRADOR', 'ACTIVO', 'CERTIFICADO', 'SUSPENDIDO'] })
    .default('ACTIVO')
    .notNull(),
  certificadoNorven: integer('certificado_norven', { mode: 'boolean' }).default(false).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const loteOrigenes = sqliteTable('lote_origenes', {
  id: text('id').primaryKey(),
  loteId: text('lote_id').notNull().references(() => lotes.id, { onDelete: 'cascade' }),
  empresaId: text('empresa_id').notNull().references(() => empresas.id, { onDelete: 'cascade' }),
  porcentaje: real('porcentaje').notNull(),
  aporteSensorial: text('aporte_sensorial'),
  orden: integer('orden').default(1).notNull(),
});

export const configuracionSistema = sqliteTable('configuracion_sistema', {
  id: text('id').primaryKey(),
  monetizacionActiva: integer('monetizacion_activa', { mode: 'boolean' }).default(false).notNull(),
  modoProduccion: integer('modo_produccion', { mode: 'boolean' }).default(false).notNull(),
  modoCobro: text('modo_cobro', { enum: ['POR_LOTE', 'SUSCRIPCION', 'HIBRIDO'] }).default('POR_LOTE').notNull(),
  precioBasePasaporteUsd: real('precio_base_pasaporte_usd').default(5.0).notNull(),
  precioSelloNorvenUsd: real('precio_sello_norven_usd').default(25.0).notNull(),
  nombreSello: text('nombre_sello')
    .default('CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE')
    .notNull(),
  mensajePasarela: text('mensaje_pasarela')
    .default('Fase de Lanzamiento Innova Venezuela 2026 — Emisión Gratuita Habilitada')
    .notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const planesMonetizacion = sqliteTable('planes_monetizacion', {
  id: text('id').primaryKey(),
  nombre: text('nombre').notNull(),
  codigo: text('codigo').notNull().unique(),
  descripcion: text('descripcion').notNull(),
  precioUsd: real('precio_usd').notNull(),
  tipo: text('tipo', { enum: ['POR_LOTE', 'SUSCRIPCION_MENSUAL', 'CERTIFICACION_NORVEN'] })
    .default('POR_LOTE')
    .notNull(),
  incluyeSelloNorven: integer('incluye_sello_norven', { mode: 'boolean' }).default(false).notNull(),
  activo: integer('activo', { mode: 'boolean' }).default(true).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const emisionesPasaporte = sqliteTable('emisiones_pasaporte', {
  id: text('id').primaryKey(),
  loteId: text('lote_id').notNull().references(() => lotes.id, { onDelete: 'cascade' }),
  empresaId: text('empresa_id').notNull().references(() => empresas.id, { onDelete: 'cascade' }),
  planId: text('plan_id').references(() => planesMonetizacion.id, { onDelete: 'set null' }),
  montoUsd: real('monto_usd').default(0).notNull(),
  estadoPago: text('estado_pago', { enum: ['EXONERADO', 'PENDIENTE', 'PAGADO', 'ANULADO'] })
    .default('EXONERADO')
    .notNull(),
  metodoPago: text('metodo_pago').default('EXONERACION_INNOVA_2026').notNull(),
  referenciaPago: text('referencia_pago'),
  certificadoInternacional: integer('certificado_internacional', { mode: 'boolean' }).default(false).notNull(),
  observaciones: text('observaciones'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const iotLecturas = sqliteTable('iot_lecturas', {
  id: text('id').primaryKey(),
  loteId: text('lote_id').notNull().references(() => lotes.id, { onDelete: 'cascade' }),
  deviceId: text('device_id').notNull(),
  protocolo: text('protocolo').default('LORAWAN').notNull(),
  etapa: text('etapa', { enum: ['FERMENTACION', 'SECADO', 'ALMACENAMIENTO'] })
    .default('FERMENTACION')
    .notNull(),
  temperaturaC: real('temperatura_c').notNull(),
  humedadRelativaPct: real('humedad_relativa_pct'),
  humedadGranoPct: real('humedad_grano_pct'),
  ph: real('ph'),
  bateriaPct: real('bateria_pct'),
  sha3Hash: text('sha3_hash').notNull(),
  recordedAt: integer('recorded_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const bitacoraVisitas = sqliteTable('bitacora_visitas', {
  id: text('id').primaryKey(),
  ipAddress: text('ip_address').notNull(),
  ipSource: text('ip_source').notNull(),
  ruta: text('ruta').notNull(),
  metodo: text('metodo').default('GET').notNull(),
  canal: text('canal').default('WEB').notNull(),
  codigoLote: text('codigo_lote'),
  pais: text('pais'),
  region: text('region'),
  ciudad: text('ciudad'),
  referer: text('referer'),
  userAgent: text('user_agent'),
  dispositivo: text('dispositivo'),
  navegador: text('navegador'),
  sistemaOperativo: text('sistema_operativo'),
  usuarioId: text('usuario_id'),
  usuarioEmail: text('usuario_email'),
  usuarioRol: text('usuario_rol'),
  sha3Hash: text('sha3_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const securityAuditLogs = sqliteTable('security_audit_logs', {
  id: text('id').primaryKey(),
  evento: text('evento').notNull(),
  categoria: text('categoria').notNull(),
  severidad: text('severidad', { enum: ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] })
    .default('INFO')
    .notNull(),
  resultado: text('resultado', { enum: ['VERIFICADO', 'BLOQUEADO', 'MITIGADO', 'DETECTADO'] })
    .default('DETECTADO')
    .notNull(),
  origen: text('origen').default('SIMULADOR_SOC').notNull(),
  ipAddress: text('ip_address').notNull(),
  endpoint: text('endpoint').notNull(),
  codigoLote: text('codigo_lote'),
  payloadEnviado: text('payload_enviado').notNull(),
  detalleDefensa: text('detalle_defensa').notNull(),
  sha3Hash: text('sha3_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
