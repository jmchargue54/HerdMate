'use client';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { authenticate, finishOnboarding } from '@/app/auth/actions';
import { authSchema, onboardingSchema } from '@/lib/validations';
import { Field } from './forms';
import { Button } from './ui/button';
export function AuthForm({ configured }: { configured: boolean }) {
  const [mode, setMode] = useState<'sign-in' | 'register'>('sign-in'),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof authSchema>>({ resolver: zodResolver(authSchema) });
  return (
    <div className="auth-card">
      <span className="eyebrow">YOUR NEXT SEASON STARTS HERE</span>
      <h1>{mode === 'sign-in' ? 'Welcome back.' : 'Make room to grow.'}</h1>
      <p className="muted mb-6">One place for your herd and your show season.</p>
      {!configured && (
        <p className="insight-warning">
          Accounts need Supabase configuration. You can explore the demo now.
        </p>
      )}
      <form
        className="form-stack"
        onSubmit={handleSubmit(async (v) => {
          setError('');
          setMessage('');
          const result = await authenticate({ ...v, mode });
          if (result?.error) setError(result.error);
          if (result?.message) setMessage(result.message);
        })}
      >
        <Field label="Email address" error={errors.email?.message}>
          <input type="email" autoComplete="email" {...register('email')} required />
        </Field>
        <Field label="Password (12+ characters)" error={errors.password?.message}>
          <input
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            {...register('password')}
            required
            minLength={12}
          />
        </Field>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="form-success">
            {message}
          </p>
        )}
        <Button disabled={isSubmitting || !configured} type="submit">
          {isSubmitting ? 'One moment…' : mode === 'register' ? 'Create account' : 'Sign in'}
        </Button>
      </form>
      <button
        className="text-link mt-5"
        onClick={() => {
          setMode(mode === 'sign-in' ? 'register' : 'sign-in');
          setError('');
          setMessage('');
        }}
      >
        {mode === 'sign-in' ? 'New here? Create an account' : 'Already registered? Sign in'}
      </button>
      <Link className="text-link mt-3" href="/dashboard">
        {configured ? 'Back to workspace' : 'Explore the demo'} →
      </Link>
    </div>
  );
}
export function OnboardingForm() {
  const [error, setError] = useState('');
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof onboardingSchema>, unknown, z.output<typeof onboardingSchema>>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      display_name: '',
      role: 'breeder',
      farm_name: '',
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });
  const role = useWatch({ control, name: 'role' });
  return (
    <div className="auth-card">
      <span className="eyebrow">LET’S GET ACQUAINTED</span>
      <h1>A home for your records.</h1>
      <form
        className="form-stack mt-6"
        onSubmit={handleSubmit(async (v) => {
          const r = await finishOnboarding(v);
          if (r?.error) setError(r.error);
        })}
      >
        <Field label="Your name" error={errors.display_name?.message}>
          <input required {...register('display_name')} />
        </Field>
        <Field label="I’m here as a">
          <select {...register('role')}>
            <option value="breeder">Breeder</option>
            <option value="exhibitor">Exhibitor</option>
          </select>
        </Field>
        {role === 'breeder' && (
          <Field label="Farm or operation name" error={errors.farm_name?.message}>
            <input required {...register('farm_name')} />
          </Field>
        )}
        <Field label="Time zone" error={errors.time_zone?.message}>
          <input {...register('time_zone')} />
        </Field>
        {role === 'exhibitor' && (
          <p className="muted text-sm">
            After setup, your breeder can assign animals using your account email.
          </p>
        )}
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" {...register('adult')} required />
          <span>
            I’m 18 or older. This initial pilot is for adults while guardian controls are developed.
          </span>
        </label>
        {errors.adult && (
          <p className="field-error">Adult confirmation is required for this pilot.</p>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Setting up…' : 'Create my workspace'}
        </Button>
      </form>
    </div>
  );
}
