import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { GlassCard } from '@/components/glass/GlassCard';
import { Button } from '@/components/ui/Button';
import { PondRipple } from '@/components/effects';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/app/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [magicMode, setMagicMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginSuccessRipple, setLoginSuccessRipple] = useState(false);
  const [loginCrack, setLoginCrack] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoginCrack(false);

    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg('Supabase is not configured. Check .env.local.');
      return;
    }

    setSubmitting(true);
    try {
      if (magicMode) {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: `${window.location.origin}/app/dashboard` },
        });
        if (error) throw error;
        setLoginSuccessRipple(true);
        toast.success('Magic link sent! Check your email.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setLoginSuccessRipple(true);
        toast.success('Signed in');
        window.setTimeout(() => navigate(from, { replace: true }), 420);
      }
    } catch (err) {
      setLoginCrack(true);
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed');
      window.setTimeout(() => setLoginCrack(false), 900);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center p-4">
      <div aria-hidden="true" className="aurora-bg" />
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <GlassCard strong refract className="relative w-full max-w-md overflow-hidden p-6 sm:p-8">
        <PondRipple active={loginSuccessRipple} color="var(--success)" />

        {/* Subtle crack overlay on failed login */}
        {loginCrack && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-30 h-full w-full"
          >
            <path
              d="M50 0 L44 26 L58 42 L46 68 L55 100 M44 26 L22 36 M58 42 L82 48"
              fill="none"
              stroke="var(--danger)"
              strokeWidth="0.7"
              opacity="0.75"
            />
          </svg>
        )}

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary font-display text-sm font-bold text-primary-foreground">
            LG
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-text">LedgerGlass</h1>
            <p className="text-xs text-text-muted">Team Expense &amp; Debt Management</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-text-muted">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-muted" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@team.com"
                className="w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-3 text-base text-text placeholder:text-text-faint focus:border-ring focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          {!magicMode && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-medium text-text-muted">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-accent hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-muted" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-3 text-base text-text placeholder:text-text-faint focus:border-ring focus:outline-none sm:text-sm"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              {errorMsg}
            </p>
          )}

          <Button type="submit" variant="primary" disabled={submitting} className="w-full">
            {submitting ? 'Signing in...' : magicMode ? 'Send Magic Link' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs">
          <button
            type="button"
            onClick={() => setMagicMode((v) => !v)}
            className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {magicMode ? 'Use password instead' : 'Sign in with magic link'}
          </button>
          {import.meta.env.DEV && (
            <Link to="/design-lab" className="text-text-muted hover:text-text">
              Design Lab →
            </Link>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
