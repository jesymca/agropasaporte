import { userAgentFromString } from 'next/server';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { bitacoraVisitas } from '@/db/schema';
import { and, desc, eq, gte } from 'drizzle-orm';
import { hashSha3_512 } from '@/lib/crypto-passport';

export interface ClientIpInfo {
  ipAddress: string;
  ipSource: string;
  pais: string | null;
  region: string | null;
  ciudad: string | null;
  referer: string | null;
  userAgent: string | null;
  dispositivo: string;
  navegador: string;
  sistemaOperativo: string;
}

function normalizeIp(raw?: string | null): string | null {
  if (!raw) return null;
  let val = raw.trim().replace(/^["']|["']$/g, '');
  if (!val) return null;

  // Quitar corchetes IPv6 "[::1]:port" o puerto IPv4 "1.2.3.4:5678"
  if (val.startsWith('[')) {
    const endBracket = val.indexOf(']');
    if (endBracket !== -1) val = val.slice(1, endBracket);
  } else if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(val)) {
    val = val.split(':')[0];
  }

  if (val.startsWith('::ffff:')) {
    val = val.slice(7);
  }
  if (val === '::1') {
    val = '127.0.0.1';
  }

  if (val.length > 64 || !/^[0-9a-fA-F.:]+$/.test(val)) {
    return null;
  }
  return val;
}

function safeDecode(val?: string | null): string | null {
  if (!val) return null;
  try {
    return decodeURIComponent(val).trim() || null;
  } catch {
    return val.trim() || null;
  }
}

export function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === '127.0.0.1' || ip === '::1' || ip === '0.0.0.0') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.toLowerCase().startsWith('fc') || ip.toLowerCase().startsWith('fd') || ip.toLowerCase().startsWith('fe80:')) {
    return true;
  }
  return false;
}

export function extractClientIpInfo(hdrs: Headers): ClientIpInfo {
  const candidates: Array<{ header: string; value: string | null }> = [
    { header: 'cf-connecting-ip', value: hdrs.get('cf-connecting-ip') },
    { header: 'true-client-ip', value: hdrs.get('true-client-ip') },
    { header: 'x-real-ip', value: hdrs.get('x-real-ip') },
    { header: 'x-vercel-forwarded-for', value: hdrs.get('x-vercel-forwarded-for') },
    {
      header: 'x-forwarded-for',
      value: hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
    },
  ];

  // Soporte RFC 7239 Forwarded: for=...
  const forwarded = hdrs.get('forwarded');
  if (forwarded) {
    const match = forwarded.match(/for=([^;,\s]+)/i);
    if (match?.[1]) {
      candidates.push({ header: 'forwarded', value: match[1] });
    }
  }

  let ipAddress = '127.0.0.1';
  let ipSource = 'local-fallback';
  for (const c of candidates) {
    const normalized = normalizeIp(c.value);
    if (normalized) {
      ipAddress = normalized;
      ipSource = c.header;
      break;
    }
  }

  const uaRaw = hdrs.get('user-agent') || null;
  const parsedUa = userAgentFromString(uaRaw || undefined);

  const dispositivo = parsedUa.isBot
    ? 'Bot / Escáner'
    : parsedUa.device?.type === 'mobile'
      ? 'Móvil'
      : parsedUa.device?.type === 'tablet'
        ? 'Tablet'
        : 'Escritorio';

  const navegador = parsedUa.browser?.name
    ? `${parsedUa.browser.name}${parsedUa.browser.version ? ` ${parsedUa.browser.version.split('.')[0]}` : ''}`
    : parsedUa.isBot
      ? 'Bot / CLI'
      : 'Desconocido';

  const sistemaOperativo = parsedUa.os?.name
    ? `${parsedUa.os.name}${parsedUa.os.version ? ` ${parsedUa.os.version}` : ''}`
    : 'Desconocido';

  const pais =
    safeDecode(hdrs.get('x-vercel-ip-country')) ||
    safeDecode(hdrs.get('cf-ipcountry')) ||
    (isPrivateOrLocalIp(ipAddress) ? 'LOCAL' : null);
  const region = safeDecode(hdrs.get('x-vercel-ip-country-region'));
  const ciudad =
    safeDecode(hdrs.get('x-vercel-ip-city')) ||
    (isPrivateOrLocalIp(ipAddress) ? 'Localhost' : null);

  return {
    ipAddress,
    ipSource,
    pais,
    region,
    ciudad,
    referer: hdrs.get('referer')?.slice(0, 300) || null,
    userAgent: uaRaw?.slice(0, 300) || null,
    dispositivo,
    navegador,
    sistemaOperativo,
  };
}

export async function recordVisit(params: {
  headers: Headers;
  ruta: string;
  metodo?: string;
  canal?: string;
  codigoLote?: string | null;
  usuarioId?: string | null;
  usuarioEmail?: string | null;
  usuarioRol?: string | null;
}) {
  await ensureDatabaseReady();

  const info = extractClientIpInfo(params.headers);
  const cleanRuta = (params.ruta || '/').slice(0, 240);
  const canal = (params.canal || 'WEB').toUpperCase().slice(0, 24);
  const metodo = (params.metodo || 'GET').toUpperCase().slice(0, 12);
  const codigoLote = params.codigoLote?.trim().slice(0, 80) || null;
  const usuarioRol = params.usuarioRol || 'VISITANTE';

  // Deduplicación de 12 segundos para misma IP + ruta (evita duplicados SSR + cliente o StrictMode)
  const cutoff = new Date(Date.now() - 12000);
  const recent = await db
    .select()
    .from(bitacoraVisitas)
    .where(
      and(
        eq(bitacoraVisitas.ipAddress, info.ipAddress),
        eq(bitacoraVisitas.ruta, cleanRuta),
        gte(bitacoraVisitas.createdAt, cutoff)
      )
    )
    .orderBy(desc(bitacoraVisitas.createdAt))
    .limit(1);

  if (recent.length > 0) {
    const existing = recent[0];
    if (
      params.usuarioEmail &&
      (!existing.usuarioEmail || existing.usuarioRol === 'VISITANTE')
    ) {
      await db
        .update(bitacoraVisitas)
        .set({
          usuarioId: params.usuarioId || null,
          usuarioEmail: params.usuarioEmail,
          usuarioRol,
          canal: existing.canal === 'WEB' && canal !== 'WEB' ? canal : existing.canal,
        })
        .where(eq(bitacoraVisitas.id, existing.id));
    }
    return existing;
  }

  const now = new Date();
  const id = crypto.randomUUID();
  const sha3Hash = hashSha3_512(
    `${id}|${info.ipAddress}|${cleanRuta}|${canal}|${params.usuarioEmail || 'anon'}|${now.toISOString()}`
  );

  await db.insert(bitacoraVisitas).values({
    id,
    ipAddress: info.ipAddress,
    ipSource: info.ipSource,
    ruta: cleanRuta,
    metodo,
    canal,
    codigoLote,
    pais: info.pais,
    region: info.region,
    ciudad: info.ciudad,
    referer: info.referer,
    userAgent: info.userAgent,
    dispositivo: info.dispositivo,
    navegador: info.navegador,
    sistemaOperativo: info.sistemaOperativo,
    usuarioId: params.usuarioId || null,
    usuarioEmail: params.usuarioEmail || null,
    usuarioRol,
    sha3Hash,
    createdAt: now,
  });

  return { id, ipAddress: info.ipAddress };
}
