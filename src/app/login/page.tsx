'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Sprout, Mail, ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/ToastProvider';
import { InstitutionalFooter } from '@/components/InstitutionalFooter';

export default function LoginPage() {
  const [tab, setTab] = useState<'producer' | 'admin'>('producer');
  const [loading, setLoading] = useState(false);

  // Producer email access
  const [producerEmail, setProducerEmail] = useState('');
  const [producerName, setProducerName] = useState('');

  // Super Admin credentials
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');

  const router = useRouter();
  const { showToast } = useToast();

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signIn('google', { callbackUrl: '/dashboard' });
    } catch {
      showToast('No se pudo iniciar sesión con Google.', 'error');
      setLoading(false);
    }
  };

  const handleProducerEmailLogin = async (e: React.FormEvent, overrideEmail?: string) => {
    e.preventDefault();
    const email = (overrideEmail || producerEmail).trim();
    if (!email || !email.includes('@')) {
      showToast('Ingresa un correo electrónico válido.', 'warning');
      return;
    }

    setLoading(true);
    const res = await signIn('producer-access', {
      email,
      name: producerName.trim() || undefined,
      redirect: false,
    });

    if (res?.error) {
      showToast('No se pudo acceder con ese correo. Verifica si la cuenta está activa.', 'error');
      setLoading(false);
      return;
    }

    showToast('Bienvenido al panel de productor.', 'success');
    router.push('/dashboard');
    router.refresh();
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUser.trim() || !adminPass.trim()) {
      showToast('Ingresa usuario y contraseña institucional.', 'warning');
      return;
    }

    setLoading(true);
    const res = await signIn('super-admin', {
      username: adminUser.trim(),
      password: adminPass,
      redirect: false,
    });

    if (res?.error) {
      showToast('Credenciales institucionales incorrectas.', 'error');
      setLoading(false);
      return;
    }

    showToast('Sesión SUPER_ADMIN iniciada correctamente.', 'success');
    router.push('/dashboard/admin');
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0806] text-stone-100">
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-stone-400 hover:text-amber-300 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al inicio
        </Link>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-stone-800 bg-stone-900/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-white p-1.5 shadow-lg flex items-center justify-center">
              <img src="/img/logo.png" alt="AgroPasaporte VE" className="w-full h-full object-contain" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">AgroPasaporte VE</h1>
            <p className="text-xs text-stone-400">
              Acceso de Productores Exportadores y Ente Rector Institucional
            </p>
          </div>

          {/* Selector de Rol */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-stone-950 border border-stone-800">
            <button
              type="button"
              onClick={() => setTab('producer')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition ${
                tab === 'producer'
                  ? 'bg-amber-500 text-stone-950 shadow'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              <Sprout className="w-4 h-4" />
              Productor
            </button>
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition ${
                tab === 'admin'
                  ? 'bg-emerald-500 text-stone-950 shadow'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Super Admin
            </button>
          </div>

          {tab === 'producer' ? (
            <div className="space-y-5">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-white hover:bg-stone-100 text-stone-900 font-bold text-sm shadow transition disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                Continuar con Google
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-stone-800" />
                <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-stone-500">
                  o acceso directo por correo
                </span>
                <div className="flex-grow border-t border-stone-800" />
              </div>

              <form onSubmit={(e) => handleProducerEmailLogin(e)} className="space-y-3">
                <div>
                  <label htmlFor="producer-email" className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Correo electrónico
                  </label>
                  <div className="relative flex items-center">
                    <Mail className="w-4 h-4 text-stone-500 absolute left-3.5 pointer-events-none" />
                    <input
                      id="producer-email"
                      type="email"
                      value={producerEmail}
                      onChange={(e) => setProducerEmail(e.target.value)}
                      placeholder="tu@finca.ve"
                      className="w-full rounded-xl bg-stone-950 border border-stone-700 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="producer-name" className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Nombre o Finca (opcional si ya tienes cuenta)
                  </label>
                  <input
                    id="producer-name"
                    type="text"
                    value={producerName}
                    onChange={(e) => setProducerName(e.target.value)}
                    placeholder="Hacienda Valle Verde"
                    className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Ingresar como Productor
                </button>
              </form>

              <button
                type="button"
                disabled={loading}
                onClick={(e) => handleProducerEmailLogin(e, 'productor@cacaomontana.ve')}
                className="w-full py-2 px-3 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Probar Demo Productor (productor@cacaomontana.ve)
              </button>
            </div>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200">
                Acceso exclusivo para el Ente Rector Institucional (<strong>SUPER_ADMIN</strong>).
              </div>

              <div>
                <label htmlFor="admin-user" className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Usuario Institucional
                </label>
                <input
                  id="admin-user"
                  type="text"
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  placeholder="CIENCIA_TECNOLOGIA"
                  autoComplete="username"
                  className="w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                />
              </div>

              <PasswordInput
                id="admin-pass"
                label="Contraseña Institucional"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="••••••••••"
                autoComplete="current-password"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Acceder como Super Admin
              </button>
            </form>
          )}
        </div>
      </main>

      <InstitutionalFooter />
    </div>
  );
}
