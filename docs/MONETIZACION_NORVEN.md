# Modelo de Monetización y Sello Internacional (Estándar NORVEN)

## Visión Estratégica
AgroPasaporte VE nace gratuito para impulsar la adopción masiva en Venezuela (Fase Innova 2026), pero está diseñado desde su núcleo para ser **100% autosustentable** y evolucionar hacia un **Sello de Calidad Internacional** equivalente a **NORVEN** para cacao fino de aroma y café de especialidad venezolano.

## Capacidades Implementadas en `SUPER_ADMIN`
1. **Interruptor Global de Monetización (`configuracionSistema.monetizacionActiva`):**
   - En `false`: Todos los pasaportes se emiten en modo **Exonerado / Lanzamiento Gratuito**.
   - En `true`: Activa el cobro por emisión o suscripción según los planes activos.
2. **CRUD de Planes y Tarifas (`planesMonetizacion`):**
   - Permite crear, editar, activar/desactivar y eliminar planes (Por Lote, Suscripción Mensual o Certificación Sello NORVEN).
3. **Control de Emisiones y Pagos (`emisionesPasaporte`):**
   - Registro auditable de cada pasaporte emitido, monto en USD, referencia de pago, estado (`EXONERADO`, `PENDIENTE`, `PAGADO`, `ANULADO`) y asignación del **Sello Certificado Internacional**.
4. **Sello Visual en Pasaporte Público (`/p/[codigoLote]`):**
   - Las empresas y lotes certificados muestran el distintivo oficial **"ORIGEN CERTIFICADO • ESTÁNDAR INTERNACIONAL"** respaldado por Ciencia y Tecnología (UPTPC / MinCyT).
