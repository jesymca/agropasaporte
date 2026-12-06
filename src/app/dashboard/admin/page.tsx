import React from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { Navbar } from '@/components/Navbar';
import { InstitutionalFooter } from '@/components/InstitutionalFooter';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session?.user || role !== 'SUPER_ADMIN') {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0806] text-stone-100">
      <Navbar />
      <main className="flex-1">
        <AdminDashboardClient />
      </main>
      <InstitutionalFooter />
    </div>
  );
}
