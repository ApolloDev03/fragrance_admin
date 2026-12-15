import type { Metadata } from 'next';
import Logo from '@/components/Logo';
import LoginForm from '@/components/LoginForm';

export const metadata: Metadata = { title: 'Log in — F&G Admin Panel' };

export default function LoginPage() {
  return (
    <main
      className="min-h-screen flex items-center justify-center p-6 relative bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: 'url(/login-bg-image.png)' }}
    >
      <div className="w-full max-w-[380px] flex flex-col items-center gap-7">
        <Logo width={130} />

        <div className="w-full bg-white/95 backdrop-blur-[10px] border border-[rgba(234,224,196,0.5)] rounded-2xl p-8 shadow-modal">
          <h1 className="text-xl mb-1">Sign in</h1>
          <p className="mt-0 mb-6 text-[13px] text-ink-400">Enter your credentials to access the admin panel</p>
          <LoginForm />
        </div>

        <p className="text-xs text-ink-400 m-0">Demo credentials: admin@admin.com / admin</p>
      </div>
    </main>
  );
}
