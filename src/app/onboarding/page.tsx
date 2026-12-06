import { redirect } from 'next/navigation';
import { auth } from '@/auth';

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }
  const role = (session.user as { role?: string }).role;
  if (role === 'SUPER_ADMIN') {
    redirect('/dashboard/admin');
  }
  redirect('/dashboard?tab=empresas');
}
