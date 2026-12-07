import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Guestbook } from '@/components/sections';
import { Card, LoadingScreen } from '@/components/ui';
import { Mail, MapPin } from 'lucide-react';
import SocialLinkIcon from '@/components/SocialLinkIcon';
import { PerformanceBookingForm } from '@/components/events/PerformanceBookingForm';
import { getPublicSiteConfig } from '@/lib/public-site-config';

function getWhatsAppUrl(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  return /^[1-9]\d{6,14}$/.test(digits) ? `https://wa.me/${digits}` : null;
}

// Loading fallback
function Loading() {
  return <LoadingScreen message="Opening the mailbox..." />;
}

// Async component
async function ContactPageContent() {
  const { featureFlags, siteSettings } = await getPublicSiteConfig();
  if (!featureFlags.contact) notFound();
  const contactEmail = featureFlags.contact_email ? siteSettings?.contactEmail : undefined;
  const contactPhone = featureFlags.contact_whatsapp ? siteSettings?.contactPhone : undefined;
  const whatsappUrl = contactPhone ? getWhatsAppUrl(contactPhone) : null;

  const guestbookEntries = featureFlags.guestbook ? await db.guestbookEntry.findMany({
      publicCache: true,
      where: { isApproved: true, isPublic: true, parentId: null },
      include: {
        replies: {
          where: { isApproved: true, isPublic: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }) : [];

  return (
    <div>
      {/* Contact Info Section */}
      <section className="pt-12 pb-16 ruled-page">
        <div className="container mx-auto px-4 hole-margin">
          <div className="mb-14 max-w-2xl">
            <p className="hand text-ballpoint text-xl mb-1">reach out</p>
            <h1 className="text-4xl md:text-6xl text-ink">Get In Touch</h1>
            <p className="text-ink/60 text-lg mt-3">Connect with The Area Boys</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Email Card */}
            <Card variant="default" className="p-6 -rotate-1">
              <div className="w-12 h-12 border-2 border-ballpoint flex items-center justify-center mb-4">
                <Mail className="w-6 h-6 text-ballpoint" />
              </div>
              <h3 className="text-lg text-ink mb-1">Email Us</h3>
              <p className="text-ink/55 text-sm mb-3">For general questions or just to say hello</p>
              {contactEmail ? (
                <a href={`mailto:${contactEmail}`} className="text-ballpoint underline underline-offset-4 hover:text-stamp transition-colors text-sm">
                  {contactEmail}
                </a>
              ) : (
                <p className="text-ink/35 text-sm">
                  {featureFlags.contact_email ? 'Not set up yet' : 'Email contact is currently unavailable'}
                </p>
              )}
            </Card>

            {/* WhatsApp Card */}
            <Card variant="default" className="p-6 rotate-1">
              <div className="w-12 h-12 border-2 border-uniform flex items-center justify-center mb-4">
                <SocialLinkIcon platform="whatsapp" className="w-6 h-6 text-uniform" />
              </div>
              <h3 className="text-lg text-ink mb-1">WhatsApp Us</h3>
              <p className="text-ink/55 text-sm mb-3">Chat with us on WhatsApp</p>
              {contactPhone && whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-ballpoint underline underline-offset-4 hover:text-stamp transition-colors text-sm">
                  {contactPhone}
                </a>
              ) : (
                <p className="text-ink/35 text-sm">
                  {contactPhone
                    ? 'Use an international phone number with country code'
                    : featureFlags.contact_whatsapp ? 'Not set up yet' : 'WhatsApp contact is currently unavailable'}
                </p>
              )}
            </Card>

            {/* Location Card */}
            <Card variant="default" className="p-6 -rotate-1">
              <div className="w-12 h-12 border-2 border-stamp flex items-center justify-center mb-4">
                <MapPin className="w-6 h-6 text-stamp" />
              </div>
              <h3 className="text-lg text-ink mb-1">Our Location</h3>
              <p className="text-ink/55 text-sm mb-3">Based in Uganda</p>
              <p className="text-ink/70 text-sm">{siteSettings?.address || ''}</p>
            </Card>
          </div>
        </div>
      </section>

      {featureFlags.band_booking && (
        <section className="pb-16 ruled-page">
          <div className="container mx-auto px-4 hole-margin">
            <div className="mx-auto max-w-3xl border-y-2 border-ink/20 py-8">
              <p className="hand text-ballpoint text-xl mb-1">live music for your occasion</p>
              <h2 className="text-3xl md:text-4xl text-ink">Book The Area Boys</h2>
              <p className="mt-3 max-w-2xl text-ink/60">
                Planning an event and want the band to perform? Send us the details and we&apos;ll follow up about availability.
              </p>
              <PerformanceBookingForm />
            </div>
          </div>
        </section>
      )}

      {/* Guestbook Section */}
      {featureFlags.guestbook && <Guestbook
        entries={guestbookEntries.map((e: any) => ({
          id: e.id,
          name: e.name,
          message: e.message,
          isApproved: e.isApproved,
          isPublic: e.isPublic,
          createdAt: e.createdAt,
          replies: e.replies.map((r: any) => ({
            id: r.id,
            name: r.name,
            email: r.email || undefined,
            message: r.message,
            isApproved: r.isApproved,
            isPublic: r.isPublic,
            createdAt: r.createdAt,
          })),
        }))}
        allowSubmissions={true}
        requireApproval={true}
      />}
    </div>
  );
}

// Main page component
export default function ContactPage() {
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <ContactPageContent />
      </main>
    </Suspense>
  );
}
