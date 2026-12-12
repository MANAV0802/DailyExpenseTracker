import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/lib/format';
import { Surface } from '@/components/glass/Surface';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { PondRipple, ShatterOnDismiss } from '@/components/effects';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export function NotificationsPage() {
  const { user, membership } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newRipple, setNewRipple] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const loadNotifications = async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('id, title, body, type, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    setItems((data ?? []) as NotificationItem[]);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
    if (!supabase || !user) return;

    const channel = supabase
      .channel(`notif-${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        (payload) => {
          setItems((prev) => [payload.new as NotificationItem, ...prev]);
          setNewRipple(true);
          window.setTimeout(() => setNewRipple(false), 800);
        },
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [user?.id]);

  const markRead = async (id: string) => {
    if (!supabase) return;
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const clearAll = async () => {
    if (!supabase || !user || !membership) return;
    setClearingAll(true);
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('is_read', false);
    toast.success('All notifications marked as read');
  };

  return (
    <div className="relative space-y-4">
      <PondRipple active={newRipple} color="var(--accent)" />

      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">Realtime updates for payments, debts, and team activity.</p>
        {items.some((n) => !n.is_read) && (
          <Button variant="secondary" size="sm" onClick={clearAll}>
            <Trash2 className="h-3.5 w-3.5" />
            Mark All Read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="skeleton-shimmer h-40 rounded-lg" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications"
          description="You are all caught up."
        />
      ) : (
        <ShatterOnDismiss
          shattered={clearingAll}
          onShatterComplete={() => {
            setClearingAll(false);
            setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
          }}
        >
          <div className="space-y-2.5">
            {items.map((n) => (
              <Surface
                key={n.id}
                padding="md"
                className={`flex items-start justify-between gap-3 ${
                  !n.is_read ? 'border-accent/40' : 'opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-accent" />}
                    <p className="text-sm font-semibold text-text">{n.title}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-text-muted">{n.body}</p>
                  <p className="mt-1 text-[11px] text-text-faint">
                    {formatDate(n.created_at, { relative: true })}
                  </p>
                </div>
                {!n.is_read && (
                  <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                    <CheckCheck className="h-4 w-4" />
                  </Button>
                )}
              </Surface>
            ))}
          </div>
        </ShatterOnDismiss>
      )}
    </div>
  );
}
