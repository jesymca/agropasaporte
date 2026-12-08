import React from 'react';
import { Navbar } from '@/components/Navbar';
import { InstitutionalFooter } from '@/components/InstitutionalFooter';
import { TechObservatoryClient } from '@/components/TechObservatoryClient';
import { getInstitutionalPqcPublicBundle } from '@/lib/crypto-passport';

export const dynamic = 'force-dynamic';

export default function TecnologiaPage() {
  const bundle = getInstitutionalPqcPublicBundle(
    process.env.NEXT_PUBLIC_APP_URL || 'https://agropasaporte.vercel.app'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0806] text-stone-100">
      <Navbar />
      <main className="flex-1">
        <TechObservatoryClient pqcBundle={bundle} />
      </main>
      <InstitutionalFooter />
    </div>
  );
}
