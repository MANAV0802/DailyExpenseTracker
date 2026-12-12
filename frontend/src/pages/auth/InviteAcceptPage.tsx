import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/glass/GlassCard';
import { BookFlip, type BookPage } from '@/components/effects';
import { Button } from '@/components/ui/Button';

export function InviteAcceptPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const [accepting, setAccepting] = useState(false);

  const handleAccept = async () => {
    if (!supabase || !token) {
      toast.error('Missing invitation token.');
      return;
    }
    if (!user) {
      toast.info('Please sign in first with your invited email.');
      navigate('/login');
      return;
    }

    setAccepting(true);
    const { error } = await supabase.rpc('accept_invitation', { p_token: token });
    setAccepting(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    await refreshProfile();
    toast.success('Welcome to the team!');
    navigate('/app/dashboard', { replace: true });
  };

  const introPages: BookPage[] = [
    {
      id: 'welcome',
      title: 'Team Invitation',
      content: (
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold text-text">Welcome to LedgerGlass</h2>
          <p className="text-sm text-text-muted">
            Track shared team expenses, person-to-person debts, and verified repayments with full transparency.
          </p>
        </div>
      ),
    },
    {
      id: 'confirm',
      title: 'Accept & Join',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-text-muted">
            {token
              ? 'Your invitation token is ready. Confirm below to join your workspace.'
              : 'No token found in URL. Open the invitation link sent to your email.'}
          </p>
          <Button
            variant="accent"
            disabled={!token || accepting}
            onClick={handleAccept}
            className="w-full sm:w-auto"
          >
            <CheckCircle2 className="h-4 w-4" />
            {accepting ? 'Joining...' : 'Accept Invitation'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center p-4">
      <div aria-hidden="true" className="aurora-bg" />
      <GlassCard strong className="w-full max-w-xl p-6 sm:p-8">
        <BookFlip pages={introPages} label="Invitation intro" />
      </GlassCard>
    </div>
  );
}
