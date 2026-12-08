# Pitch Day — Guion de 5 Minutos y Respuestas Claras para el Jurado
**Proyecto:** AgroPasaporte VE — *Trazabilidad Digital Post-Cuántica "Del Grano a la Taza"*  
**Formato:** 5 minutos de presentación (Slides + Demo en Vivo) + 5 minutos de Preguntas y Respuestas  
**Respaldo Institucional:** MinCyT • MPPEU • UPTPC • Unidad de Ciencia y Tecnología (CYT-UPTPC)

---

## Parte A — Respuestas Claras por Cada Punto de la Estructura Requerida (Para tus Slides)

### 1. El Problema
*¿Qué necesidad o dolor específico resuelve tu proyecto y quiénes son los afectados?*
- **El dolor:** Venezuela produce algunos de los mejores cacaos finos de aroma (Chuao, Patanemo, Río Caribe) y cafés de especialidad del mundo (Mérida, Boconó, Caripe), pero **el productor pierde hasta un 30–50% del valor de exportación** porque sus sacos salen sin trazabilidad digital verificable.
- **Tres problemas concretos hoy:**
  1. **Falsificación y mezcla no declarada:** Cualquier persona puede copiar una etiqueta o imprimir un código QR simple sin validación criptográfica.
  2. **Barrera regulatoria internacional (EUDR UE 2023/1115):** Europa exige probar geolocalización exacta (polígono de parcela) y **Deforestación Cero posterior al 31-12-2020** para dejar entrar cacao y café. Sin esa prueba digital, el productor queda fuera del mercado europeo.
  3. **Desconexión comercial y beneficio empírico:** Todo se anota en cuadernos de papel; el comprador extranjero no conoce quién fermentó el grano, a qué temperatura ni cómo contactar directamente a la finca.
- **Afectados:** Pequeños y medianos productores, haciendas, cooperativas agroexportadoras, tostadores/chocolateros artesanales y entes certificadores.

---

### 2. La Solución / Proyecto
*¿Cómo funciona tu producto y cuál es su propuesta de valor?*
- **AgroPasaporte VE** convierte cada lote de cacao o café en un **Pasaporte Digital Infalsificable** accesible en segundos al escanear un **QR** o acercar un celular a una **etiqueta NFC** del empaque.
- **Cómo funciona en 3 pasos simples:**
  1. **Georreferenciación y EUDR (1 clic):** El productor ubica su finca en el mapa satelital; el sistema calcula automáticamente altitud (`m.s.n.m.`), estado, municipio y genera el polígono GeoJSON EUDR de Deforestación Cero.
  2. **Registro de lote + IoT:** Carga variedad, peso, cata y puede conectar sensores **IoT (ESP32 / LoRaWAN)** de fermentación y secado (temperatura, pH, humedad) o declarar **blends multi-origen** (ej. 60% Costa + 40% Andes).
  3. **Sellado Post-Cuántico y Empaque:** Genera etiquetas HD listas para imprenta (PNG/SVG/NFC) protegidas con **criptografía post-cuántica NIST (`ML-DSA-87` + `SHA3-512`)** y **Credenciales Verificables W3C**.
- **Propuesta de valor:** Seguridad anti-falsificación de nivel bancario/post-cuántico + historia visual *"Del Grano a la Taza"* + cumplimiento exportador europeo (EUDR) + consola institucional `SUPER_ADMIN` con **CiberSOC** y **Bitácora IP** en tiempo real.

---

### 3. Modelo de Negocio
*¿Cómo genera ingresos, cuál es su mercado objetivo y su estrategia de escalabilidad?*
- **Mercado objetivo:**
  - *Primario:* Haciendas, cooperativas y marcas de Cacao Fino de Aroma y Café de Especialidad en Venezuela (Carabobo, Aragua, Mérida, Trujillo, Sucre, Monagas, Miranda, Lara).
  - *Secundario:* Tostadores, chocolaterías *Bean-to-Bar* y exportadores que necesitan certificar lotes ante compradores de Europa, EE. UU. y Asia.
- **Estrategia de Monetización (ya implementada en `SUPER_ADMIN` con Tasa Oficial BCV en vivo):**
  1. **Fase 1 — Adopción Masiva (`Plan Semilla` — \$0 / Exonerado):** Entrada gratuita para captar rápidamente fincas y cooperativas sin fricción.
  2. **Fase 2 — Pago por Uso y Suscripción:**
     - **Por Lote emitido:** **\$5 USD** por pasaporte digital exportable.
     - **Suscripción mensual cooperativa/marca:** Planes recurrentes para múltiples lotes y telemetría IoT continua.
     - **Certificación `CALIDAD AGROPASAPORTE-VE` + DDS EUDR:** **\$25 USD** por auditoría y sello oficial de exportación (convertido automáticamente a Bolívares vía `ve.dolarapi.com`).
  3. **Fase 3 — Licenciamiento API / B2B:** Integración vía API REST y Webhooks IoT para exportadoras, cámaras agroindustriales y otros rubros venezolanos (miel, cocuy/ron artesanal, frutas tropicales).

---

### 4. Requerimientos de Recursos (Desglose General)
La plataforma **ya cuenta con un MVP 100% operativo en costo inicial \$0** (Free Tier cloud). Los recursos solicitados están orientados a **despliegue piloto en campo, hardware IoT, certificación institucional y escalamiento comercial** durante los primeros 12 meses:

*(Resumen de inversión estimada para fase de impulso/escalamiento: **\$8.500 – \$14.000 USD** según alcance de fincas piloto).*

---

### 5. Equipos y Tecnología (Hardware, Servidores, Licencias, Herramientas)
- **Software & Infraestructura Cloud:**
  - **MVP actual (\$0/mes):** Next.js 15 + Vercel Hobby + Turso (libSQL Edge) + Cloudflare R2 (10 GB gratis).
  - **Fase de Escalamiento (12 meses):** Vercel Pro (\$20/mes), Turso Scaler (\$29/mes), Cloudflare R2 uso por volumen (~\$5–15/mes), dominio institucional `.ve` / `.com` (~\$45/año). *Subtotal Cloud anual: ~\$700 USD.*
- **Hardware IoT Piloto y Empaque Inteligente (para 5 fincas piloto):**
  - 5 kits de telemetría post-cosecha (**ESP32 / nodos LoRaWAN + sondas de temperatura DS18B20 sumergibles + sensores de pH y humedad + panel solar/batería**): ~\$180 USD c/u = **\$900 USD**.
  - 1 Gateway LoRaWAN para zonas sin cobertura WiFi (ej. Chuao / Patanemo): **\$250 USD**.
  - Lote inicial de **1.000 etiquetas NFC pasivas (NTAG213 / NTAG424)** + rollos térmicos QR para pruebas con productores: **\$350 USD**.
- **Estaciones de trabajo:** 2 laptops técnicas para desarrollo, pruebas criptográficas y soporte en campo (si ya se dispone de equipos universitarios UPTPC, este rubro puede ser \$0 o reposición ~\$1.600 USD).

---

### 6. Talento Humano (Perfiles Clave)
- **Arquitecto Full-Stack & Líder Técnico (1):** Mantenimiento de plataforma web, APIs, integración Turso/R2 y consola `SUPER_ADMIN`.
- **Especialista en Ciberseguridad & Criptografía Aplicada (1):** Auditoría del módulo post-cuántico (`ML-DSA-87`, `ML-KEM-1024`), monitoreo del **CiberSOC** y endurecimiento de APIs.
- **Ingeniero Electrónico / IoT (1, por proyecto):** Calibración de sondas de fermentación/secado y firmware ESP32/LoRaWAN hacia `/api/iot/telemetry`.
- **Especialista Agrónomo / Catador (alianza CYT-UPTPC):** Validación de protocolos de fermentación, humedad, puntaje de cata y criterios de otorgamiento del sello `CALIDAD AGROPASAPORTE-VE`.
- **Gestor Comercial y Alianzas (1, medio tiempo):** Incorporación de cooperativas, atención a productores y vínculo con cámaras de exportación.

---

### 7. Servicios Externos
- **Validación Satelital EUDR avanzada / APIs geoespaciales:** Conexión productiva con planes comerciales de Copernicus / Global Forest Watch si se superan cuotas gratuitas (**~\$300 – \$600 USD/año**).
- **Diseño e Impresión de Material Físico Demo / Ferias:** Stickers QR/NFC de muestra para bolsas de café y tabletas de cacao, pendones y material para ruedas de negocio (**~\$400 USD**).
- **Marketing Digital B2B & Captación:** Campañas dirigidas a cooperativas cacaoteras/cafetaleras y compradores internacionales (**~\$500 USD**).
- **Asesoría Contable y Fiscal:** Estructuración de facturación electrónica en Bs. (tasa BCV) y divisas al activar monetización (**~\$400 USD**).

---

### 8. Registros y Aspectos Legales
- **Propiedad Intelectual y Marca (SAPI):** Registro de marca denominativa y figurativa **"AgroPasaporte VE"** y del sello **"CALIDAD AGROPASAPORTE-VE"** + depósito de derechos de autor del software.
- **Constitución / Gobernanza Institucional:** Formalización de figura jurídica (Pyme tecnológica / Spin-off universitario con convenio **UPTPC – CYT – MinCyT**).
- **Alineación Regulatoria y Calidad:**
  - Adecuación documental con normas venezolanas (**SENCAMER**, **INSAI** para certificados fitosanitarios de origen).
  - Cumplimiento técnico del **Reglamento (UE) 2023/1115 (EUDR)** para exportación sin deforestación y protección de datos personales/ubicación de fincas (Términos de Uso y Política de Privacidad).

---

### 9. Otros Rubros Aplicables a la Operación
- **Trabajo de Campo y Levantamiento GPS:** Viáticos y traslados para levantamiento de polígonos de fincas y capacitación presencial a productores en ejes piloto (**Carabobo/Patanemo, Aragua/Chuao, Mérida, Trujillo, Sucre y Monagas**) (**~\$1.000 USD**).
- **Conectividad Móvil de Respaldo:** Planes de datos para pruebas en campo y enlace de gateways IoT (**~\$240 USD/año**).
- **Fondo de Contingencia (10%):** Reserva para reemplazo de sensores dañados por humedad tropical o imprevistos operativos.

---

## Parte B — Guion Exacto para Tus 5 Minutos de Presentación

> **Tip de oro:** No leas las diapositivas; cuenta una historia real (*"De una hacienda en Patanemo a una chocolatería en Europa"*) y deja **60 segundos al final para la Demo en Vivo**.

| Tiempo | Slide / Bloque | Qué decir en voz alta (idea clave) |
| --- | --- | --- |
| **0:00 – 0:45** | **Slide 1–2: Portada & El Problema** | *"Venezuela tiene el mejor cacao criollo y café de altura del mundo, pero cuando sale en saco sin trazabilidad digital pierde hasta la mitad de su valor. Hoy cualquier etiqueta QR puede falsificarse, y además Europa exige con la norma EUDR demostrar por satélite que no hubo deforestación desde 2020."* |
| **0:45 – 1:45** | **Slide 3–4: La Solución & Tecnología** | *"Por eso creamos AgroPasaporte VE. Transformamos cada lote en un Pasaporte Digital QR y NFC 'Del Grano a la Taza'. Pero no es un QR común: usa criptografía post-cuántica NIST (ML-DSA-87 y SHA3-512), soporta sensores IoT en fermentación y secado, traza el polígono satelital EUDR de la finca y emite Credenciales Verificables W3C."* |
| **1:45 – 2:45** | **Demo en Vivo (¡Momento Wow!)** | *1) Muestra la Landing con las 6 haciendas reales (Chuao, Patanemo, Mérida, Boconó, Río Caribe, Caripe).<br>2) Abre `VE-CACAO-2026-001` verificado (sello verde PQC + mapa satelital + curva IoT).<br>3) En `SUPER_ADMIN > CiberSOC & API`, pulsa **"Simular Alteración de Peso"** y muestra cómo el sistema bloquea el fraude en rojo (`CRITICAL`) al instante.* |
| **2:45 – 3:35** | **Slide 5–6: Modelo de Negocio** | *"Arrancamos con Plan Semilla gratuito para adopción masiva. Desde `SUPER_ADMIN`, con un clic activamos la monetización conectada a la Tasa Oficial BCV: \$5 por lote emitido, suscripciones para cooperativas y \$25 por el sello de Certificación Calidad AGROPASAPORTE-VE + paquete EUDR listo para aduana."* |
| **3:35 – 4:35** | **Slide 7–9: Recursos, Equipo y Legal** | *"El software ya está 100% operativo en producción con costo inicial \$0 gracias a arquitectura Serverless. Lo que buscamos con este impulso es financiar 5 kits IoT LoRaWAN/ESP32 para fincas piloto, etiquetas NFC, registro de marca ante el SAPI y jornadas de campo junto a UPTPC, CYT, MPPEU y MinCyT."* |
| **4:35 – 5:00** | **Slide 10: Cierre** | *"Además, desde `SUPER_ADMIN` contamos con Bitácora IP forense en tiempo real y un switch para pasar de modo demostración a producción limpia en un clic. AgroPasaporte VE es soberanía tecnológica al servicio del campo venezolano. Muchas gracias."* |

---

## Parte C — Respuestas Rápidas para los 5 Minutos de Preguntas del Jurado

1. **¿Por qué usar "criptografía post-cuántica" si las computadoras cuánticas aún no son comerciales?**
   - *"Por dos razones: primero, por el riesgo 'cosechar ahora y descifrar después' en certificados de exportación de largo plazo; segundo, porque ya son estándares oficiales aprobados por el NIST en 2024 (FIPS 204 ML-DSA y FIPS 203 ML-KEM). Implementarlo hoy en software no nos cuesta \$1 extra y posiciona a Venezuela a la vanguardia tecnológica antes de 2030."*

2. **¿Cómo garantizan que el sistema funciona si en una finca de Chuao o Mérida no hay buena conexión a internet?**
   - *"El registro de lote en la plataforma toma menos de 2 minutos desde cualquier teléfono o desde la cooperativa, y para sensores en campo usamos arquitectura compatible con LoRaWAN (largo alcance de varios kilómetros hasta un gateway con datos móviles o WiFi). Además, los códigos QR impresos y chips NFC almacenan la firma verificable sin requerir conexión para su impresión."*

3. **¿Qué pasa si un falsificador copia exactamente la URL y el código QR de una bolsa original y lo pega en 1.000 bolsas falsas?**
   - *"Primero, cada lote declara su peso neto exacto (ej. 450 kg) y está vinculado al RIF y trazabilidad auditada; si intenta alterar cualquier dato en el servidor o API, la firma ML-DSA-87 falla en rojo. Segundo, para empaques de alto valor el sistema está preparado para etiquetas NFC físicas y Credenciales Verificables W3C, escalando a chips NTAG 424 DNA cuyo código criptográfico cambia en cada toque."*

4. **¿Por qué no usaron Blockchain tradicional (Ethereum/Polygon)?**
   - *"Porque el blockchain público añade costos variables de gas en criptomonedas, latencia y barreras regulatorias para productores agrícolas. Nuestra arquitectura con Turso Edge + firma asimétrica post-cuántica ML-DSA-87 + sellos SHA3-512 ofrece verificación matemática pública (cualquiera verifica con nuestra llave DID en `/api/pqc/public-key`) con costo operativo cercano a \$0."*

5. **¿Cómo validan que el cumplimiento EUDR sea real y no solo un dato escrito por el productor?**
   - *"El mapa satelital calcula altitud y polígono geodésico GeoJSON RFC 7946 directamente desde las coordenadas reales de la parcela, exige validación del ente rector (`SUPER_ADMIN`) y genera el archivo `.geojson` compatible con análisis satelital de cobertura arbórea (Global Forest Watch / Copernicus Sentinel-2) frente a la fecha de corte obligatoria del 31 de diciembre de 2020."*

6. **¿Cuándo y cómo empiezan a cobrar sin espantar al pequeño productor?**
   - *"Con nuestro modelo Freemium controlado desde `SUPER_ADMIN`: en la fase inicial todo lote arranca exonerado para que el productor pruebe el valor vendiendo mejor su cosecha. Solo se cobra (\$5 por lote o \$25 certificación) cuando exporta o requiere sello oficial y paquete EUDR, siempre con conversión transparente a Bolívares a Tasa Oficial BCV."*

7. **¿Qué tan listo está el proyecto hoy? ¿Es un prototipo visual o funciona de verdad?**
   - *"Es una plataforma full-stack 100% funcional en producción: autenticación Google OAuth y Super Admin, base de datos Turso Edge, almacenamiento de logos en Cloudflare R2, generador HD de etiquetas QR/NFC, verificador post-cuántico en vivo, simulador de ataques CiberSOC, bitácora de IPs reales y switch de paso a producción en un clic."*
