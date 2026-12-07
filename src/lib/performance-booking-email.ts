import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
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
const LOGO_CONTENT_ID = 'area-boys-logo';
const DEFAULT_BRAND_COLORS = {
  primary: '#2A2419',
  secondary: '#F3EAD1',
  accent: '#A63A2E',
};

interface PerformanceBookingBrand {
  name: string;
  tagline: string;
  primary: string;
  secondary: string;
  accent: string;
}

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

function getSiteAssetUrl(path: string): string {
  const baseUrl = new URL(SITE_CONFIG.url);
  if (baseUrl.protocol !== 'http:' && baseUrl.protocol !== 'https:') {
    throw new Error('The public site URL must use HTTP or HTTPS.');
  }
  return new URL(path, baseUrl).toString();
}

async function getLogoAttachment() {
  return {
    filename: 'logo.png',
    content: await readFile(join(process.cwd(), 'public', 'logo.png')),
    contentType: 'image/png',
    contentId: LOGO_CONTENT_ID,
  };
}

async function getPerformanceBookingBrand(): Promise<PerformanceBookingBrand> {
  const siteSettings = await siteSettingsStorage.get();
  return {
    name: siteSettings?.siteName || SITE_CONFIG.name,
    tagline: siteSettings?.siteTagline || SITE_CONFIG.tagline,
    primary: getBrandColor(siteSettings?.primaryColor, DEFAULT_BRAND_COLORS.primary),
    secondary: getBrandColor(siteSettings?.secondaryColor, DEFAULT_BRAND_COLORS.secondary),
    accent: getBrandColor(siteSettings?.accentColor, DEFAULT_BRAND_COLORS.accent),
  };
}

function createBrandedEmailHtml(
  brand: PerformanceBookingBrand,
  preheader: string,
  content: string
): string {
  const siteUrl = escapeHtml(getSiteAssetUrl('/'));
  const logoUrl = `cid:${LOGO_CONTENT_ID}`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(brand.name)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${brand.secondary};font-family:Arial,Helvetica,sans-serif;color:#20242a;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background-color:${brand.secondary};">
      <tr>
        <td align="center" style="padding:32px 14px;">
          <table role="presentation" width="620" cellpadding="0" cellspacing="0" style="width:100%;max-width:620px;border-collapse:separate;border-spacing:0;background-color:#fffdf8;border:1px solid rgba(32,36,42,0.12);">
            <tr>
              <td align="center" style="padding:22px 24px 16px;background-color:${brand.primary};">
                <a href="${siteUrl}" style="display:inline-block;text-decoration:none;">
                  <img src="${logoUrl}" width="200" alt="${escapeHtml(brand.name)}" style="display:block;width:200px;max-width:100%;height:auto;border:0;">
                </a>
                <p style="margin:8px 0 0;color:#d7e9f4;font-size:13px;letter-spacing:0.08em;">${escapeHtml(brand.tagline)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 30px 24px;">
                ${content}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:18px 24px;background-color:#f5f1e7;border-top:1px solid #e6e2d9;">
                <p style="margin:0;color:#6b7280;font-size:12px;line-height:1.6;">
                  ${escapeHtml(brand.name)} · <a href="${siteUrl}" style="color:${brand.primary};text-decoration:underline;">Visit our website</a>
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

function formatPerformanceDate(value?: string): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Not provided';
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return 'Not provided';
  return new Intl.DateTimeFormat('en-UG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function createPerformanceBookingHtml(
  booking: PerformanceBooking,
  brand: PerformanceBookingBrand
): string {
  const detailRow = (label: string, value: string) => `
    <tr>
      <td style="padding:7px 14px 7px 0;color:#6b7280;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;vertical-align:top;width:38%;">${label}</td>
      <td style="padding:7px 0;color:#20242a;font-size:15px;line-height:1.45;word-break:break-word;">${value}</td>
    </tr>`;
  const escapedEmail = escapeHtml(booking.email);
  const details = [
    detailRow('Name', escapeHtml(booking.name)),
    detailRow('Email', `<a href="mailto:${escapedEmail}" style="color:${brand.primary};">${escapedEmail}</a>`),
    detailRow('Phone', escapeHtml(booking.phone || 'Not provided')),
    detailRow('Performance location / venue', escapeHtml(booking.location)),
    detailRow('Requested performance date', escapeHtml(formatPerformanceDate(booking.performanceDate))),
  ].join('');
  const note = escapeHtml(booking.note || 'No additional performance details were provided.');
  const content = `
    <p style="margin:0 0 10px;color:${brand.accent};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">New performance request</p>
    <h1 style="margin:0;color:${brand.primary};font-size:27px;line-height:1.25;">A new request has arrived</h1>
    <p style="margin:12px 0 16px;color:#555b63;font-size:15px;line-height:1.6;">
      Someone would like ${escapeHtml(brand.name)} to perform at their event. Here are the details:
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <tr>
        <td style="padding:12px 18px 6px;background-color:${brand.secondary};border-top:3px solid ${brand.accent};">
          <p style="margin:0;color:${brand.primary};font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Request details</p>
        </td>
      </tr>
      <tr>
        <td style="padding:4px 18px 12px;background-color:${brand.secondary};">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${details}</table>
        </td>
      </tr>
    </table>
    <div style="margin-top:20px;padding:17px 18px;background-color:#f5f7f8;border-left:3px solid ${brand.primary};">
      <p style="margin:0 0 8px;color:${brand.primary};font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Additional performance details</p>
      <p style="margin:0;color:#333942;font-size:15px;line-height:1.65;white-space:pre-wrap;word-break:break-word;">${note}</p>
    </div>
    <p style="margin:22px 0 0;padding-top:18px;border-top:1px solid #e6e2d9;color:#6b7280;font-size:13px;line-height:1.6;">
      This is a request for a performance, not a confirmed booking. Please follow up with the requester to discuss availability and next steps.
    </p>`;
  return createBrandedEmailHtml(
    brand,
    `A new performance request was received for ${brand.name}.`,
    content
  );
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
  const emailSettings = await performanceBookingSettingsStorage.get();
  const contactToEmail = (emailSettings.contactToEmail || process.env.BOOKING_TO_EMAIL || '').trim();
  const contactFromEmail = (emailSettings.contactFromEmail || process.env.BOOKING_FROM_EMAIL || '').trim();
  if (!apiKey) {
    throw new Error('Booking email is not configured. Set RESEND_API_KEY.');
  }
  if (!EMAIL_PATTERN.test(contactToEmail) || !EMAIL_PATTERN.test(contactFromEmail)) {
    throw new Error('Configure separate Contact To and Contact From email addresses in Performance Requests settings.');
  }

  const [recipients, brand] = await Promise.all([
    getPerformanceBookingRecipients(),
    getPerformanceBookingBrand(),
  ]);
  const resend = new Resend(apiKey);
  const bccRecipients = recipients.filter((email) => email.toLowerCase() !== contactToEmail.toLowerCase());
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
    `Requested performance date: ${formatPerformanceDate(booking.performanceDate)}`,
    `Additional performance details: ${booking.note || 'Not provided'}`,
    '',
    'This is an inquiry only. The performance is not confirmed until the band follows up.',
    '',
    `Website: ${SITE_CONFIG.url}`,
  ].join('\n');
  const html = createPerformanceBookingHtml(booking, brand);
  const logoAttachment = await getLogoAttachment();

  for (const bcc of batches) {
    const { error } = await resend.emails.send({
      from: `The Area Boys <${contactFromEmail}>`,
      to: contactToEmail,
      ...(bcc.length > 0 ? { bcc } : {}),
      subject: `Performance request from ${booking.name}`,
      text,
      html,
      attachments: [logoAttachment],
    });
    if (error) throw new Error(error.message);
  }

  return bccRecipients.length + 1;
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

export async function sendPerformanceBookingReply(
  booking: PerformanceBooking,
  message: string
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const emailSettings = await performanceBookingSettingsStorage.get();
  const contactFromEmail = (emailSettings.contactFromEmail || process.env.BOOKING_FROM_EMAIL || '').trim();
  if (!apiKey) {
    throw new Error('Booking email is not configured. Set RESEND_API_KEY.');
  }
  if (!EMAIL_PATTERN.test(contactFromEmail)) {
    throw new Error('Configure a valid Contact From email address in Performance Requests settings.');
  }
  if (!EMAIL_PATTERN.test(booking.email)) {
    throw new Error('The requester email address is invalid.');
  }

  const brand = await getPerformanceBookingBrand();
  const safeName = escapeHtml(booking.name);
  const safeMessage = escapeHtml(message).replace(/\r\n|\r|\n/g, '<br>');
  const requestedDate = formatPerformanceDate(booking.performanceDate);
  const content = `
    <p style="margin:0 0 10px;color:${brand.accent};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">A message from ${escapeHtml(brand.name)}</p>
    <h1 style="margin:0;color:${brand.primary};font-size:27px;line-height:1.25;">Regarding your performance request</h1>
    <p style="margin:18px 0;color:#333942;font-size:15px;line-height:1.65;">Hello ${safeName},</p>
    <div style="padding:18px;background-color:${brand.secondary};border-left:3px solid ${brand.accent};color:#20242a;font-size:15px;line-height:1.7;word-break:break-word;">${safeMessage}</div>
    <p style="margin:20px 0 8px;color:#555b63;font-size:14px;line-height:1.6;">For reference, your request was for:</p>
    <p style="margin:0;color:#333942;font-size:14px;line-height:1.7;">
      <strong>Performance date:</strong> ${escapeHtml(requestedDate)}<br>
      <strong>Location:</strong> ${escapeHtml(booking.location)}
    </p>
    <p style="margin:22px 0 0;padding-top:18px;border-top:1px solid #e6e2d9;color:#555b63;font-size:14px;line-height:1.65;">
      If you have any questions, reply to this email and your message will reach ${escapeHtml(brand.name)}.
    </p>
    <p style="margin:18px 0 0;color:${brand.primary};font-size:15px;line-height:1.6;font-weight:700;">${escapeHtml(brand.name)} team</p>`;
  const text = [
    `Hello ${booking.name},`,
    '',
    message,
    '',
    'For reference, your request was for:',
    `Performance date: ${requestedDate}`,
    `Location: ${booking.location}`,
    '',
    `If you have any questions, reply to this email and your message will reach ${brand.name}.`,
    '',
    `${brand.name} team`,
    SITE_CONFIG.url,
  ].join('\n');

  const resend = new Resend(apiKey);
  const logoAttachment = await getLogoAttachment();
  const { error } = await resend.emails.send({
    from: `The Area Boys <${contactFromEmail}>`,
    to: booking.email,
    subject: `The Area Boys - Response to your performance request`,
    text,
    html: createBrandedEmailHtml(
      brand,
      `${brand.name} has responded to your performance request.`,
      content
    ),
    attachments: [logoAttachment],
  });
  if (error) throw new Error(error.message);
}
