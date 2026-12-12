import React, { useState } from 'react';
import { Download, LogOut, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, type ThemeMode } from '@/contexts/ThemeContext';
import { useEffectsLevel, type EffectsLevel } from '@/lib/effects';
import { Surface } from '@/components/glass/Surface';
import { Button } from '@/components/ui/Button';
import { PondRipple } from '@/components/effects';

export function SettingsPage() {
  const { user, profile, membership, refreshProfile, signOut } = useAuth();
  const { mode, setMode } = useTheme();
  const { level, setLevel } = useEffectsLevel();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [upiId, setUpiId] = useState(profile?.upi_id ?? '');
  const [saving, setSaving] = useState(false);
  const [saveRipple, setSaveRipple] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim() || profile?.full_name,
        upi_id: upiId.trim() || null,
        theme_mode: mode,
        effects_level: level,
      })
      .eq('id', user.id);
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    setSaveRipple(true);
    window.setTimeout(() => setSaveRipple(false), 700);
    await refreshProfile();
    toast.success('Settings saved');
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      membership,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgerglass-profile-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Surface padding="lg" className="relative overflow-hidden">
        <PondRipple active={saveRipple} color="var(--success)" />
        <h2 className="font-display text-base font-bold text-text">Profile &amp; UPI</h2>
        <form onSubmit={handleSaveProfile} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-name" className="mb-1 block text-xs font-medium text-text-muted">
              Full Name
            </label>
            <input
              id="set-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label htmlFor="set-upi" className="mb-1 block text-xs font-medium text-text-muted">
              UPI ID (for receiving repayments)
            </label>
            <input
              id="set-upi"
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="name@okicici"
              className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="accent" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile & Preferences'}
            </Button>
          </div>
        </form>
      </Surface>

      {/* Appearance & Effects */}
      <Surface padding="lg" className="space-y-4">
        <h2 className="font-display text-base font-bold text-text">Appearance &amp; Motion</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-text">Theme</p>
            <p className="text-xs text-text-muted">Choose Light, Dark, or follow System</p>
          </div>
          <div className="flex gap-1 rounded-md border border-border bg-surface-2 p-1">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-sm px-3 py-1 text-xs font-medium capitalize ${
                  mode === m ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:text-text'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div>
            <p className="text-sm font-medium text-text">Effects Level</p>
            <p className="text-xs text-text-muted">Full liquid-glass &amp; motion, Lite fades, or Off</p>
          </div>
          <div className="flex gap-1 rounded-md border border-border bg-surface-2 p-1">
            {(['full', 'lite', 'off'] as EffectsLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`rounded-sm px-3 py-1 text-xs font-medium capitalize ${
                  level === lvl ? 'bg-accent text-white' : 'text-text-muted hover:text-text'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </Surface>

      {/* Account Actions */}
      <Surface padding="lg" className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" onClick={handleExportJson}>
          <Download className="h-4 w-4" />
          Export My Data (JSON)
        </Button>
        <Button variant="danger" onClick={() => signOut()}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </Surface>
    </div>
  );
}
