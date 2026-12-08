import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { VisitTracker } from '@/components/VisitTracker';

export const metadata: Metadata = {
  title: 'AgroPasaporte VE — Trazabilidad Del Grano a la Taza',
  description:
    'Plataforma de trazabilidad digital y certificación internacional para Cacao Fino de Aroma y Café de Especialidad de Venezuela. Innova Venezuela 2026.',
  icons: {
    icon: '/img/favicon.svg',
    apple: '/img/logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[#0c0806] text-stone-100 antialiased selection:bg-amber-500 selection:text-stone-950">
        <ToastProvider>
          <Suspense fallback={null}>
            <VisitTracker />
          </Suspense>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
