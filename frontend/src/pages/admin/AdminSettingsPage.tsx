import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { adminService } from '@/services/adminService';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { Button } from '@/components/ui/Button';

export function AdminSettingsPage() {
  const { membership, refreshProfile } = useAuth();
  const [teamName, setTeamName] = useState(membership?.team_name ?? '');
  const [currency, setCurrency] = useState(membership?.currency ?? 'INR');
  const [timezone, setTimezone] = useState(membership?.timezone ?? 'Asia/Kolkata');
  const [roundingPolicy, setRoundingPolicy] = useState('largest_remainder');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!membership) return;
    setSaving(true);
    try {
      await adminService.updateTeamSettings(membership.team_id, {
        name: teamName.trim() || membership.team_name,
        currency,
        timezone,
        rounding_policy: roundingPolicy,
        approval_threshold_paise: 0,
      });
      await refreshProfile();
      toast.success('Team settings updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <AdminNav />
      <Surface padding="lg">
        <h2 className="font-display text-base font-bold text-text">Workspace &amp; Ledger Settings</h2>
        <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Team Name</label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Rounding Policy</label>
            <select
              value={roundingPolicy}
              onChange={(e) => setRoundingPolicy(e.target.value)}
              className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            >
              <option value="largest_remainder">Largest Remainder</option>
              <option value="payer_absorbs">Payer Absorbs</option>
              <option value="first_participant">First Participant</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="accent" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Team Settings'}
            </Button>
          </div>
        </form>
      </Surface>
    </div>
  );
}
