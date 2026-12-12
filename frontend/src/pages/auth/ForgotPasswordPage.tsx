import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { GlassCard } from '@/components/glass/GlassCard';
import { Button } from '@/components/ui/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      toast.error('Supabase is not configured');
      return;
    }
    setSending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
    toast.success('Reset link sent if that email is registered.');
  };

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center p-4">
      <div aria-hidden="true" className="aurora-bg" />
      <GlassCard strong className="w-full max-w-md p-6 sm:p-8">
        <Link to="/login" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
        <h1 className="font-display text-xl font-bold text-text">Reset your password</h1>
        <p className="mt-1 text-sm text-text-muted">
          Enter your email and we will send a recovery link.
        </p>

        {sent ? (
          <div className="mt-5 rounded-md border border-success/30 bg-success/10 p-4 text-sm text-success">
            Recovery instructions sent to <strong>{email}</strong>.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@team.com"
                className="w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-3 text-base text-text sm:text-sm"
              />
            </div>
            <Button type="submit" disabled={sending} className="w-full">
              {sending ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </form>
        )}
      </GlassCard>
    </div>
  );
}
