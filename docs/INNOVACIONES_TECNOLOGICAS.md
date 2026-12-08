# Innovaciones Tecnológicas Implementadas y Hoja de Ruta Externa — AgroPasaporte VE

Este documento detalla las 4 capacidades tecnológicas de frontera integradas en **AgroPasaporte VE** y cómo conectarlas con servicios y hardware externos para escalar en producción e exportación internacional.

---

## 1. Criptografía Post-Cuántica (PQC — NIST FIPS 204 / 203 / 202)
- **Implementado en:** `src/lib/crypto-passport.ts`, `/api/pqc/public-key`, `/api/qr/sign`, `/p/[codigoLote]`, `/tecnologia`.
- **Cómo funciona:**
  - `SHA3-512` (FIPS 202) para huellas de integridad resistentes a Grover.
  - `ML-DSA-87` (FIPS 204, Nivel 5 NIST — 256 bits post-cuánticos, llave pública de 2,592 B y firma de 4,627 B) con contexto de dominio `agropasaporte-ve-pqc-v2`.
  - `ML-KEM-1024` (FIPS 203, Nivel 5 NIST) para encapsulación de claves post-cuánticas.
  - Token compacto `pq1.<32hex>` (`HMAC-SHA3-512`) en el QR y NFC, manteniendo retrocompatibilidad con tokens `HMAC-SHA256` impresos anteriormente.
- **Variables opcionales:**
  - `PASSPORT_PQC_SEED`: semilla secreta dedicada para derivar el par institucional `ML-DSA-87` / `ML-KEM-1024` (por defecto deriva de `PASSPORT_SIGNING_SECRET` / `AUTH_SECRET`).
- **Siguiente nivel externo:** Custodia de la llave privada en **HSM Cloud (AWS KMS / Cloud HSM / HashiCorp Vault PQC)** o anclaje periódico de raíces Merkle `SHA3-512` en registro público inmutable.

---

## 2. Sensores IoT para Fermentación y Secado
- **Implementado en:** tabla `iot_lecturas`, `/api/iot/telemetry` (`GET`/`POST`), `src/components/IotTelemetryChart.tsx`, `src/components/IotConnectModal.tsx`.
- **Cómo conectar hardware externo:**
  - **ESP32 / Arduino WiFi (sondas DS18B20 + pH + humedad):** Enviar `POST` HTTPS periódico a `/api/iot/telemetry` con cabecera `x-iot-api-key` (`IOT_INGEST_KEY` en `.env`) y payload JSON `{ codigoQr, deviceId, protocolo, etapa, temperaturaC, humedadGranoPct, ph }`.
  - **LoRaWAN (The Things Network / ChirpStack) para fincas sin WiFi:** Configurar un *Webhook HTTP Integration* en TTN apuntando a `/api/iot/telemetry`.
  - Cada trama recibida se sella inmediatamente con `SHA3-512` y alimenta la curva térmica visible en el pasaporte digital `/p/[codigoLote]`.

---

## 3. Cumplimiento EUDR (Reglamento UE 2023/1115 — Deforestación Cero)
- **Implementado en:** `src/lib/eudr.ts`, `/api/eudr/dds`, polígonos GeoJSON RFC 7946 sobre mapa satelital en `LeafletMapCore.tsx` / `GpsReadOnlyMap.tsx`.
- **Cómo funciona hoy:**
  - Calcula el área geodésica esférica en hectáreas, construye/valida el polígono GeoJSON RFC 7946 (obligatorio bajo el Artículo 9 del EUDR para parcelas ≥ 4 ha), fija la fecha de corte `2020-12-31` y genera la **Declaración de Debida Diligencia (DDS)** descargable y firmada con `ML-DSA-87`.
- **Integración satelital externa recomendada:**
  - Conectar con **Global Forest Watch Data API** (`data-api.globalforestwatch.org`, capa `umd_tree_cover_loss`) o **Copernicus Data Space / Sentinel Hub (NDVI/EVI 2020 vs actual)** pasando el polígono GeoJSON ya almacenado en `empresas.eudr_geojson` para automatizar auditorías de pérdida de cobertura arbórea post-2020 y enviar directamente al **EU TRACES NT API**.

---

## 4. Etiquetas NFC & Credenciales Verificables W3C (`VC 2.0`)
- **Implementado en:** `src/lib/verifiable-credential.ts`, `/api/passport/[codigoQr]/vc`, `src/components/QrCodeModal.tsx`.
- **Cómo funciona hoy:**
  - Generación de URI NDEF compacta (~100 bytes, compatible con chips pasivos **NTAG213 / NTAG215 / NTAG216**) con escritura directa desde navegador vía **Web NFC (`NDEFReader`)** en Android Chrome.
  - Emisión de **Credenciales Verificables W3C v2.0** con `DataIntegrityProof` (`cryptosuite: mldsa87-sha3-512-2026`), verificable por cualquier tercero usando el documento DID/PQC de `/api/pqc/public-key`.
- **Hardware externo siguiente nivel (Anti-Clonación Física):**
  - Usar etiquetas **NXP NTAG 424 DNA** con **SUN (Secure Unique NFC)**: cada toque al empaque genera un CMAC dinámico con contador incremental (`?picc_data=...&cmac=...`) que impide copiar la etiqueta NFC de una bolsa original a una falsificada.
