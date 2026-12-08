'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export function VisitTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastSentRef = useRef<string>('');

  useEffect(() => {
    if (!pathname) return;

    const sig = searchParams.get('sig');
    const channelParam = searchParams.get('channel')?.toLowerCase();
    const canal =
      channelParam === 'nfc'
        ? 'NFC'
        : sig || channelParam === 'qr'
          ? 'QR'
          : pathname === '/login'
            ? 'LOGIN'
            : 'WEB';

    const loteMatch = pathname.match(/^\/p\/([^/]+)/);
    const codigoLote = loteMatch ? decodeURIComponent(loteMatch[1]) : null;
    const visitKey = `${pathname}|${canal}|${codigoLote || ''}`;

    if (lastSentRef.current === visitKey) return;
    lastSentRef.current = visitKey;

    fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ruta: pathname,
        canal,
        codigoLote,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname, searchParams]);

  return null;
}
