import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';
import { isConfigured } from '@/lib/supabase/config';
import { OnboardingForm } from '@/components/auth-form';
export default async function Page() {
  if (!isConfigured()) redirect('/dashboard');
  const db = await serverClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect('/sign-in');
  const { data } = await db.from('profiles').select('onboarded').eq('id', user.id).single();
  if (data?.onboarded) redirect('/dashboard');
  return (
    <main id="main-content" className="auth-page">
      <OnboardingForm />
    </main>
  );
}
