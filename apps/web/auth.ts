import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';

import { env } from '@/lib/env';
import { isLegacySha256, verifyPassword } from '@/server/auth/password';
import { getUserForSignIn } from '@/server/queries/auth';

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: env.AUTH_SECRET,
  trustHost: env.AUTH_TRUST_HOST,
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    Credentials({
      name: 'Demo credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);

        if (!parsed.success) {
          return null;
        }

        const demoEmail = env.DEMO_USER_EMAIL?.toLowerCase();
        const demoPassword = env.DEMO_USER_PASSWORD;

        try {
          const user = await getUserForSignIn(parsed.data.email);

          if (user) {
            const passwordValid = isLegacySha256(user.password_hash)
              ? false
              : verifyPassword(parsed.data.password, user.password_hash);

            if (passwordValid) {
              return {
                id: user.id,
                email: user.email,
                name: user.full_name,
                orgId: user.org_id,
                role: user.role,
              };
            }
          }
        } catch (error) {
          console.error('Credentials lookup failed, falling back to demo auth.', error);
        }

        if (
          env.DEMO_AUTH_ENABLED &&
          demoEmail &&
          demoPassword &&
          parsed.data.email.toLowerCase() === demoEmail &&
          parsed.data.password === demoPassword
        ) {
          return {
            id: '00000000-0000-0000-0000-000000000010',
            email: demoEmail,
            name: 'Demo User',
            orgId: '00000000-0000-0000-0000-000000000001',
            role: 'owner',
          };
        }

        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.orgId = user.orgId;
        token.role = user.role;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? '';
        session.user.orgId = typeof token.orgId === 'string' ? token.orgId : '';
        session.user.role = typeof token.role === 'string' ? token.role : 'viewer';
      }

      return session;
    },
  },
});
