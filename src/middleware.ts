import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth.config';

/**
 * Centralized authorization for protected pages, APIs, and forced password changes.
 *
 * This intentionally uses the edge-safe authConfig (no CredentialsProvider,
 * so no bcryptjs or Redis calls get bundled into Edge middleware) rather than
 * importing the full auth.ts. All the actual "who can go where" logic lives
 * in authConfig.callbacks.authorized, so this file and every page/API route
 * that calls auth() share one definition of the rules instead of two that
 * can drift apart.
 */
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: [
    '/admin/:path*',
    '/member/:path*',
    {
      source: '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
      has: [{ type: 'cookie', key: 'authjs.session-token' }],
    },
    {
      source: '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
      has: [{ type: 'cookie', key: '__Secure-authjs.session-token' }],
    },
  ],
};
