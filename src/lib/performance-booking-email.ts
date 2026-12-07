import { Resend } from 'resend';
import {
  performanceBookingSettingsStorage,
  performanceBookingStorage,
  siteSettingsStorage,
  userStorage,
  type PerformanceBooking,
} from '@/lib/storage';
import { SITE_CONFIG } from '@/lib/constants';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BCC_RECIPIENTS = 49;
const DEFAULT_BRAND_COLORS = {
  primary: '#2A2419',
  secondary: '#F3EAD1',
  accent: '#A63A2E',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] || character);
}

function getBrandColor(value: string | undefined, fallback: string): string {
  return value && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function createPerformanceBookingHtml(
  booking: PerformanceBooking,
  brand: { name: string; tagline: string; primary: string; secondary: string; accent: string }
): string {
  const siteUrl = new URL('/', SITE_CONFIG.url).toString();
  const logoUrl = new URL('/logo.png', SITE_CONFIG.url).toString();
  const detailRow = (label: string, value: string) => `
    <tr>
      <td style="padding:11px 14px 11px 0;color:#6b7280;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;vertical-align:top;width:38%;">${label}</td>
      <td style="padding:11px 0;color:#20242a;font-size:15px;line-height:1.55;word-break:break-word;">${value}</td>
    </tr>`;
  const escapedEmail = escapeHtml(booking.email);
  const details = [
    detailRow('Name', escapeHtml(booking.name)),
    detailRow('Email', `<a href="mailto:${escapedEmail}" style="color:${brand.primary};">${escapedEmail}</a>`),
    detailRow('Phone', escapeHtml(booking.phone || 'Not provided')),
    detailRow('Performance location / venue', escapeHtml(booking.location)),
  ].join('');
  const note = escapeHtml(booking.note || 'No date or additional details were provided.');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>New performance request</title>
  </head>
  <body style="margin:0;padding:0;background-color:${brand.secondary};font-family:Arial,Helvetica,sans-serif;color:#20242a;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">A new request for The Area Boys to perform has arrived.</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background-color:${brand.secondary};">
      <tr>
        <td align="center" style="padding:32px 14px;">
          <table role="presentation" width="620" cellpadding="0" cellspacing="0" style="width:100%;max-width:620px;border-collapse:separate;border-spacing:0;background-color:#fffdf8;border:1px solid rgba(32,36,42,0.12);">
            <tr>
              <td align="center" style="padding:28px 24px 24px;background-color:${brand.primary};">
                <a href="${escapeHtml(siteUrl)}" style="display:inline-block;text-decoration:none;">
                  <img src="${escapeHtml(logoUrl)}" width="230" alt="${escapeHtml(brand.name)}" style="display:block;width:230px;max-width:100%;height:auto;border:0;">
                </a>
                <p style="margin:12px 0 0;color:#d7e9f4;font-size:13px;letter-spacing:0.08em;">${escapeHtml(brand.tagline)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:34px 36px 30px;">
                <p style="margin:0 0 10px;color:${brand.accent};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">New performance request</p>
                <h1 style="margin:0;color:${brand.primary};font-size:27px;line-height:1.25;">A new request has arrived</h1>
                <p style="margin:14px 0 24px;color:#555b63;font-size:15px;line-height:1.65;">
                  Someone would like ${escapeHtml(brand.name)} to perform at their event. Here are the details:
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="padding:17px 18px 8px;background-color:${brand.secondary};border-top:3px solid ${brand.accent};">
                      <p style="margin:0;color:${brand.primary};font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Contact details</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:4px 18px 12px;background-color:${brand.secondary};">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        ${details}
                      </table>
                    </td>
                  </tr>
                </table>
                <div style="margin-top:20px;padding:17px 18px;background-color:#f5f7f8;border-left:3px solid ${brand.primary};">
                  <p style="margin:0 0 8px;color:${brand.primary};font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Preferred date &amp; performance details</p>
                  <p style="margin:0;color:#333942;font-size:15px;line-height:1.65;white-space:pre-wrap;word-break:break-word;">${note}</p>
                </div>
                <p style="margin:22px 0 0;padding-top:18px;border-top:1px solid #e6e2d9;color:#6b7280;font-size:13px;line-height:1.6;">
                  This is an inquiry only. The performance is not confirmed until the band follows up.
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:18px 24px;background-color:#f5f1e7;border-top:1px solid #e6e2d9;">
                <p style="margin:0;color:#6b7280;font-size:12px;line-height:1.6;">
                  Sent to The Area Boys team · <a href="${escapeHtml(siteUrl)}" style="color:${brand.primary};text-decoration:underline;">Visit ${escapeHtml(brand.name)}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function getPerformanceBookingRecipients(): Promise<string[]> {
  const [users, settings] = await Promise.all([
    userStorage.list(),
    performanceBookingSettingsStorage.get(),
  ]);
  const recipients = new Map<string, string>();

  for (const user of users) {
    if (user.role !== 'MEMBER' || !user.email || settings.excludedMemberIds.includes(user.id)) continue;
    const email = user.email.trim();
    if (EMAIL_PATTERN.test(email)) recipients.set(email.toLowerCase(), email);
  }

  for (const configuredEmail of settings.additionalRecipients) {
    const email = configuredEmail.trim();
    if (EMAIL_PATTERN.test(email)) recipients.set(email.toLowerCase(), email);
  }

  return [...recipients.values()];
}

export async function sendPerformanceBookingNotification(booking: PerformanceBooking): Promise<number> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.BOOKING_FROM_EMAIL?.trim();
  if (!apiKey || !fromEmail || !EMAIL_PATTERN.test(fromEmail)) {
    throw new Error('Booking email is not configured. Set RESEND_API_KEY and BOOKING_FROM_EMAIL.');
  }

  const [recipients, siteSettings] = await Promise.all([
    getPerformanceBookingRecipients(),
    siteSettingsStorage.get(),
  ]);
  if (recipients.length === 0) {
    throw new Error('No member or additional notification recipients are configured.');
  }

  const brand = {
    name: siteSettings?.siteName || SITE_CONFIG.name,
    tagline: siteSettings?.siteTagline || SITE_CONFIG.tagline,
    primary: getBrandColor(siteSettings?.primaryColor, DEFAULT_BRAND_COLORS.primary),
    secondary: getBrandColor(siteSettings?.secondaryColor, DEFAULT_BRAND_COLORS.secondary),
    accent: getBrandColor(siteSettings?.accentColor, DEFAULT_BRAND_COLORS.accent),
  };
  const resend = new Resend(apiKey);
  const bccRecipients = recipients.filter((email) => email.toLowerCase() !== fromEmail.toLowerCase());
  const batches: string[][] = bccRecipients.length > 0
    ? Array.from(
      { length: Math.ceil(bccRecipients.length / MAX_BCC_RECIPIENTS) },
      (_, index) => bccRecipients.slice(index * MAX_BCC_RECIPIENTS, (index + 1) * MAX_BCC_RECIPIENTS)
    )
    : [[]];
  const text = [
    `A new performance request was received for ${brand.name}.`,
    '',
    `Name: ${booking.name}`,
    `Email: ${booking.email}`,
    `Phone: ${booking.phone || 'Not provided'}`,
    `Performance location / venue: ${booking.location}`,
    `Preferred date and performance details: ${booking.note || 'Not provided'}`,
    '',
    'This is an inquiry only. The performance is not confirmed until the band follows up.',
    '',
    `Website: ${SITE_CONFIG.url}`,
  ].join('\n');
  const html = createPerformanceBookingHtml(booking, brand);

  for (const bcc of batches) {
    const { error } = await resend.emails.send({
      from: `The Area Boys <${fromEmail}>`,
      to: fromEmail,
      ...(bcc.length > 0 ? { bcc } : {}),
      subject: `Performance request from ${booking.name}`,
      text,
      html,
    });
    if (error) throw new Error(error.message);
  }

  return recipients.length;
}

export async function notifyPerformanceBooking(booking: PerformanceBooking): Promise<PerformanceBooking | null> {
  const pending = await performanceBookingStorage.update(booking.id, {
    notificationStatus: 'PENDING',
    notificationError: undefined,
  });
  if (!pending) throw new Error('The performance request no longer exists.');

  try {
    const recipientCount = await sendPerformanceBookingNotification(booking);
    return await performanceBookingStorage.update(booking.id, {
      notificationStatus: 'SENT',
      notificationRecipientCount: recipientCount,
      notificationError: undefined,
      notificationSentAt: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Email delivery failed.';
    await performanceBookingStorage.update(booking.id, {
      notificationStatus: 'FAILED',
      notificationError: message.slice(0, 500),
    });
    throw error;
  }
}
