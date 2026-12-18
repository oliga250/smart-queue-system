import { AuthPanel } from '@/components/auth/auth-panel';
import { ResetPasswordForm } from '@/components/auth/auth-forms';

export default function ResetPasswordPage() {
  return (
    <AuthPanel title="Choose a new password" description="Use at least eight characters for your new password.">
      <ResetPasswordForm />
    </AuthPanel>
  );
}
