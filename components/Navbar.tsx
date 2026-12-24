"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { Leaf, Menu, X, LogIn, LogOut } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Report Pile", group: "Clean & Cool" },
  { href: "/volunteer", label: "Volunteer", group: "Clean & Cool" },
  { href: "/heat", label: "Heat & Shade", group: "Clean & Cool" },
  { href: "/fleet", label: "Fleet Command", group: "Fleet Ops" },
  { href: "/driver", label: "Driver Portal", group: "Fleet Ops" },
  { href: "/hub", label: "AI Hub", group: "Hub & B2B" },
  { href: "/marketplace", label: "Investors & B2B", group: "Hub & B2B" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--sk-border)] bg-[var(--sk-surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sk-radius-sm)] bg-[var(--sk-primary)] text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-[var(--sk-text)]">
              Saaf Karachi
            </span>
            <span className="block text-[11px] font-medium text-[var(--sk-primary)]">
              Clean &amp; Cool Circular OS
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`sk-nav-item px-3 py-1.5 text-sm font-medium ${
                  active ? "is-active font-semibold" : ""
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {session?.user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="sk-badge sk-badge--new">
                {session.user.name}
              </span>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="sk-btn sk-btn--outline min-h-9 px-3 py-1 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="sk-btn sk-btn--secondary hidden min-h-9 px-3 py-1 text-xs sm:inline-flex"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </Link>
          )}

          {/* Mobile Toggle */}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="sk-btn sk-btn--outline min-h-9 px-2.5 py-1.5 lg:hidden"
            aria-label="Toggle navigation"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {open && (
        <nav className="border-t border-[var(--sk-border)] bg-[var(--sk-surface)] px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`sk-nav-item px-3 py-2 text-sm font-medium ${
                    active ? "is-active font-semibold" : "bg-[var(--sk-surface-muted)]"
                  }`}
                >
                  <span className="block text-[10px] uppercase tracking-wider opacity-70">
                    {link.group}
                  </span>
                  {link.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 border-t border-[var(--sk-border)] pt-3">
            {session?.user ? (
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="sk-btn sk-btn--outline w-full text-xs"
              >
                Sign Out ({session.user.name})
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="sk-btn sk-btn--primary w-full text-xs"
              >
                Sign In / Switch Role
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
