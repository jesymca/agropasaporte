import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || 'placeholder-google-id',
      clientSecret: process.env.AUTH_GOOGLE_SECRET || 'placeholder-google-secret',
    }),
    Credentials({
      id: 'super-admin',
      name: 'Acceso Institucional Super Admin',
      credentials: {
        username: { label: 'Usuario', type: 'text' },
        password: { label: 'Clave', type: 'password' },
      },
      async authorize(credentials) {
        await ensureDatabaseReady();
        const validUser = process.env.SUPER_ADMIN_USER || 'CIENCIA_TECNOLOGIA';
        const validPass = process.env.SUPER_ADMIN_PASS || 'CYT_01012023';

        if (
          credentials?.username === validUser &&
          credentials?.password === validPass
        ) {
          return {
            id: 'super-admin-cyt',
            name: 'Super Administrador Ciencia y Tecnología',
            email: 'admin@agropasaporte.gob.ve',
            role: 'SUPER_ADMIN',
          };
        }
        return null;
      },
    }),
    Credentials({
      id: 'producer-access',
      name: 'Acceso Productor (Email)',
      credentials: {
        email: { label: 'Correo electrónico', type: 'email' },
        name: { label: 'Nombre o Finca', type: 'text' },
      },
      async authorize(credentials) {
        await ensureDatabaseReady();
        const email = String(credentials?.email || '').trim().toLowerCase();
        if (!email || !email.includes('@')) return null;

        let existing = await db.query.users.findFirst({
          where: eq(users.email, email),
        });

        if (!existing) {
          const id = crypto.randomUUID();
          await db.insert(users).values({
            id,
            name: String(credentials?.name || '').trim() || email.split('@')[0],
            email,
            role: 'PRODUCER',
            activo: true,
            emailContacto: email,
          });
          existing = await db.query.users.findFirst({
            where: eq(users.email, email),
          });
        }

        if (!existing || !existing.activo) return null;

        return {
          id: existing.id,
          name: existing.name || 'Productor',
          email: existing.email,
          role: existing.role,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      await ensureDatabaseReady();
      if (account?.provider === 'google' && user.email) {
        const existing = await db.query.users.findFirst({
          where: eq(users.email, user.email),
        });

        if (!existing) {
          await db.insert(users).values({
            id: crypto.randomUUID(),
            name: user.name || 'Productor',
            email: user.email,
            image: user.image,
            role: 'PRODUCER',
            activo: true,
            emailContacto: user.email,
          });
        } else if (!existing.activo) {
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role || 'PRODUCER';
      }
      // Solo consultar Turso si aún falta el ID en el JWT (evita consultas redundantes en cada request)
      if (!token.id && token.email && token.role !== 'SUPER_ADMIN') {
        await ensureDatabaseReady();
        const dbUser = await db.query.users.findFirst({
          where: eq(users.email, token.email),
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string; role?: string }).id =
          (token.id as string) || 'super-admin-cyt';
        (session.user as { id?: string; role?: string }).role =
          (token.role as string) || 'PRODUCER';
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  trustHost: true,
});
