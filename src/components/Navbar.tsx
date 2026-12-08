import React from 'react';
import Link from 'next/link';
import { auth, signOut } from '@/auth';
import { ShieldCheck, LayoutDashboard, LogIn, LogOut, QrCode, Cpu } from 'lucide-react';

export async function Navbar() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-800/80 bg-[#0c0806]/90 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-white/95 p-1 flex items-center justify-center shadow shrink-0">
            <img src="/img/logo.png" alt="AgroPasaporte VE" className="w-full h-full object-contain" />
          </div>
          <div className="leading-tight truncate">
            <span className="font-extrabold text-sm sm:text-base text-white tracking-tight block truncate">
              AgroPasaporte <span className="text-amber-400">VE</span>
            </span>
            <span className="text-[10px] text-stone-400 hidden sm:block">
              Trazabilidad Del Grano a la Taza
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
          <Link
            href="/tecnologia"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-violet-300 hover:text-violet-200 hover:bg-violet-500/15 transition"
          >
            <Cpu className="w-3.5 h-3.5" />
            PQC • IoT • EUDR
          </Link>
          <Link
            href="/p/VE-CACAO-2026-001"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-300 hover:text-amber-300 hover:bg-stone-800/70 transition"
          >
            <QrCode className="w-3.5 h-3.5" />
            Demo QR
          </Link>

          {session?.user ? (
            <>
              <Link
                href={role === 'SUPER_ADMIN' ? '/dashboard/admin' : '/dashboard'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-stone-950 hover:bg-amber-400 transition"
              >
                {role === 'SUPER_ADMIN' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Super Admin</span>
                    <span className="sm:hidden">Admin</span>
                  </>
                ) : (
                  <>
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Mi Panel</span>
                  </>
                )}
              </Link>
              <form
                action={async () => {
                  'use server';
                  await signOut({ redirectTo: '/' });
                }}
              >
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-stone-700 text-stone-300 hover:text-white hover:bg-stone-800 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 text-stone-950 hover:bg-amber-400 transition shadow-lg shadow-amber-500/20"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Ingresar</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
