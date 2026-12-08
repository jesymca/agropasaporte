# Ciberseguridad y Criptografía Post-Cuántica Aplicada — AgroPasaporte VE

## Arquitectura Criptográfica Híbrida Post-Cuántica (NIST FIPS 204 / 203 / 202)
A diferencia de un código QR convencional (que solo apunta a una URL simple fácil de clonar) o de esquemas clásicos vulnerables a futuros computadores cuánticos (algoritmo de Shor sobre RSA/ECDSA y reducción de entropía de Grover), **AgroPasaporte VE** implementa un esquema **híbrido post-cuántico** con `@noble/post-quantum`:

1. **Huella Digital Resistente a Grover (`SHA3-512` — NIST FIPS 202):**
   - Al emitir o consultar un lote, el servidor calcula un hash **SHA3-512** (512 bits / 256 bits efectivos frente al algoritmo de Grover) sobre los datos canónicos del origen y beneficio (`codigoQr`, `empresaId`, `RIF`, `rubro`, `variedad`, `fechaCosecha`, `pesoKg`, `humedadFinal`, `notasCata`).
   - Cada lectura de sensor IoT (`iot_lecturas`) y cada Declaración EUDR (`DDS`) también se sella individualmente con **SHA3-512**.
2. **Token Compacto QR / NFC (`pq1.<HMAC-SHA3-512>`):**
   - El endpoint `/api/qr/sign` emite un token compacto `pq1.<32hex>` derivado con **HMAC-SHA3-512** (128 bits cuánticos post-Grover) vinculado a la huella de la llave pública institucional `ML-DSA-87`, lo que permite imprimir códigos QR densamente legibles y grabar etiquetas **NFC NTAG213** (144 bytes).
   - Se mantiene retrocompatibilidad con códigos QR impresos previamente con `HMAC-SHA256`.
3. **Firma Digital Asimétrica Post-Cuántica (`ML-DSA-87` — NIST FIPS 204, Nivel 5):**
   - Basada en criptografía sobre retículos (*Module-Lattice-Based Digital Signature Algorithm*, antiguo CRYSTALS-Dilithium Nivel 5 — 256 bits de seguridad post-cuántica, aprobada más allá de 2030).
   - Firma el resumen `SHA3-512` con separación de contexto FIPS 204 (`agropasaporte-ve-pqc-v2`) generando firmas verificables de **4,627 bytes** contra la llave pública institucional (**2,592 bytes**) publicada en `/api/pqc/public-key`.
   - Respalda las **Credenciales Verificables W3C (`DataIntegrityProof` / `mldsa87-sha3-512-2026`)** en `/api/passport/[codigoQr]/vc` y las **Declaraciones EUDR** en `/api/eudr/dds`.
4. **Encapsulación de Claves Post-Cuántica (`ML-KEM-1024` — NIST FIPS 203, Nivel 5):**
   - Expuesta en `/api/pqc/public-key` (`1,568 bytes` de llave pública, secreto compartido de 256 bits) para intercambio seguro de canales B2B/IoT resistente a ataques *Harvest Now, Decrypt Later*.
5. **Validación en Tiempo Constante (`crypto.timingSafeEqual`):**
   - Al escanear el QR o etiqueta NFC del empaque, el servidor recalcula el token `HMAC-SHA3-512`, compara con `timingSafeEqual` y verifica la firma asimétrica `ML-DSA-87`.
