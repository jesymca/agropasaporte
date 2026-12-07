# Guía e Instrucciones para Google NotebookLM — Presentación y Material Gráfico
**Proyecto:** AgroPasaporte VE — *Trazabilidad Digital "Del Grano a la Taza"*  
**Evento:** Innova Venezuela 2026 (Eje AgroTech & Ciberseguridad)  
**Respaldo Institucional:** MinCyT • MPPEU • Universidad Politécnica Territorial de Puerto Cabello (UPTPC) • Unidad de Ciencia y Tecnología (CYT-UPTPC)

---

## 1. Cómo usar este archivo en Google NotebookLM
1. Crea un nuevo cuaderno en [notebooklm.google.com](https://notebooklm.google.com/) titulado **`AgroPasaporte VE — Innova Venezuela 2026`**.
2. Sube como **Fuentes** este archivo (`docs/NOTEBOOKLM_PRESENTACION_INNOVA2026.md`) junto con:
   - `docs/ARQUITECTURA.md`
   - `docs/CIBERSEGURIDAD_CRIPTOGRAFIA.md`
   - `docs/MONETIZACION_CALIDAD.md`
   - `docs/GUION_DEMO_INNOVA2026.md`
3. Usa los **Prompts listos para copiar y pegar** de la Sección 3 en el panel **Studio** (Presentación, Infografía, Mapa Mental, Resumen en Video/Audio) y en el **Chat** de NotebookLM.

---

## 2. Dossier Maestro del Proyecto (Base de Conocimiento para NotebookLM)

### Propuesta de Valor
**AgroPasaporte VE** es una plataforma web full-stack de **trazabilidad criptográfica** y **pasaportes digitales QR** para el **Cacao Fino de Aroma** y **Café de Especialidad** de Venezuela. Transforma el empaque físico en una experiencia interactiva *"Del Grano a la Taza"* verificable en segundos desde cualquier celular, con identidad visual propia por finca y sello **CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE**.

### Pilares Alineados a la Rúbrica del Jurado (100%)
1. **Innovación (25%):**
   - **Criptografía y Ciberseguridad Anti-Falsificación:** Cada código QR no es una URL simple; incorpora una **huella digital SHA-256** de los datos agronómicos y una **firma digital HMAC-SHA256** verificada en servidor en tiempo constante (`crypto.timingSafeEqual`). Si alguien altera o clona un QR, el sistema dispara en vivo una **Alerta Roja de Seguridad**.
   - **Trazabilidad Dual (Origen Único 100% y Mezcla Multi-Origen / Blend):** Soporta tanto micro-lotes de una sola hacienda (100%) como *blends* de 2 o más fincas (ej. 60% Costa Patanemo + 40% Altura Mérida) con barra porcentual, logos individuales y aporte sensorial de cada origen.
   - **Experiencia Visual Apple-Style Scroll-Driven:** Anatomía interactiva fotorrealista de la **Mazorca de Cacao Criollo** y la **Ramita de Café de Altura** sincronizadas al scroll en GPU, junto con la identidad del **Tricolor Venezolano y sus 8 estrellas**.
2. **Impacto en la Ciudad y el País (25%):**
   - Nace desde **Puerto Cabello / Patanemo (Carabobo)** con el respaldo científico de la **UPTPC** y escala a regiones cafetaleras y cacaoteras de toda Venezuela (Mérida, Miranda, Sucre, Lara, Trujillo).
   - **Beneficios medibles:** Digitaliza la trazabilidad por lote en menos de 2 minutos, elimina registros en papel, conecta directamente al productor con compradores internacionales (correo comercial, web y redes sociales) y revaloriza el precio de exportación al demostrar origen georreferenciado y puntaje de cata.
3. **Viabilidad Técnica (20% — MVP 100% Funcional en Producción):**
   - Desplegado con costo inicial **\$0 (Free Tier)** sobre **Next.js 15 + TypeScript + Tailwind CSS + Turso (libSQL Edge) + Cloudflare R2 + NextAuth v5 (Google OAuth + Super Admin) + Vercel**.
   - **Geolocalización Satelital sin costo de API:** Mapa **Leaflet + Vista Satelital Esri + GPS del navegador**, que autocalcula **Altitud (`m.s.n.m.`)**, **Estado** y **Municipio/Sector** directamente desde el punto GPS de la finca (vía Open-Meteo Elevation + Nominatim OSM).
   - **Generador de Artes QR para Empaques:** Exporta en 1 clic **Etiqueta Oscura Premium**, **Etiqueta Kraft/Clara** (`PNG HD 1200×1540`), **QR Transparente** (`PNG 1200×1200`) y **Vector SVG** listos para imprenta de bolsas de café y barras de cacao.
4. **Potencial de Crecimiento y Autosustentabilidad (15%):**
   - Motor de monetización integrado en consola `SUPER_ADMIN` (100% CRUD): arranca **gratuito (Exonerado Innova 2026)** para adopción masiva y es activable en 1 clic hacia planes por lote, suscripciones o certificación **CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE**.
   - Cálculo automático en Bolívares (Bs.) conectado en tiempo real a la **Tasa Oficial BCV (`ve.dolarapi.com`)**.
   - Escalable a otros rubros agroexportables venezolanos (miel, cocuy/ron artesanal, frutas tropicales).
5. **Equipo y Respaldo Institucional (15%):**
   - Articulación tecnológica y científica entre la **Universidad Politécnica Territorial de Puerto Cabello (UPTPC)**, su **Unidad de Ciencia y Tecnología (CYT-UPTPC)**, el **MPPEU** y el **MinCyT**.

---

## 3. Prompts Listos para Copiar y Pegar en Google NotebookLM

### Prompt A — Generar la Presentación (Slide Deck en NotebookLM Studio)
> **Instrucción para personalizar Presentación (10 diapositivas, tono ejecutivo e inspirador):**
>
> Crea una presentación de impacto de **10 diapositivas** en español para el jurado de **Innova Venezuela 2026** sobre **AgroPasaporte VE — Del Grano a la Taza**.
> Estructura obligatoria alineada a la evaluación del jurado:
> 1. **Portada:** AgroPasaporte VE, subtítulo *"Trazabilidad Criptográfica Del Grano a la Taza"*, identidad Tricolor Venezolano (8 estrellas) y logos MinCyT, MPPEU, UPTPC y CYT-UPTPC.
> 2. **El Problema:** Falsificación de origen, falta de trazabilidad exportable y desconexión entre fincas venezolanas y compradores internacionales.
> 3. **La Solución (Innovación 25%):** Pasaporte Digital QR con experiencia *Apple-style Scroll-Driven* para Cacao Fino de Aroma y Café de Especialidad.
> 4. **Tecnificación y Ciberseguridad:** Arquitectura **SHA-256 + Firma Digital HMAC-SHA256 + `timingSafeEqual`** que hace cada QR infalsificable y detecta alteraciones en tiempo real.
> 5. **Trazabilidad Dual:** Modo **Origen Único (100%)** y **Mezcla Multi-Origen / Blend** (ej. 60% Patanemo + 40% Mérida) con desglose porcentual y aporte sensorial.
> 6. **Georreferenciación Satelital Inteligente:** Mapa Satelital Esri + Leaflet + GPS que autocalcula Altitud (`m.s.n.m.`), Estado y Municipio, más Generador de Artes QR listos para empaques de café y cacao.
> 7. **Impacto en la Ciudad y el País (25%):** De Puerto Cabello/Patanemo (Carabobo) a toda Venezuela; valor agregado exportable y soberanía tecnológica.
> 8. **Viabilidad Técnica (20%):** MVP 100% operativo en producción a costo inicial \$0 (Next.js 15, Turso Edge, Cloudflare R2, Vercel, Google OAuth + Consola `SUPER_ADMIN` 100% CRUD).
> 9. **Sostenibilidad y Crecimiento (15%):** Modelo de monetización activable, conversión automática a Tasa Oficial BCV (`ve.dolarapi.com`) y consolidación del sello **CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE**.
> 10. **Equipo, Respaldo Institucional y Demo en Vivo (15%):** UPTPC, CYT-UPTPC, MPPEU, MinCyT y llamado a escanear el QR en vivo (`VE-CACAO-2026-001` y `VE-BLEND-2026-001`).
>
> Usa frases cortas, alto impacto visual, cifras claras y un estilo visual **gourmet-tecnológico** (fondo cacao/espresso oscuro `#120d0a`, acentos dorado ámbar `#F59E0B`, verde esmeralda `#10B981` y detalles del Tricolor Venezolano `#FFCC00`, `#003893`, `#CF142B`).

---

### Prompt B — Generar Infografía Resumen (NotebookLM Studio > Infografía)
> Crea una **infografía vertical de alto impacto** en español titulada **"AgroPasaporte VE: Del Grano a la Taza con Ciberseguridad HMAC-SHA256"**.
> Divide el flujo en 5 bloques visuales conectados:
> 1. **Finca Georreferenciada:** GPS satelital + cálculo automático de altitud (`m.s.n.m.`) + logo en Cloudflare R2.
> 2. **Beneficio y Origen:** Origen Único (100%) o Mezcla Multi-Origen / Blend (60/40) con fermentación, secado y cata.
> 3. **Criptografía Anti-Falsificación:** Hash **SHA-256** + Firma **HMAC-SHA256** + validación `timingSafeEqual`.
> 4. **Arte QR para Empaque:** Etiqueta lista para bolsas de café y barras de cacao (PNG HD / SVG transparente).
> 5. **Pasaporte Digital & Sello:** Escaneo en celular con animaciones *Scroll-Driven* y sello **CALIDAD INTERNACIONAL • CALIDAD AGROPASAPORTE-VE**.
> Paleta: tonos cacao oscuro, ámbar dorado, verde esmeralda y cinta del Tricolor Venezolano con 8 estrellas.

---

### Prompt C — Generar Mapa Mental Técnico y de Negocio (NotebookLM Studio > Mapa Mental)
> Genera un **Mapa Mental** estructurado en español que conecte los 5 ejes de **AgroPasaporte VE**:
> 1. **Ciberseguridad & Criptografía** (SHA-256, HMAC-SHA256, `timingSafeEqual`, detección de QR alterado).
> 2. **Experiencia de Usuario** (Apple-style Scroll-Driven, Anatomía de Cacao y Café, Origen Único vs Blend, Tricolor 8 estrellas).
> 3. **Herramientas del Productor** (Mapa Satelital Esri + GPS auto-altitud, Perfil Estratégico/Redes, Generador QR Empaques PNG/SVG).
> 4. **Gobernanza SUPER_ADMIN** (CRUD total, Auditoría CYT, Monetización activable, Tasa Oficial BCV `ve.dolarapi.com`).
> 5. **Impacto y Respaldo** (UPTPC, CYT-UPTPC, MPPEU, MinCyT, Sello CALIDAD AGROPASAPORTE-VE).

---

### Prompt D — Generar Guion de Video / Audio Overview (Pitch de 3 Minutos)
> Genera un guion de presentación oral (3 minutos exactos) en tono entusiasta, técnico y patriótico para defender **AgroPasaporte VE** ante el jurado de **Innova Venezuela 2026**.
> Incluye:
> - **Gancho inicial (20s):** El reto de demostrar al mundo que el cacao y café venezolano son genuinos.
> - **Diferenciador de Ciberseguridad (40s):** Explicar de forma sencilla cómo la firma criptográfica **HMAC-SHA256** y la huella **SHA-256** impiden clonar o alterar un pasaporte QR.
> - **Momento Demo en Vivo (60s):** Invitar al jurado a escanear el QR del empaque, ver el sello verde verificado, el mapa satelital de la finca y el desglose 60/40 del Blend.
> - **Modelo Autosustentable (30s):** Monetización futura con tasa BCV y sello **CALIDAD AGROPASAPORTE-VE**.
> - **Cierre Institucional (30s):** Respaldo UPTPC, CYT-UPTPC, MPPEU y MinCyT.

---

## 4. Inventario de Material Gráfico Disponible en el Repositorio
Usa estos archivos reales del proyecto dentro de las diapositivas y piezas gráficas:
- **Logo principal:** `public/img/logo.png` (y favicon `public/img/favicon.svg`).
- **Activos botánicos fotorrealistas transparentes:**
  - `public/img/cacao-mazorca.webp` (Mazorca de Cacao Criollo seccionada con 5 partes anatómicas).
  - `public/img/cafe-ramita.webp` (Ramita de Café con cereza seccionada y granos tostados).
- **Logos institucionales obligatorios para portada y cierre:**
  - `public/img/mincyt.png` (MinCyT)
  - `public/img/mppeu.png` (MPPEU)
  - `public/img/logo_universidad.png` (UPTPC)
  - `public/img/cyt.png` (CYT-UPTPC)
- **Capturas recomendadas del sistema en vivo para insertar en las láminas:**
  1. Landing Page `/` mostrando el Tricolor con 8 estrellas y el escenario *Apple-style* de la Mazorca de Cacao y Ramita de Café.
  2. Modal **Generador de Etiquetas QR** con la firma `HMAC-SHA256` y la etiqueta oscura/kraft de empaque.
  3. Pasaporte verificado `/p/VE-BLEND-2026-001?sig=...` mostrando el sello verde **`FIRMA CRIPTOGRÁFICA VERIFICADA • HMAC-SHA256`**, la barra **60% / 40%** y el mapa satelital Esri.
  4. Contraste de ciberseguridad: captura de `/p/VE-CACAO-2026-001?sig=alterado` mostrando la **Alerta Roja Anti-Falsificación**.
  5. Panel `SUPER_ADMIN` mostrando la pestaña **Monetización & Calidad** con la Tasa Oficial BCV en vivo.
