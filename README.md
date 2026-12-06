# AgroPasaporte VE — Del Grano a la Taza

Plataforma web de trazabilidad digital para lotes de **cacao y café de especialidad** en Venezuela, diseñada para el evento **Innova Venezuela 2026** (eje **AgroTech**). Cada lote genera un código QR verificable que abre un pasaporte digital interactivo con *scroll-driven animations* mostrando el origen, altitud, proceso de fermentación y secado, perfil sensorial y la identidad visual de la finca o empresa productora.

## Propuesta de valor
- **Verificación inmediata por QR:** Al escanear el código del empaque, compradores, aliados y evaluadores acceden a la ficha completa del lote sin fricciones.
- **Identidad por productor:** Cada finca, cooperativa o marca puede registrar su perfil y subir su logotipo de marca o finca a **Cloudflare R2** para mostrarlo directamente en el pasaporte.
- **Narrativa visual interactiva:** Recorrido vertical con *scroll-driven animations* (mazorcas de cacao, granos de café y etapas del beneficio) pensado para demostraciones en vivo.
- **Acceso diferenciado:** Inicio de sesión con **Google** para productores/proveedores y rol **SUPER_ADMIN** (`CIENCIA_TECNOLOGIA`) para administración y supervisión del sistema.

## Stack tecnológico
- **Frontend:** Next.js / React + TypeScript + CSS Scroll-Driven Animations (`scroll()` / `view()`) y Framer Motion
- **Base de datos:** Turso (`libSQL` / SQLite)
- **Almacenamiento de objetos:** Cloudflare R2 (logotipos de fincas y marcas)
- **Autenticación:** Google OAuth + sesión administrativa (`SUPER_ADMIN`)
- **Despliegue:** Vercel

## Estructura del proyecto
- `src/app/` — Rutas principales, vista pública del pasaporte por código de lote (`/p/[codigoLote]`), autenticación y panel de gestión.
- `src/components/` — Componentes visuales, vectores botánicos (*cacao* y *café*), tarjetas de trazabilidad y generador de QR.
- `src/lib/` o `server/` — Conexión a Turso, subida/gestión de archivos en Cloudflare R2 y lógica de validación de lotes.

## Flujo básico de uso
1. **Acceso:** El productor inicia sesión con Google (o el `SUPER_ADMIN` accede a su panel de control).
2. **Registro de proveedor y lote:** Se registra la información de la finca/empresa, se sube el logotipo a Cloudflare R2 y se cargan los datos de origen, fermentación, secado y cata/perfil sensorial.
3. **Generación de QR y consulta:** Se emite el enlace y código QR del lote; al escanearlo, se despliega el pasaporte digital del producto.

## Licencia
Este proyecto se distribuye bajo licencia **GNU GPL v3.0**. Asegúrate de no incluir archivos sensibles ni credenciales reales (`.env`, claves API o secretos) en el control de versiones.
