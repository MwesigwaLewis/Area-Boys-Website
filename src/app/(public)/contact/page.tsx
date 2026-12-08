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
              <p className="text-ink/70 text-sm">{siteSettings?.address || 'Kampala, Uganda'}</p>
            </Card>
          </div>
        </div>
      </section>

      {featureFlags.band_booking && (
        <section className="pb-8 pt-4 ruled-page">
          <div className="container mx-auto px-4 hole-margin">
            <PerformanceBookingForm />
          </div>
        </section>
      )}

      {/* Guestbook Section */}
      {featureFlags.guestbook && <Guestbook
        entries={[]}
        allowSubmissions={true}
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
