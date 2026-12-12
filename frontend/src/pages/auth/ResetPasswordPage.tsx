import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { GlassCard } from '@/components/glass/GlassCard';
import { Button } from '@/components/ui/Button';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    if (!supabase) return;

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Password updated');
    navigate('/app/dashboard', { replace: true });
  };

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center p-4">
      <div aria-hidden="true" className="aurora-bg" />
      <GlassCard strong className="w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-xl font-bold text-text">Choose a new password</h1>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-muted" />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (8+ chars)"
              className="w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-3 text-base text-text sm:text-sm"
            />
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-muted" />
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-3 text-base text-text sm:text-sm"
            />
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </GlassCard>
    </div>
  );
}
