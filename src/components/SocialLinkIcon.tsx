import { Globe } from 'lucide-react';
import type { IconType } from 'react-icons';
import { FaLinkedinIn } from 'react-icons/fa6';
import {
  SiDiscord,
  SiFacebook,
  SiGithub,
  SiInstagram,
  SiPinterest,
  SiReddit,
  SiSnapchat,
  SiSoundcloud,
  SiSpotify,
  SiTelegram,
  SiThreads,
  SiTiktok,
  SiTwitch,
  SiWhatsapp,
  SiX,
  SiYoutube,
} from 'react-icons/si';

const PLATFORM_ICONS: Record<string, IconType> = {
  discord: SiDiscord,
  facebook: SiFacebook,
  github: SiGithub,
  instagram: SiInstagram,
  linkedin: FaLinkedinIn,
  pinterest: SiPinterest,
  reddit: SiReddit,
  snapchat: SiSnapchat,
  soundcloud: SiSoundcloud,
  spotify: SiSpotify,
  telegram: SiTelegram,
  threads: SiThreads,
  tiktok: SiTiktok,
  twitch: SiTwitch,
  whatsapp: SiWhatsapp,
  x: SiX,
  youtube: SiYoutube,
};

interface SocialLinkIconProps {
  platform: string;
  className?: string;
}

export default function SocialLinkIcon({ platform, className }: SocialLinkIconProps) {
  const normalizedPlatform = platform.toLowerCase().replace(/[^a-z0-9]/g, '');
  const iconKey = normalizedPlatform.includes('instagram')
    ? 'instagram'
    : normalizedPlatform.includes('whatsapp')
      ? 'whatsapp'
      : normalizedPlatform === 'x' || normalizedPlatform.includes('twitter')
        ? 'x'
        : normalizedPlatform;
  const Icon = PLATFORM_ICONS[iconKey] || Globe;

  return <Icon className={className} aria-hidden="true" focusable="false" />;
}
