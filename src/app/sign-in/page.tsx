import Link from 'next/link';
import { Leaf } from 'lucide-react';
import { AuthForm } from '@/components/auth-form';
import { isConfigured } from '@/lib/supabase/config';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const p = await searchParams;
  return (
    <main id="main-content" className="auth-page">
      <Link className="brand mb-8" href="/">
        <span className="brand-mark">
          <Leaf />
        </span>
        HerdMate
      </Link>
      {p.error && (
        <p role="alert" className="form-error">
          The confirmation link could not be verified. Try signing in or request a fresh
          confirmation email through Supabase Auth.
        </p>
      )}
      <AuthForm configured={isConfigured()} />
    </main>
  );
}
