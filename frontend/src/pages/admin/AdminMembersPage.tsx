import React, { useEffect, useState } from 'react';
import { Copy, UserPlus, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { adminService } from '@/services/adminService';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { PondRipple, ShatterOnDismiss } from '@/components/effects';

interface MemberRow {
  id: string;
  user_id: string;
  role: 'admin' | 'member';
  status: 'active' | 'inactive';
  full_name: string;
  email: string;
}

export function AdminMembersPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteRipple, setInviteRipple] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const [csvText, setCsvText] = useState('');

  const load = async () => {
    if (!teamId) return;
    const rows = await adminService.getAllMembers(teamId);
    setMembers(rows);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [teamId]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !user) return;
    try {
      const { rawToken } = await adminService.createInvitation({
        teamId,
        email,
        fullName,
        role,
        invitedBy: user.id,
      });
      const link = `${window.location.origin}/invite/accept?token=${encodeURIComponent(rawToken)}`;
      setInviteLink(link);
      setInviteRipple(true);
      window.setTimeout(() => setInviteRipple(false), 700);
      setEmail('');
      setFullName('');
      toast.success('Invitation created');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to invite');
    }
  };

  const handleBulkCsv = async () => {
    if (!teamId || !user || !csvText.trim()) return;
    const lines = csvText.trim().split(/\r?\n/);
    let created = 0;
    for (const line of lines) {
      const [namePart, emailPart, rolePart] = line.split(',').map((s) => s.trim());
      if (!emailPart || !emailPart.includes('@')) continue;
      await adminService.createInvitation({
        teamId,
        email: emailPart,
        fullName: namePart,
        role: rolePart === 'admin' ? 'admin' : 'member',
        invitedBy: user.id,
      });
      created += 1;
    }
    setCsvText('');
    toast.success(`Created ${created} invitation(s)`);
  };

  const handleRoleToggle = async (m: MemberRow) => {
    const nextRole = m.role === 'admin' ? 'member' : 'admin';
    try {
      await adminService.updateMemberRole(m.id, nextRole);
      toast.success(`Updated ${m.full_name} to ${nextRole}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Role update failed');
    }
  };

  const handleToggleStatus = async (m: MemberRow) => {
    const nextStatus = m.status === 'active' ? 'inactive' : 'active';
    if (nextStatus === 'inactive') setDeactivatingId(m.id);
    try {
      await adminService.updateMemberStatus(m.id, nextStatus);
      toast.success(`${m.full_name} marked ${nextStatus}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      window.setTimeout(() => setDeactivatingId(null), 700);
    }
  };

  return (
    <div>
      <AdminNav />
      <div className="space-y-6">
        {/* Invite Form */}
        <Surface padding="lg" className="relative overflow-hidden">
          <PondRipple active={inviteRipple} color="var(--accent)" />
          <h2 className="font-display text-base font-bold text-text">Invite Team Member</h2>
          <form onSubmit={handleInvite} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member@team.com"
              className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'member' | 'admin')}
              className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <Button type="submit" variant="accent">
              <UserPlus className="h-4 w-4" />
              Create Invite
            </Button>
          </form>

          {inviteLink && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent/30 bg-accent/10 p-3 text-xs">
              <span className="truncate font-mono text-text">{inviteLink}</span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(inviteLink);
                  toast.success('Invite link copied');
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </Button>
            </div>
          )}

          {/* Bulk CSV Invite */}
          <div className="mt-4 border-t border-border pt-4">
            <p className="mb-1.5 text-xs font-medium text-text-muted">
              Bulk CSV Invite (name,email,role per line)
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <textarea
                rows={2}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Aarav Sharma,aarav@team.com,member"
                className="flex-1 rounded-md border border-border bg-surface-2/50 px-3 py-2 text-xs text-text"
              />
              <Button type="button" variant="secondary" onClick={handleBulkCsv}>
                Import CSV Invites
              </Button>
            </div>
          </div>
        </Surface>

        {/* Member List */}
        <div className="space-y-3">
          {members.map((m) => (
            <ShatterOnDismiss key={m.id} shattered={deactivatingId === m.id}>
              <Surface padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-text">{m.full_name}</span>
                    <StatusBadge
                      status={m.status === 'active' ? 'confirmed' : 'draft'}
                      label={`${m.role} · ${m.status}`}
                    />
                  </div>
                  <p className="text-xs text-text-muted">{m.email}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => handleRoleToggle(m)}>
                    Make {m.role === 'admin' ? 'Member' : 'Admin'}
                  </Button>
                  <Button
                    variant={m.status === 'active' ? 'danger' : 'accent'}
                    size="sm"
                    onClick={() => handleToggleStatus(m)}
                  >
                    <UserX className="h-3.5 w-3.5" />
                    {m.status === 'active' ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </Surface>
            </ShatterOnDismiss>
          ))}
        </div>
      </div>
    </div>
  );
}
