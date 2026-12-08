import type { NextAuthConfig } from 'next-auth';
import { NextResponse } from 'next/server';
import type { UserRole } from './storage';
import { AUTH_CONFIG } from './constants';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      username: string;
      role: UserRole;
      isActive: boolean;
      mustChangePassword: boolean;
      lastLogin?: string | null;
    };
  }

  interface User {
    username: string;
    role: UserRole;
    isActive: boolean;
    mustChangePassword: boolean;
    lastLogin?: string | null;
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    id: string;
    username: string;
    role: UserRole;
    isActive: boolean;
    mustChangePassword: boolean;
    lastLogin?: string | null;
    sessionId?: string;
  }
}

/**
 * Edge-safe half of the auth config: no CredentialsProvider (that needs
 * bcryptjs + a Redis lookup, which have no business running on every
 * middleware-matched request). This is imported by BOTH:
 *   - src/lib/auth.ts (the full config, adds the Credentials provider, used
 *     by API routes/server components)
 *   - src/middleware.ts (route protection, Edge runtime)
 * so both share one definition of "who's allowed where" and one JWT/session
 * shape, instead of the rules living in two places that can drift apart.
 */
export const authConfig = {
  // Resolve the secret explicitly so Node and Edge middleware use the same
  // value, including deployments that still configure NEXTAUTH_SECRET.
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt', maxAge: AUTH_CONFIG.session.maxAge },
  pages: { signIn: '/member/login', error: '/member/login' },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        // This field was declared on the Session type from the start but
        // never actually assigned here — session.user.username has been
        // `undefined` at runtime for every logged-in user. It stayed hidden
        // because most UI falls back to member?.displayName first, which
        // usually succeeds; it only surfaces for accounts with no linked
        // MemberProfile yet, where the username fallback gets hit instead.
        token.username = user.username;
        token.role = user.role;
        token.isActive = user.isActive;
        token.mustChangePassword = user.mustChangePassword;
        token.lastLogin = user.lastLogin;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.username = token.username;
        session.user.role = token.role;
        session.user.isActive = token.isActive;
        session.user.mustChangePassword = token.mustChangePassword === true;
        session.user.lastLogin = token.lastLogin;
      }
      return session;
    },
    // Runs in middleware on every matched request. `auth` is the fully
    // resolved Session (after the session() callback above), so role checks
    // here see the same shape every page/API route sees.
    //
    // Route rules (ported from the previous middleware.ts, which had this
    // logic right but imported the full auth.ts — bcryptjs + Redis calls via
    // the Credentials provider — into the Edge bundle to get it):
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const role = auth?.user?.role;

      const isMemberProtected =
        pathname === '/member/dashboard' ||
        pathname.startsWith('/member/dashboard/') ||
        pathname === '/member/profile' ||
        pathname.startsWith('/member/profile/') ||
        pathname === '/member/photos' ||
        pathname.startsWith('/member/photos/') ||
        pathname === '/member/media' ||
        pathname.startsWith('/member/media/') ||
        pathname === '/member/settings' ||
        pathname.startsWith('/member/settings/') ||
        pathname === '/member/memories' ||
        pathname.startsWith('/member/memories/');

      const isAdminProtected = pathname === '/admin' || pathname.startsWith('/admin/');
      const isAdminLoginPage = pathname === '/admin/login' || pathname.startsWith('/admin/login/');
      const isMemberLoginPage = pathname === '/member/login' || pathname.startsWith('/member/login/');
      const isPasswordChangePage = pathname === '/member/change-password';
      const isPasswordChangeApi = pathname === '/api/members/me/password';
      const isMemberPresenceApi = pathname === '/api/members/me/presence';
      const isMemberAccountApi =
        pathname === '/api/members/me' || pathname.startsWith('/api/members/me/');
      const isMemberMediaApi =
        pathname === '/api/media' ||
        (pathname.startsWith('/api/media/') && !pathname.endsWith('/download'));
      const isMemberProtectedApi =
        (isMemberAccountApi && !isPasswordChangeApi && !isMemberPresenceApi) ||
        isMemberMediaApi;
      const isAuthApi = pathname.startsWith('/api/auth/');
      const isApiRoute = pathname.startsWith('/api/');

      if (isAuthApi) {
        return true;
      }

      if (role === 'MEMBER' && auth?.user?.mustChangePassword) {
        if (isPasswordChangePage || isPasswordChangeApi || isMemberPresenceApi) {
          return true;
        }
        if (isMemberProtected) {
          return NextResponse.redirect(new URL('/member/change-password', request.url));
        }
        if (isApiRoute && isMemberProtectedApi) {
          return NextResponse.json(
            { success: false, error: 'PASSWORD_CHANGE_REQUIRED' },
            { status: 403 }
          );
        }
      }

      if (isPasswordChangePage) {
        if (role === 'MEMBER' && auth?.user?.mustChangePassword) {
          return true;
        }
        const destination =
          role === 'ADMIN'
            ? '/admin/dashboard'
            : role === 'MEMBER'
              ? '/member/dashboard'
              : '/member/login';
        return NextResponse.redirect(new URL(destination, request.url));
      }

      // Bounce an already-logged-in user away from a login page to their dashboard.
      if (isAdminLoginPage || isMemberLoginPage) {
        if (role === 'ADMIN') {
          return NextResponse.redirect(new URL('/admin/dashboard', request.url));
        }
        if (role === 'MEMBER') {
          return NextResponse.redirect(new URL('/member/dashboard', request.url));
        }
        if (isAdminLoginPage) {
          return NextResponse.redirect(new URL('/member/login', request.url));
        }
        return true;
      }

      if (isAdminProtected) {
        if (role !== 'ADMIN') {
          if (role === 'MEMBER') {
            return NextResponse.redirect(new URL('/member/dashboard', request.url));
          }
          return NextResponse.redirect(new URL('/admin/login', request.url));
        }
        return true;
      }

      if (isMemberProtected) {
        if (role !== 'MEMBER' && role !== 'ADMIN') {
          const loginUrl = new URL('/member/login', request.url);
          loginUrl.searchParams.set(
            'callbackUrl',
            `${pathname}${request.nextUrl.search}`
          );
          return NextResponse.redirect(loginUrl);
        }
        return true;
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
