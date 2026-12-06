import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

const rawUrl = process.env.TURSO_DATABASE_URL?.trim();
const isPlaceholderUrl =
  !rawUrl ||
  rawUrl.includes('tuusuario') ||
  rawUrl.includes('ejemplo') ||
  rawUrl.includes('placeholder');

const isVercel = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const fallbackDbUrl = isVercel ? 'file:/tmp/agropasaporte.db' : 'file:./local.db';
const databaseUrl = isPlaceholderUrl ? fallbackDbUrl : rawUrl;

export const libsqlClient = createClient({
  url: databaseUrl,
  authToken: isPlaceholderUrl ? undefined : process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(libsqlClient, { schema });
