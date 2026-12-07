# Guía Rápida de Despliegue en Vercel

## 1. Servicios Externos
1. **Turso (Base de Datos Edge):**
   - `turso db create agropasaporte-ve`
   - `turso db show agropasaporte-ve --url` -> `TURSO_DATABASE_URL`
   - `turso db tokens create agropasaporte-ve` -> `TURSO_AUTH_TOKEN`
2. **Cloudflare R2 (Logos y Fotos de Fincas):**
   - Bucket: `agropasaporte` (`R2_BUCKET_NAME="agropasaporte"`)
   - Endpoint S3 API: `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`
   - Token R2 API con permisos **Object Read & Write** (puede aplicar a todos los buckets de la cuenta o al bucket específico).
   - Activar **Public Development URL** (`R2_PUBLIC_URL`, ej. `https://pub-xxxx.r2.dev`) en *R2 > Bucket > Settings*.
   - Configurar **CORS** para `["http://localhost:3000", "https://*.vercel.app"]` con métodos `["GET", "PUT", "POST", "DELETE", "HEAD"]`, `AllowedHeaders: ["*"]` y `ExposeHeaders: ["ETag"]`.
3. **Google OAuth (Productores):**
   - URI de redirección: `https://tu-proyecto.vercel.app/api/auth/callback/google` y `http://localhost:3000/api/auth/callback/google`.

## 2. Sincronizar Esquema en Turso
```bash
npx drizzle-kit push
```

## 3. Variables de Entorno en Vercel
Copia el archivo `.env` generado en la raíz del proyecto e impórtalo en **Vercel > Project Settings > Environment Variables** (actualizando `AUTH_URL` a tu dominio real `https://tu-proyecto.vercel.app`).

## 4. Despliegue
```bash
git add .
git commit -m "feat: AgroPasaporte VE MVP completo"
git push origin main
```
Importa el repositorio en Vercel y haz clic en **Deploy**.
