import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: projectRoot,
  images: {
    remotePatterns: [
      // Vercel Blob public storage — every uploaded photo/audio-artwork URL
      // lives on a per-store subdomain of this pattern. Without this,
      // next/image throws "hostname is not configured" for every image
      // once real uploads start flowing through the fixed media route.
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
      },
    ],
  },
};

export default nextConfig;
