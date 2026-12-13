import { ArrowRight, Lock, Mail, ShieldCheck, Sparkles, Ticket, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    if (!EMAIL_REGEX.test(loginEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(loginEmail.trim(), loginPassword);
      showToast('Welcome back!', 'success');
      navigate('/');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleDemoFill = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    await performLogin(demoEmail, demoPassword);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-57px)] max-w-6xl items-center px-4 py-10 sm:px-6">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#141419] shadow-2xl lg:grid-cols-12">
        {/* Left Editorial Panel */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-zinc-800/80 bg-[#0F0F14] p-10">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-[#141419] px-3 py-1 text-xs font-medium text-zinc-300">
              <Sparkles className="h-3.5 w-3.5 text-[#FF5A36]" />
              Curated Live Experiences
            </span>
            <h2 className="mt-6 text-3xl font-bold tracking-tight text-white leading-tight">
              Your front-row pass to concerts, talks, &amp; live culture.
            </h2>
            <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
              Instant seat reservation with atomic inventory protection and zero-hassle cancellation
              anytime before doors open.
            </p>
          </div>

          <div className="space-y-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-400">
            <div className="flex items-center justify-between">
              <span>Instant Digital Pass</span>
              <span className="font-mono text-zinc-300">#BK-VERIFIED</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Free Cancellation</span>
              <span className="text-emerald-400 font-medium">Before Event Start</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10">
          <div className="mx-auto max-w-md">
            <div className="flex items-center gap-2.5 lg:hidden mb-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF5A36] text-white">
                <Ticket className="h-4 w-4" />
              </span>
              <span className="text-lg font-bold text-white">EventPass</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white">Sign in</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Access upcoming events and your digital passes.
            </p>

            {/* Tab Switcher */}
            <div className="mt-6 grid grid-cols-2 rounded-xl border border-zinc-800 bg-[#0B0B0F] p-1">
              <div className="rounded-lg bg-[#1C1C24] py-2 text-center text-sm font-semibold text-white border border-zinc-700/60">
                Sign In
              </div>
              <Link
                to="/register"
                className="rounded-lg py-2 text-center text-sm font-medium text-zinc-400 hover:text-white transition-colors"
              >
                Create Account
              </Link>
            </div>

            {/* One-Click Demo Autofill Pills */}
            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Quick Reviewer Sign-In
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDemoFill('user@incubyte.co', 'User@123')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-emerald-500/50 hover:bg-[#1C1C24] active:scale-95 transition-all cursor-pointer"
                >
                  <User className="h-3.5 w-3.5 text-emerald-400" />
                  Demo User
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDemoFill('admin@incubyte.co', 'Admin@123')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-amber-500/50 hover:bg-[#1C1C24] active:scale-95 transition-all cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                  Demo Admin
                </button>
              </div>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400">Email Address</label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-zinc-800 bg-[#0B0B0F] py-2.5 pl-10 pr-3 text-sm text-white placeholder-zinc-600 focus:border-[#FF5A36] focus:outline-none focus:ring-1 focus:ring-[#FF5A36]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Password</label>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-zinc-800 bg-[#0B0B0F] py-2.5 pl-10 pr-3 text-sm text-white placeholder-zinc-600 focus:border-[#FF5A36] focus:outline-none focus:ring-1 focus:ring-[#FF5A36]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5A36] py-2.5 text-sm font-semibold text-white hover:bg-[#FF6B4A] active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
              >
                <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
