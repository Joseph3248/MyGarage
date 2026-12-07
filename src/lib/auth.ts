import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { CredentialsSignin } from "next-auth";
import { db } from "./db";
import { audit } from "./audit";

export const MAX_FAILS = 5;
export const LOCK_MINUTES = 15;

// Códigos que el formulario de login traduce a mensajes claros
class Locked extends CredentialsSignin { code = "locked"; }
class Pending extends CredentialsSignin { code = "pending"; }

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const email = String(raw?.email ?? "").trim().toLowerCase();
        const password = String(raw?.password ?? "");
        if (!email || !password) return null;

        // Bloqueo temporal tras varios intentos fallidos seguidos
        const since = new Date(Date.now() - LOCK_MINUTES * 60_000);
        const fails = await db.loginFailure.count({ where: { email, createdAt: { gte: since } } });
        if (fails >= MAX_FAILS) throw new Locked();

        const user = await db.user.findUnique({ where: { email } });
        const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
        if (!user || !ok) {
          await db.loginFailure.create({ data: { email } });
          if (fails + 1 === MAX_FAILS) await audit(null, "login.locked", `${email} bloqueado ${LOCK_MINUTES} min`);
          return null;
        }
        await db.loginFailure.deleteMany({ where: { email } });
        if (!user.active) throw new Pending();
        return { id: user.id, name: user.name, email: user.email, role: user.role, sv: user.sessionVersion } as never;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.sv = (user as { sv?: number }).sv ?? 0;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as string;
      session.user.sv = (token.sv as number | undefined) ?? 0;
      return session;
    },
  },
});
