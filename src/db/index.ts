import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

const rawUrl = process.env.TURSO_DATABASE_URL?.trim();
const isPlaceholderUrl =
  !rawUrl ||
  rawUrl.includes('tuusuario') ||
  rawUrl.includes('ejemplo') ||
  rawUrl.includes('placeholder');

const databaseUrl = isPlaceholderUrl ? 'file:./local.db' : rawUrl;

export const libsqlClient = createClient({
  url: databaseUrl,
  authToken: isPlaceholderUrl ? undefined : process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(libsqlClient, { schema });
