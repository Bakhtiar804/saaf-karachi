import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET || "saaf-karachi-dev-secret-change-me",
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Saaf Karachi Account",
      credentials: {
        name: { label: "Name", type: "text", placeholder: "Ayesha Khan" },
        email: { label: "Email", type: "email", placeholder: "ayesha@karachi.pk" },
        role: { label: "Role", type: "text", placeholder: "CITIZEN" },
        district: { label: "District", type: "text", placeholder: "South" },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null;
        return {
          id: credentials.email,
          name: credentials.name || credentials.email.split("@")[0],
          email: credentials.email,
          role: credentials.role || "CITIZEN",
          district: credentials.district || "South",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role ?? "CITIZEN";
        token.district = (user as { district?: string }).district ?? "South";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { district?: string }).district =
          token.district as string;
      }
      return session;
    },
  },
};
