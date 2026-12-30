'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';
import { isConfigured } from '@/lib/supabase/config';
import { onboardingSchema } from '@/lib/validations';
import { z } from 'zod';
export async function authenticate(input: unknown) {
  if (!isConfigured())
    return {
      error: 'Set your Supabase environment variables to use accounts. The demo needs no account.',
    };
  const parsed = z
    .object({
      email: z.email(),
      password: z.string().min(12).max(128),
      mode: z.enum(['sign-in', 'register']),
    })
    .safeParse(input);
  if (!parsed.success)
    return { error: 'Enter a valid email and password of at least 12 characters.' };
  const db = await serverClient();
  const { email, password, mode } = parsed.data;
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL || (await headers()).get('origin') || 'http://localhost:3000';
  if (mode === 'register') {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${origin}/auth/callback` },
    });
    if (error) return { error: error.message };
    if (!data.session)
      return { message: 'Check your email to confirm your account, then sign in.' };
  } else {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) return { error: 'Email or password is incorrect.' };
  }
  redirect('/dashboard');
}
export async function finishOnboarding(input: unknown) {
  const v = onboardingSchema.safeParse(input);
  if (!v.success) return { error: v.error.issues[0].message };
  const db = await serverClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return { error: 'Please sign in again.' };
  const { error } = await db.rpc('complete_onboarding', { payload: v.data });
  if (error) return { error: error.message };
  redirect('/dashboard');
}
export async function signOut() {
  if (isConfigured()) {
    const db = await serverClient();
    await db.auth.signOut();
  }
  redirect('/');
}
