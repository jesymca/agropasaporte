import React from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { Navbar } from '@/components/Navbar';
import { InstitutionalFooter } from '@/components/InstitutionalFooter';
import { ProducerDashboardClient } from '@/components/ProducerDashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }
  const role = (session.user as { role?: string }).role;
  if (role === 'SUPER_ADMIN') {
    redirect('/dashboard/admin');
  }

  const params = await searchParams;

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0806] text-stone-100">
      <Navbar />
      <main className="flex-1">
        <ProducerDashboardClient initialTab={params.tab} />
      </main>
      <InstitutionalFooter />
    </div>
  );
}
