# Modelo de Monetización y Sello de Calidad Internacional AGROPASAPORTE-VE

## Visión Estratégica
AgroPasaporte VE nace gratuito para impulsar la adopción masiva en Venezuela (Fase Innova 2026), pero está diseñado desde su núcleo para ser **100% autosustentable** y consolidarse como el sello de referencia **CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE** para cacao fino de aroma y café de especialidad venezolano.

## Capacidades Implementadas en `SUPER_ADMIN`
1. **Interruptor Global de Monetización (`configuracionSistema.monetizacionActiva`):**
   - En `false`: Todos los pasaportes se emiten en modo **Exonerado / Lanzamiento Gratuito**.
   - En `true`: Activa el cobro por emisión o suscripción con cálculo automático en Bolívares (Bs.) vía Tasa Oficial BCV (`ve.dolarapi.com`).
2. **CRUD de Planes y Tarifas (`planesMonetizacion`):**
   - Permite crear, editar, activar/desactivar y eliminar planes (Por Lote, Suscripción Mensual o Certificación Calidad AGROPASAPORTE-VE).
3. **Control de Emisiones y Pagos (`emisionesPasaporte`):**
   - Registro auditable de cada pasaporte emitido, monto en USD, referencia de pago, estado (`EXONERADO`, `PENDIENTE`, `PAGADO`, `ANULADO`) y asignación del sello **CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE**.
