import { useEffect, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/lib/format';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/common/EmptyState';

interface QueueRow {
  id: string;
  template: string;
  status: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
}

export function AdminNotificationsPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [reminderDays, setReminderDays] = useState('0, 3, 7, 15');
  const [triggering, setTriggering] = useState(false);

  const loadQueue = async () => {
    if (!supabase || !teamId) return;
    const { data } = await supabase
      .from('notification_queue')
      .select('id, template, status, attempts, last_error, created_at')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false })
      .limit(50);
    setQueue((data ?? []) as QueueRow[]);
  };

  useEffect(() => {
    loadQueue().catch(() => {});
  }, [teamId]);

  const handleRetry = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.rpc('retry_dead_letter_notification', { p_queue_id: id });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Re-queued for delivery');
    await loadQueue();
  };

  const handleSaveSchedule = async () => {
    if (!supabase || !teamId) return;
    const days = reminderDays
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 0);

    const { error } = await supabase.from('app_settings').upsert(
      {
        team_id: teamId,
        key: 'reminder_schedule_days',
        value_json: { days },
      },
      { onConflict: 'team_id,key' },
    );
    if (error) toast.error(error.message);
    else toast.success('Reminder schedule saved');
  };

  const handleRunQueue = async () => {
    if (!supabase) return;
    setTriggering(true);
    const { data, error } = await supabase.functions.invoke('process-notification-queue');
    setTriggering(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data?.status === 'not_active') {
      toast.warning(data.error);
    } else {
      toast.success(`Processed ${data?.processed ?? 0} queued email(s)`);
    }
    await loadQueue();
  };

  return (
    <div>
      <AdminNav />
      <div className="space-y-6">
        <Surface padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-text">
                Reminder Schedule &amp; Email Queue
              </h2>
              <p className="text-xs text-text-muted">
                Default: immediate (0), +3, +7, +15 days. Never sends for settled or disputed items.
              </p>
            </div>
            <Button variant="accent" size="sm" onClick={handleRunQueue} disabled={triggering}>
              <Send className="h-3.5 w-3.5" />
              {triggering ? 'Processing...' : 'Process Queue Now'}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={reminderDays}
              onChange={(e) => setReminderDays(e.target.value)}
              className="w-60 rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
            <Button variant="secondary" size="sm" onClick={handleSaveSchedule}>
              Save Schedule Days
            </Button>
          </div>
        </Surface>

        {queue.length === 0 ? (
          <EmptyState
            title="Queue is empty"
            description="Scheduled reminders and email notifications will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {queue.map((q) => (
              <Surface key={q.id} padding="md" className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-text">{q.template}</span>
                    <StatusBadge
                      status={
                        q.status === 'sent'
                          ? 'confirmed'
                          : q.status === 'dead_letter' || q.status === 'failed'
                            ? 'rejected'
                            : 'pending'
                      }
                      label={`${q.status} (${q.attempts} attempts)`}
                    />
                  </div>
                  <p className="text-xs text-text-muted">{formatDate(q.created_at, { includeTime: true })}</p>
                  {q.last_error && <p className="mt-1 text-xs text-danger">{q.last_error}</p>}
                </div>
                {(q.status === 'failed' || q.status === 'dead_letter') && (
                  <Button variant="secondary" size="sm" onClick={() => handleRetry(q.id)}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                )}
              </Surface>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
