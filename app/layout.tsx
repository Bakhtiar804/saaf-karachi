import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import AuthProvider from "@/components/AuthProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Saaf Karachi | Clean & Cool Circular Waste OS",
  description:
    "Citizen pile reporting, volunteer clean-ups, heat-safety map, district truck & missed-box tracking, AI Garbage Hub, and B2B investor marketplace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="sk-app min-h-full flex flex-col">
        <AuthProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
            {children}
          </main>
          <footer className="border-t border-[var(--sk-border)] bg-[var(--sk-surface)] py-4 text-center text-xs text-[var(--sk-text-secondary)]">
            Saaf Karachi — Clean Streets. Cool Neighborhoods. Circular Waste Economy.
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
