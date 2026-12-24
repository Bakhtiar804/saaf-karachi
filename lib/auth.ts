import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Saaf Karachi Account",
      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "you@karachi.pk",
        },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;

        if (!email || !password) {
          throw new Error("Please enter both email and password.");
        }

        if (!prisma) {
          throw new Error("Database connection is not configured.");
        }

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.passwordHash) {
          throw new Error("Invalid email or password.");
        }

        const valid = verifyPassword(password, user.passwordHash);
        if (!valid) {
          throw new Error("Invalid email or password.");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          district: user.district,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const typedUser = user as {
          id?: string;
          role?: string;
          district?: string;
        };
        token.uid = typedUser.id ?? token.sub;
        token.role = typedUser.role ?? "CITIZEN";
        token.district = typedUser.district ?? "South";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const typedSessionUser = session.user as {
          id?: string;
          role?: string;
          district?: string;
        };
        typedSessionUser.id = token.uid as string;
        typedSessionUser.role = (token.role as string) ?? "CITIZEN";
        typedSessionUser.district = (token.district as string) ?? "South";
      }
      return session;
    },
  },
};
