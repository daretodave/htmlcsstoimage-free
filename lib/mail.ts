/** Minimal Mailgun sender (REST). No-ops with a console note when Mailgun is not configured or REVIEW_EMAIL_DRY=1. */
export async function sendMail(m: { to: string; subject: string; text: string; html?: string; replyTo?: string }): Promise<boolean> {
  const key = process.env.MAILGUN_API_KEY, domain = process.env.MAILGUN_DOMAIN || 'htmlcsstoimage.app';
  const base = (process.env.MAILGUN_BASE_URL || 'https://api.mailgun.net').replace(/\/$/, '');
  if (!key || process.env.REVIEW_EMAIL_DRY === '1') { console.log('[mail dry-run]', m.to, m.subject); return false; }
  const body = new URLSearchParams({ from: `htmlcsstoimage.app <templates@${domain}>`, to: m.to, subject: m.subject, text: m.text });
  if (m.html) body.set('html', m.html);
  if (m.replyTo) body.set('h:Reply-To', m.replyTo);
  try {
    const r = await fetch(`${base}/v3/${domain}/messages`, { method: 'POST', headers: { authorization: 'Basic ' + Buffer.from('api:' + key).toString('base64') }, body });
    if (!r.ok) console.error('mailgun error', r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e: any) { console.error('mailgun failed', e?.message); return false; }
}
