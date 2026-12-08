import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { sessionStorage, userStorage, User } from './storage';
import type { UserRole } from './storage';
import { authConfig } from './auth.config';
import { AUTH_CONFIG } from './constants';

/**
 * Authentication architecture:
 *   NextAuth -> JWT session -> Upstash Redis stores users/account/application data.
 * Sessions are JWT-based and stateless; no custom server-side session store is used.
 *
 * This full config extends the shared authConfig (src/lib/auth.config.ts) with
 * the actual CredentialsProvider — kept out of the Edge-run middleware bundle,
 * see the comment there for why.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id!;
        token.username = user.username;
        token.role = user.role;
        token.isActive = user.isActive;
        token.mustChangePassword = user.mustChangePassword;
        token.lastLogin = user.lastLogin;
      } else if (trigger === 'update' && token.id) {
        const currentUser = await userStorage.findById(token.id);
        if (!currentUser) {
          throw new Error('Cannot refresh session for a missing user');
        }
        token.username = currentUser.username;
        token.role = currentUser.role;
        token.isActive = currentUser.isActive;
        token.mustChangePassword = currentUser.mustChangePassword === true;
        token.lastLogin = currentUser.lastLogin ?? undefined;
      }

      if (token.role === 'MEMBER' && typeof token.id === 'string') {
        if (!token.sessionId) token.sessionId = randomUUID();
        const expires = new Date(Date.now() + AUTH_CONFIG.session.maxAge * 1000).toISOString();
        await sessionStorage.trackJwtSession(token.sessionId, token.id, expires);
      }

      return token;
    },
  },
  events: {
    async signOut(message) {
      if (!('token' in message) || typeof message.token?.sessionId !== 'string') return;

      const activeSession = await sessionStorage.findByToken(message.token.sessionId);
      if (activeSession) await sessionStorage.delete(activeSession.id);
    },
  },
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const username = credentials?.username;
        const password = credentials?.password;
        if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
          return null;
        }
        const identifier = username.trim();
        const adminUsername = process.env.ADMIN_USERNAME;
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;
        const isConfiguredAdmin =
          [adminUsername, adminEmail].some(
            (configuredIdentifier) =>
              configuredIdentifier?.toLowerCase() === identifier.toLowerCase()
          ) &&
          !!adminPassword &&
          Buffer.byteLength(password) === Buffer.byteLength(adminPassword) &&
          timingSafeEqual(Buffer.from(password), Buffer.from(adminPassword));

        if (isConfiguredAdmin) {
          return {
            id: 'environment-admin',
            email: adminEmail || null,
            username: adminUsername || adminEmail || identifier,
            role: 'ADMIN',
            isActive: true,
            mustChangePassword: false,
            lastLogin: null,
          };
        }

        const userByUsername = await userStorage.findByUsername(identifier);
        const userByEmail = userByUsername
          ? null
          : await userStorage.findByEmail(identifier);
        const user =
          userByUsername ??
          userByEmail ??
          (await userStorage.findByEmail(identifier.toLowerCase()));
        if (!user || !user.isActive) {
          return null;
        }
        const isPasswordValid = await bcrypt.compare(
          password,
          user.passwordHash
        );
        if (!isPasswordValid) {
          return null;
        }
        // Capture the previous login time before overwriting it, so "last
        // login" in the UI reflects the prior session, not this one.
        const previousLastLogin = user.lastLogin ?? null;
        await userStorage.update(user.id, { lastLogin: new Date().toISOString() });
        return {
          id: user.id,
          email: user.email,
          username: user.username,
          role: user.role,
          isActive: user.isActive,
          mustChangePassword: user.mustChangePassword === true,
          lastLogin: previousLastLogin,
        };
      },
    }),
  ],
});

export async function getCurrentUser() {
  const session = await auth();
  return session?.user;
}

export async function isAuthenticated() {
  const user = await getCurrentUser();
  return !!user;
}

export async function isAdmin() {
  const user = await getCurrentUser();
  return user?.role === 'ADMIN';
}

export async function isMember() {
  const user = await getCurrentUser();
  return user?.role === 'MEMBER';
}

export async function canEditMember(userId: string, targetMemberId: string) {
  const user = await getCurrentUser();
  if (user?.role === 'ADMIN') return true;
  if (user?.role === 'MEMBER' && user.id === targetMemberId) return true;
  return false;
}

export async function createUser(data: {
  username: string;
  email?: string;
  password: string;
  role?: UserRole;
  isActive?: boolean;
}) {
  const hashedPassword = await bcrypt.hash(data.password, 12);
  // Let the storage layer generate the id and timestamps (single ID strategy).
  return userStorage.create({
    username: data.username,
    email: data.email,
    passwordHash: hashedPassword,
    initialPasswordHash: data.role === 'ADMIN' ? undefined : hashedPassword,
    mustChangePassword: data.role !== 'ADMIN',
    role: data.role || 'MEMBER',
    isActive: data.isActive !== undefined ? data.isActive : true,
    lastLogin: null,
  });
}

export async function getUserById(id: string) {
  return userStorage.findById(id);
}

export async function getUserByUsername(username: string) {
  return userStorage.findByUsername(username);
}

export async function getUserByEmail(email: string) {
  return userStorage.findByEmail(email);
}

export async function updateUser(id: string, data: Partial<User>) {
  return userStorage.update(id, data);
}

export async function deleteUser(id: string) {
  await userStorage.delete(id);
}

export async function listUsers() {
  return userStorage.list();
}