import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Anton, IBM_Plex_Mono, Caveat } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { Providers } from '@/components/layout/Providers';
import { SITE_CONFIG } from '@/lib/constants';

const display = Anton({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' });
const body = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-body', display: 'swap' });
const hand = Caveat({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-hand', display: 'swap' });

export const metadata: Metadata = {
  title: { default: `${SITE_CONFIG.name} | ${SITE_CONFIG.tagline}`, template: `%s | ${SITE_CONFIG.name}` },
  description: SITE_CONFIG.description,
  keywords: ['The Area Boys', 'band', 'music', 'school', 'friends', 'S4', 'students'],
  authors: [{ name: 'The Area Boys' }],
  creator: 'The Area Boys',
  publisher: 'The Area Boys',
  openGraph: { type: 'website', locale: 'en_US', siteName: SITE_CONFIG.name },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
  icons: { icon: '/favicon.ico', shortcut: '/favicon-16x16.png', apple: '/apple-touch-icon.png' },
  manifest: '/site.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#E4D6AC', width: 'device-width', initialScale: 1, maximumScale: 5, userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={cn(body.className, display.variable, hand.variable, 'min-h-screen')}>
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
