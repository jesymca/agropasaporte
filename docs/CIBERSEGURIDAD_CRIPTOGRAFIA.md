# Ciberseguridad y Criptografía Aplicada — AgroPasaporte VE

## Por qué nuestros códigos QR son infalsificables
A diferencia de un código QR convencional (que solo apunta a una URL simple fácil de clonar o alterar), cada pasaporte emitido por **AgroPasaporte VE** incorpora verificación criptográfica de extremo a extremo:

1. **Huella Digital de Integridad (SHA-256):**
   - Al emitir o consultar un lote, el servidor calcula un hash **SHA-256** determinístico sobre los datos críticos del origen y beneficio (`codigoQr`, `empresaId`, `RIF`, `rubro`, `variedad`, `fechaCosecha`, `pesoKg`, `humedadFinal`, `notasCata`).
   - Si cualquier dato es alterado sin autorización, la huella SHA-256 cambia de inmediato.
2. **Firma Digital Institucional (HMAC-SHA256):**
   - El endpoint autenticado `/api/qr/sign` firma la huella SHA-256 con la clave secreta del servidor (`PASSPORT_SIGNING_SECRET` / `AUTH_SECRET`) generando un token criptográfico `sig` que se incrusta directamente en el código QR (`/p/CODIGO?sig=...`).
3. **Validación en Tiempo Constante (`crypto.timingSafeEqual`):**
   - Al escanear el QR físico del empaque, el servidor recalcula el HMAC-SHA256 y compara la firma mediante `timingSafeEqual` (protección contra ataques de temporización).
   - **Resultado en pantalla:**
     - **VERIFICADO (`HMAC-SHA256`):** Sello verde de autenticidad criptográfica y huella SHA-256 visible.
     - **ALTERADO / FALSIFICADO:** Alerta roja de seguridad indicando firma inválida o manipulada.
     - **CONSULTA DIRECTA (sin QR físico):** Muestra la trazabilidad pública y solicita escanear el QR firmado del empaque para validar la firma criptográfica.
