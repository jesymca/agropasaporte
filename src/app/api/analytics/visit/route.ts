import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { recordVisit } from '@/lib/visit-logger';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    let body: { ruta?: string; canal?: string; codigoLote?: string | null } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    let usuarioId: string | null = null;
    let usuarioEmail: string | null = null;
    let usuarioRol = 'VISITANTE';

    try {
      const session = await auth();
      if (session?.user) {
        const u = session.user as { id?: string; email?: string | null; role?: string };
        usuarioId = u.id || null;
        usuarioEmail = u.email || null;
        usuarioRol = u.role || 'PRODUCER';
      }
    } catch {
      // Continuar como visitante anónimo si no hay sesión válida
    }

    const ruta = typeof body.ruta === 'string' && body.ruta.startsWith('/') ? body.ruta : '/';
    const canal = typeof body.canal === 'string' ? body.canal : 'WEB';
    const codigoLote = typeof body.codigoLote === 'string' ? body.codigoLote : null;

    await recordVisit({
      headers: request.headers,
      ruta,
      metodo: 'GET',
      canal,
      codigoLote,
      usuarioId,
      usuarioEmail,
      usuarioRol,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
