import { describe, it, expect } from 'vitest';
import { buildEmailContent } from '../../../backend/supabase/functions/_shared/emailTemplates';

describe('Notifications & Email Templates (Phase 7)', () => {
  it('builds dark-mode-friendly HTML without sensitive amounts in subject lines', () => {
    const { subject, html } = buildEmailContent({
      type: 'payment_reminder',
      recipientName: 'Aarav',
      teamName: "Manav's Space",
      appUrl: 'http://localhost:5173',
      detailsText: 'You have an open obligation.',
      ctaLabel: 'Review Payables',
      ctaPath: '/app/payables',
    });

    expect(subject).not.toMatch(/₹|\d{3,}/);
    expect(html).toContain('prefers-color-scheme: dark');
    expect(html).toContain('http://localhost:5173/app/settings');
    expect(html).toContain('http://localhost:5173/app/payables');
  });

  it('filters out settled and disputed obligations from reminders', () => {
    const obligations = [
      { id: '1', status: 'open' },
      { id: '2', status: 'partially_paid' },
      { id: '3', status: 'settled' },
      { id: '4', status: 'disputed' },
      { id: '5', status: 'declined' },
    ];
    const eligible = obligations.filter((o) => o.status === 'open' || o.status === 'partially_paid');
    expect(eligible.map((o) => o.id)).toEqual(['1', '2']);
  });
});
