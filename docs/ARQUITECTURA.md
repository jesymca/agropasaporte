# Arquitectura — AgroPasaporte VE

Resumen compacto de módulos para referencia rápida (ahorro de tokens).

## Stack
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS v4)
- **Animaciones:** CSS Scroll-Driven Animations (`scroll()`, `view()`) + `framer-motion`
- **Base de Datos:** Turso (`@libsql/client`) + Drizzle ORM (fallback local `file:./local.db` si no hay URL Turso)
- **Storage:** Cloudflare R2 vía `@aws-sdk/client-s3` (presigned URLs en `/api/upload`, fallback data-URL en desarrollo local)
- **Auth:** NextAuth v5 (`src/auth.ts`) — Google OAuth (`PRODUCER`) + Credentials (`SUPER_ADMIN`)
- **Criptografía Post-Cuántica:** `@noble/post-quantum` (`ML-DSA-87` FIPS 204, `ML-KEM-1024` FIPS 203, `SHA3-512` FIPS 202) + Credenciales Verificables W3C (`src/lib/verifiable-credential.ts`)
- **Geoespacial / EUDR:** Leaflet + Esri World Imagery + RFC 7946 GeoJSON (`src/lib/eudr.ts`)
- **QR & NFC:** `qrcode.react` + Web NFC (`NDEFReader`)

## Tablas (`src/db/schema.ts`)
1. `users`: `id`, `name`, `email`, `image`, `role` (`PRODUCER` | `SUPER_ADMIN`), `emailContacto`, `telefono`, `sitioWeb`, `instagram`, `facebook`, `xTwitter`, `tiktok`, `linkedin`, `youtube`, `createdAt`.
2. `empresas`: `id`, `userId`, `nombreComercial`, `rif`, `nombreFinca`, `estado`, `municipio`, `altitudMsnm`, `coordenadasGps`, `logoUrl`, `historiaFinca`, `emailContacto`, `telefono`, `sitioWeb`, `instagram`, `facebook`, `xTwitter`, `tiktok`, `linkedin`, `youtube`, `verificadaPorAdmin`, `selloNorven`, `areaHectareas`, `eudrGeoJson`, `eudrEstado`, `eudrFechaCorte`, `createdAt`.
3. `lotes`: `id`, `codigoQr` (unique), `empresaId`, `rubro` (`CACAO` | `CAFE`), `variedad`, `fechaCosecha`, `pesoKg`, `metodoFermentacion`, `metodoSecado`, `humedadFinal`, `puntajeCata`, `notasCata`, `notasMaestroTostador`, `notasIntegracionBlend`, `estadoEmision` (`BORRADOR` | `ACTIVO` | `CERTIFICADO` | `SUSPENDIDO`), `createdAt`.
4. `loteOrigenes`: `id`, `loteId`, `empresaId`, `porcentaje`, `aporteSensorial`, `orden` (soporte Origen Único 100% y Mezcla Multi-Origen / Blend).
5. `configuracionSistema`: `id`, `monetizacionActiva`, `modoCobro`, `precioBasePasaporteUsd`, `nombreSello`, `monedaPrincipal`, `mensajePasarela`, `updatedAt`.
6. `planesMonetizacion`: `id`, `nombre`, `codigo`, `descripcion`, `precioUsd`, `tipo` (`POR_LOTE` | `SUSCRIPCION_MENSUAL` | `CERTIFICACION_NORVEN`), `incluyeSelloNorven`, `activo`, `createdAt`.
7. `emisionesPasaporte`: `id`, `loteId`, `empresaId`, `planId`, `montoUsd`, `estadoPago` (`EXONERADO` | `PENDIENTE` | `PAGADO` | `ANULADO`), `metodoPago`, `referenciaPago`, `certificadoInternacional`, `createdAt`.
8. `iotLecturas`: `id`, `loteId`, `deviceId`, `protocolo`, `etapa` (`FERMENTACION` | `SECADO` | `ALMACENAMIENTO`), `temperaturaC`, `humedadRelativaPct`, `humedadGranoPct`, `ph`, `bateriaPct`, `sha3Hash`, `recordedAt`.
9. `bitacoraVisitas`: `id`, `ipAddress`, `ipSource`, `ruta`, `metodo`, `canal` (`WEB` | `QR` | `NFC` | `LOGIN`), `codigoLote`, `pais`, `region`, `ciudad`, `referer`, `userAgent`, `dispositivo`, `navegador`, `sistemaOperativo`, `usuarioId`, `usuarioEmail`, `usuarioRol`, `sha3Hash`, `createdAt`.
10. `securityAuditLogs`: `id`, `evento`, `categoria`, `severidad` (`INFO` | `LOW` | `MEDIUM` | `HIGH` | `CRITICAL`), `resultado` (`VERIFICADO` | `BLOQUEADO` | `MITIGADO` | `DETECTADO`), `origen`, `ipAddress`, `endpoint`, `codigoLote`, `payloadEnviado`, `detalleDefensa`, `sha3Hash`, `createdAt`.

## Rutas Principales
- `/` (`src/app/page.tsx`): Landing inmersiva + buscador de pasaportes por código QR + footer institucional.
- `/tecnologia` (`src/app/tecnologia/page.tsx`): Observatorio Tecnológico interactivo (PQC `ML-DSA-87`/`ML-KEM-1024`, IoT, EUDR y W3C VC).
- `/login` (`src/app/login/page.tsx`): Login dual (Google OAuth + Credenciales Super Admin con toggle de visibilidad de contraseña).
- `/onboarding` (`src/app/onboarding/page.tsx`): Registro express de empresa/finca + subida de logo.
- `/dashboard` (`src/app/dashboard/page.tsx`): Panel del productor (CRUD de lotes, generador/descarga QR+NFC, conexión sensores IoT, área EUDR, edición de empresa y perfil estratégico).
- `/dashboard/admin` (`src/app/dashboard/admin/page.tsx`): Panel `SUPER_ADMIN` 100% CRUD (Usuarios, Empresas, Lotes, IoT, EUDR, Planes de Monetización, Emisiones/Pagos y Configuración Global de Calidad Internacional AGROPASAPORTE-VE).
- `/p/[codigoLote]` (`src/app/p/[codigoLote]/page.tsx`): Pasaporte Digital QR/NFC con Scroll-Driven Storytelling, verificación PQC en vivo, polígono satelital EUDR, curva IoT de fermentación/secado y descarga de Credencial Verificable W3C / DDS EUDR.

## Componentes Clave
- `src/components/ui/ToastProvider.tsx`: Notificaciones toast (cero `alert()` nativos).
- `src/components/ui/ConfirmDialog.tsx`: Modal de confirmación accesible (cero `confirm()` nativos).
- `src/components/ui/PasswordInput.tsx`: Campo de contraseña con botón de ojo (`Eye` / `EyeOff`).
- `src/components/InstitutionalFooter.tsx`: Footer responsive con logos de MinCyT, MPPEU, UPTPC y CYT-UPTPC (`/public/img/`).
- `src/components/BotanicalVectors.tsx`: SVGs de Mazorca de Cacao y Grano de Café.
