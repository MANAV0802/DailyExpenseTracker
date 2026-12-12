import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, QrCode } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useObligations } from '@/hooks/useFinancial';
import { useTeamMembers } from '@/hooks/useTeamData';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from '@/components/common/AmountText';
import { Button } from '@/components/ui/Button';
import { UpiQrSheet } from '@/components/payments/UpiQrSheet';

export function SettleWithMemberPage() {
  const { memberId } = useParams<{ memberId: string }>();
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: obligations = [] } = useObligations(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const [qrOpen, setQrOpen] = useState(false);

  const member = members.find((m) => m.user_id === memberId);

  const netPaise = useMemo(() => {
    let net = 0;
    for (const ob of obligations) {
      if (!['open', 'partially_paid', 'disputed'].includes(ob.status)) continue;
      const rem = ob.original_paise - ob.confirmed_paid_paise;
      if (ob.creditor_id === user?.id && ob.debtor_id === memberId) net += rem;
      if (ob.debtor_id === user?.id && ob.creditor_id === memberId) net -= rem;
    }
    return net;
  }, [obligations, user?.id, memberId]);

  return (
    <div className="space-y-6">
      <Link to="/app/payables" className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Payables
      </Link>

      <Surface padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-text-muted">Settle with {member?.full_name ?? 'Member'}</p>
          <AmountText paise={netPaise} direction="auto" showSign size="hero" className="mt-1 block" />
        </div>

        {netPaise < 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setQrOpen(true)}>
              <QrCode className="h-4 w-4" />
              UPI QR
            </Button>
            <Link to="/app/payables">
              <Button variant="accent">Record Payment</Button>
            </Link>
          </div>
        )}
      </Surface>

      <UpiQrSheet
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        payeeName={member?.full_name ?? 'Member'}
        payeeUpiId={member?.upi_id ?? null}
        amountPaise={Math.abs(netPaise)}
        onMarkPaid={() => setQrOpen(false)}
      />
    </div>
  );
}
