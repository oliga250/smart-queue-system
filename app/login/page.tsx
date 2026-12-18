import { AuthPanel } from '@/components/auth/auth-panel';
import { LoginForm } from '@/components/auth/auth-forms';

export default function LoginPage() {
  return (
    <AuthPanel title="Welcome back" description="Sign in to manage your appointments and queue updates.">
      <LoginForm />
    </AuthPanel>
  );
}
