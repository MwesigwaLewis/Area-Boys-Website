import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { GoogleAnalytics } from '@next/third-parties/google';
import { Footer, Header } from '@/components/layout';
import { SiteBootSequence } from '@/components/layout/SiteBootSequence';
import { SITE_CONFIG } from '@/lib/constants';
import { getNavigation } from '@/lib/db-helpers';
import { getPublicSiteConfig, type PublicBrandSettings } from '@/lib/public-site-config';

export const dynamic = 'force-dynamic';

function getAbsoluteUrl(value: string | undefined, fallback: string) {
  try {
    const url = new URL(value || fallback, SITE_CONFIG.url);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Unsupported asset URL protocol');
    return url.toString();
  } catch {
    return new URL(fallback, SITE_CONFIG.url).toString();
  }
}

function getHexRgb(value: string | undefined, fallback: string) {
  const color = getHexColor(value, fallback);
  return `${parseInt(color.slice(1, 3), 16)} ${parseInt(color.slice(3, 5), 16)} ${parseInt(color.slice(5, 7), 16)}`;
}

function getHexColor(value: string | undefined, fallback: string) {
  return value && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

export async function generateMetadata(): Promise<Metadata> {
  const { siteSettings, seoSettings } = await getPublicSiteConfig();
  const siteName = siteSettings?.siteName || SITE_CONFIG.name;
  const tagline = siteSettings?.siteTagline || SITE_CONFIG.tagline;
  const description = seoSettings?.description || siteSettings?.siteDescription || SITE_CONFIG.description;
  const title = seoSettings?.title || `${siteName} | ${tagline}`;
  const shareTitle = seoSettings?.ogTitle || title;
  const shareDescription = seoSettings?.ogDescription || description;
  const shareImage = getAbsoluteUrl(seoSettings?.ogImage, '/images/og-image.jpg');
  const indexable = seoSettings?.isIndexable ?? true;
  const keywords = seoSettings?.keywords
    ?.split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean);
  const verification = siteSettings?.googleVerification ?? process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION;

  return {
    metadataBase: new URL(SITE_CONFIG.url),
    title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    authors: [{ name: siteName }],
    creator: siteName,
    publisher: siteName,
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName,
      title: shareTitle,
      description: shareDescription,
      images: [{ url: shareImage, width: 1200, height: 630, alt: siteName }],
    },
    twitter: {
      card: seoSettings?.twitterCard === 'summary' ? 'summary' : 'summary_large_image',
      title: shareTitle,
      description: shareDescription,
      images: [shareImage],
      creator: '@TheAreaBoyz',
    },
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: {
        index: indexable,
        follow: indexable,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: '/logo.png',
      shortcut: '/logo.png',
      apple: '/logo.png',
    },
    ...(verification ? { verification: { google: verification } } : {}),
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { siteSettings } = await getPublicSiteConfig();
  return {
    themeColor: getHexColor(siteSettings?.primaryColor, '#E4D6AC'),
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const showBootSequence = cookieStore.get('area-boys-booted')?.value !== '1';
  const [{ featureFlags, siteSettings }, mainNavigation, footerNavigation] = await Promise.all([
    getPublicSiteConfig(),
    getNavigation('main'),
    getNavigation('footer'),
  ]);
  const siteName = siteSettings?.siteName || SITE_CONFIG.name;
  const siteDescription = siteSettings?.siteDescription || SITE_CONFIG.description;
  const brandSettings: PublicBrandSettings | null = siteSettings ? {
    siteName: siteSettings.siteName,
    siteTagline: siteSettings.siteTagline,
    siteDescription: siteSettings.siteDescription,
    logoUrl: siteSettings.logoUrl,
  } : null;
  const logo = getAbsoluteUrl('/logo.png', '/logo.png');
  const analyticsId = siteSettings?.googleAnalytics ?? process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS;
  const validAnalyticsId = analyticsId && /^G-[A-Z0-9]+$/i.test(analyticsId) ? analyticsId : undefined;
  if (analyticsId && !validAnalyticsId) console.error('Invalid Google Analytics ID in site settings');
  const primaryColor = getHexColor(siteSettings?.primaryColor, '#2A2419');
  const secondaryColor = getHexColor(siteSettings?.secondaryColor, '#F3EAD1');
  const accentColor = getHexColor(siteSettings?.accentColor, '#A63A2E');
  const primaryRgb = getHexRgb(siteSettings?.primaryColor, '#2A2419');
  const accentRgb = getHexRgb(siteSettings?.accentColor, '#A63A2E');
  const themeStyle = {
    '--site-primary': primaryColor,
    '--site-primary-rgb': primaryRgb,
    '--site-secondary': secondaryColor,
    '--site-secondary-rgb': getHexRgb(siteSettings?.secondaryColor, '#F3EAD1'),
    '--site-accent': accentColor,
    '--site-accent-rgb': accentRgb,
    '--ink': primaryColor,
    '--ink-soft': `rgb(${primaryRgb} / 0.62)`,
    '--ink-faint': `rgb(${primaryRgb} / 0.38)`,
    '--paper': secondaryColor,
    '--paper-light': secondaryColor,
    '--stamp': accentColor,
    '--stamp-light': `rgb(${accentRgb} / 0.12)`,
    '--hole': `rgb(${primaryRgb} / 0.14)`,
  } as React.CSSProperties;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'MusicGroup',
    name: siteName,
    description: siteDescription,
    url: SITE_CONFIG.url,
    logo,
    sameAs: [],
    member: [],
  };

  return (
    <div className="min-h-screen bg-paper" style={themeStyle}>
      <Header featureFlags={featureFlags} siteSettings={brandSettings} navigation={mainNavigation} />
      <SiteBootSequence show={showBootSequence} siteName={siteName} />
      {children}
      <Footer featureFlags={featureFlags} siteSettings={brandSettings} navigation={footerNavigation} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
      />
      {validAnalyticsId && <GoogleAnalytics gaId={validAnalyticsId} />}
    </div>
  );
}
