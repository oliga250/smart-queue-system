import { AuthPanel } from '@/components/auth/auth-panel';
import { RegisterForm } from '@/components/auth/auth-forms';

export default function RegisterPage() {
  return (
    <AuthPanel title="Create your account" description="Register once to book and follow public service appointments.">
      <RegisterForm />
    </AuthPanel>
  );
}
