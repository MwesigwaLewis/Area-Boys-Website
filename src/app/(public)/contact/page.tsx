import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Guestbook } from '@/components/sections';
import { Card } from '@/components/ui';
import { Mail, Phone, MapPin } from 'lucide-react';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Opening the mailbox...</p>
      </div>
    </div>
  );
}

// Async component
async function ContactPageContent() {
  const { featureFlags, siteSettings } = await getPublicSiteConfig();
  if (!featureFlags.contact) notFound();

  const guestbookEntries = featureFlags.guestbook ? await db.guestbookEntry.findMany({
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
              <p className="text-ink/55 text-sm mb-3">For bookings, inquiries, or just to say hello</p>
              {siteSettings?.contactEmail ? (
                <a href={`mailto:${siteSettings.contactEmail}`} className="text-ballpoint underline underline-offset-4 hover:text-stamp transition-colors text-sm">
                  {siteSettings.contactEmail}
                </a>
              ) : (
                <p className="text-ink/35 text-sm">Not set up yet</p>
              )}
            </Card>

            {/* Phone Card */}
            <Card variant="default" className="p-6 rotate-1">
              <div className="w-12 h-12 border-2 border-uniform flex items-center justify-center mb-4">
                <Phone className="w-6 h-6 text-uniform" />
              </div>
              <h3 className="text-lg text-ink mb-1">Call Us</h3>
              <p className="text-ink/55 text-sm mb-3">For urgent matters</p>
              {siteSettings?.contactPhone ? (
                <a href={`tel:${siteSettings.contactPhone}`} className="text-ballpoint underline underline-offset-4 hover:text-stamp transition-colors text-sm">
                  {siteSettings.contactPhone}
                </a>
              ) : (
                <p className="text-ink/35 text-sm">Not set up yet</p>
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

      {/* Guestbook Section */}
      {featureFlags.guestbook && <Guestbook
        entries={guestbookEntries.map((e: any) => ({
          id: e.id,
          name: e.name,
          email: e.email || undefined,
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
