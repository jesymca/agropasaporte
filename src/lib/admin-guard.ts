import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export async function requireSuperAdmin() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || role !== 'SUPER_ADMIN') {
    return {
      ok: false as const,
      response: NextResponse.json({ error: 'Acceso exclusivo para SUPER_ADMIN.' }, { status: 403 }),
    };
  }
  return { ok: true as const, session };
}
