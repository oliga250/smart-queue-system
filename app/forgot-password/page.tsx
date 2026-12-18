import { AuthPanel } from '@/components/auth/auth-panel';
import { ForgotPasswordForm } from '@/components/auth/auth-forms';

export default function ForgotPasswordPage() {
  return (
    <AuthPanel title="Reset your password" description="Enter your account email and we will send a secure reset link if it is registered.">
      <ForgotPasswordForm />
    </AuthPanel>
  );
}
