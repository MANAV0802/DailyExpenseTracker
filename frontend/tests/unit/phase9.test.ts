import { describe, it, expect, beforeEach } from 'vitest';
import { getOfflineDrafts, removeOfflineDraft, saveOfflineDraft } from '@/utils/offlineDrafts';
import { t } from '@/lib/i18n';

describe('Offline Drafts & i18n (Phase 9)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists and removes offline expense drafts cleanly', () => {
    const draft = saveOfflineDraft({
      teamId: '11111111-1111-4111-8111-111111111111',
      title: 'Offline Coffee',
      amountPaise: 25000,
      paidBy: '22222222-2222-4222-8222-222222222222',
      splitMode: 'equal',
      splits: [{ user_id: '22222222-2222-4222-8222-222222222222', share_paise: 25000 }],
    });

    expect(getOfflineDrafts()).toHaveLength(1);
    expect(getOfflineDrafts()[0]?.id).toBe(draft.id);

    removeOfflineDraft(draft.id);
    expect(getOfflineDrafts()).toHaveLength(0);
  });

  it('resolves English and Hindi translations with fallback', () => {
    expect(t('nav.dashboard', 'en')).toBe('Dashboard');
    expect(t('nav.dashboard', 'hi')).toBe('डैशबोर्ड');
    expect(t('unknown.key', 'en')).toBe('unknown.key');
  });
});
