'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { loginAction, registerAction, forgotPasswordAction, resetPasswordAction, type AuthActionState } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';

const initialState: AuthActionState = {};

function Feedback({ state }: { state: AuthActionState }) {
  if (state.error) return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>;
  if (state.success) return <p role="status" className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-900">{state.success}</p>;
  return null;
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <div><Label htmlFor="email">Email address</Label><Input autoComplete="email" id="email" name="email" required type="email" /></div>
      <div><Label htmlFor="password">Password</Label><Input autoComplete="current-password" id="password" name="password" required type="password" /></div>
      <Feedback state={state} />
      <Button className="w-full" disabled={pending} type="submit">{pending ? 'Signing in…' : 'Sign in'}</Button>
      <div className="flex justify-between gap-4 text-sm">
        <Link className="font-medium text-teal-800 hover:underline" href="/forgot-password">Forgot password?</Link>
        <Link className="font-medium text-teal-800 hover:underline" href="/register">Create account</Link>
      </div>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <div><Label htmlFor="fullName">Full name</Label><Input autoComplete="name" id="fullName" name="fullName" required /></div>
      <div><Label htmlFor="phone">Phone number</Label><Input autoComplete="tel" id="phone" name="phone" required type="tel" /></div>
      <div><Label htmlFor="email">Email address</Label><Input autoComplete="email" id="email" name="email" required type="email" /></div>
      <div><Label htmlFor="password">Password</Label><Input autoComplete="new-password" id="password" minLength={8} name="password" required type="password" /></div>
      <p className="text-xs leading-5 text-zinc-500">New accounts are created as citizens. An administrator can change a role later.</p>
      <Feedback state={state} />
      <Button className="w-full" disabled={pending} type="submit">{pending ? 'Creating account…' : 'Create citizen account'}</Button>
      <p className="text-center text-sm text-zinc-600">Already registered? <Link className="font-medium text-teal-800 hover:underline" href="/login">Sign in</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <div><Label htmlFor="email">Email address</Label><Input autoComplete="email" id="email" name="email" required type="email" /></div>
      <Feedback state={state} />
      <Button className="w-full" disabled={pending} type="submit">{pending ? 'Sending…' : 'Send reset link'}</Button>
      <p className="text-center text-sm"><Link className="font-medium text-teal-800 hover:underline" href="/login">Back to sign in</Link></p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <div><Label htmlFor="password">New password</Label><Input autoComplete="new-password" id="password" minLength={8} name="password" required type="password" /></div>
      <div><Label htmlFor="confirmPassword">Confirm new password</Label><Input autoComplete="new-password" id="confirmPassword" minLength={8} name="confirmPassword" required type="password" /></div>
      <Feedback state={state} />
      <Button className="w-full" disabled={pending} type="submit">{pending ? 'Saving…' : 'Save new password'}</Button>
    </form>
  );
}
