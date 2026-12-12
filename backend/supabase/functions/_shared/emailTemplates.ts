export interface EmailTemplateInput {
  type: 'payment_reminder' | 'payment_pending' | 'payment_confirmed' | 'monthly_digest';
  recipientName: string;
  teamName: string;
  appUrl: string;
  detailsText: string;
  ctaLabel: string;
  ctaPath: string;
}

/**
 * Generates dark-mode-friendly HTML email without exposing sensitive amounts in subject lines.
 */
export function buildEmailContent(input: EmailTemplateInput): {
  subject: string;
  html: string;
} {
  const subjects: Record<EmailTemplateInput['type'], string> = {
    payment_reminder: `[${input.teamName}] Friendly reminder: open balance update`,
    payment_pending: `[${input.teamName}] Action needed: payment awaiting confirmation`,
    payment_confirmed: `[${input.teamName}] Payment confirmed`,
    monthly_digest: `[${input.teamName}] Your monthly expense summary`,
  };

  const ctaUrl = `${input.appUrl.replace(/\/$/, '')}${input.ctaPath}`;
  const prefsUrl = `${input.appUrl.replace(/\/$/, '')}/app/settings`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <style>
    body { margin:0; padding:0; font-family:Inter,system-ui,-apple-system,sans-serif; background:#F3F6FB; color:#172B4D; }
    .card { max-width:560px; margin:24px auto; background:#FFFFFF; border:1px solid #E2E8F0; border-radius:16px; padding:28px; }
    .btn { display:inline-block; background:#0F9D9A; color:#FFFFFF !important; text-decoration:none; padding:12px 20px; border-radius:10px; font-weight:600; font-size:14px; }
    .muted { color:#64748B; font-size:12px; }
    @media (prefers-color-scheme: dark) {
      body { background:#070D1A !important; color:#E8EEF8 !important; }
      .card { background:#0E1729 !important; border-color:#1E293B !important; }
      .muted { color:#9AA9C2 !important; }
    }
  </style>
</head>
<body>
  <div class="card">
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#0F9D9A;text-transform:uppercase;">LedgerGlass · ${input.teamName}</p>
    <h2 style="margin:0 0 12px;font-size:20px;">Hi ${input.recipientName},</h2>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">${input.detailsText}</p>
    <p style="margin:0 0 24px;"><a class="btn" href="${ctaUrl}">${input.ctaLabel}</a></p>
    <hr style="border:none;border-top:1px solid #E2E8F0;margin:20px 0;" />
    <p class="muted">You received this because you are a member of ${input.teamName}. <a href="${prefsUrl}" style="color:#0F9D9A;">Manage notification preferences</a></p>
  </div>
</body>
</html>`;

  return { subject: subjects[input.type], html };
}
