"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import {
  Leaf,
  Menu,
  X,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

const PUBLIC_LINKS = [
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#simulator", label: "ROI Simulator" },
  { href: "/#features", label: "Roles" },
];

const CITIZEN_LINKS = [
  { href: "/report", label: "Report Pile", group: "Clean & Cool" },
  { href: "/heat", label: "Heat & Shade", group: "Clean & Cool" },
];

const LOADER_LINKS = [
  { href: "/driver", label: "Loader / Driver", group: "Field Ops" },
  { href: "/daily-collection", label: "Daily Boxes", group: "Field Ops" },
  { href: "/heat", label: "Heat & Shade", group: "Safety" },
];

const MANAGER_LINKS = [
  { href: "/fleet", label: "Fleet", group: "Ops" },
  { href: "/driver", label: "Driver", group: "Ops" },
  { href: "/daily-collection", label: "Daily Boxes", group: "Ops" },
  { href: "/hub", label: "AI Hub", group: "Hub" },
  { href: "/marketplace", label: "B2B", group: "Hub" },
  { href: "/team", label: "Loaders", group: "Team" },
];

const SUPER_ADMIN_LINKS = [
  { href: "/admin", label: "Overview", group: "Admin" },
  { href: "/fleet", label: "Fleet", group: "Ops" },
  { href: "/driver", label: "Driver", group: "Ops" },
  { href: "/daily-collection", label: "Daily Boxes", group: "Ops" },
  { href: "/hub", label: "AI Hub", group: "Hub" },
  { href: "/marketplace", label: "B2B", group: "Hub" },
  { href: "/team", label: "Team", group: "Admin" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  const user = session?.user as
    | { name?: string | null; role?: string }
    | undefined;
  const isLoggedIn = Boolean(user);
  const role = String(user?.role || "CITIZEN");
  const isSuperAdmin = role === "SUPER_ADMIN" || role === "ADMIN";
  const isManager = role === "MANAGER";
  const isLoader = role === "LOADER" || role === "DRIVER";

  const dashboardHref = isSuperAdmin
    ? "/admin"
    : isManager
      ? "/fleet"
      : isLoader
        ? "/driver"
        : "/report";

  const appLinks = isSuperAdmin
    ? SUPER_ADMIN_LINKS
    : isManager
      ? MANAGER_LINKS
      : isLoader
        ? LOADER_LINKS
        : CITIZEN_LINKS;

  const roleLabel = isSuperAdmin
    ? "Super Admin"
    : isManager
      ? "Manager"
      : isLoader
        ? "Loader"
        : user?.name || "Citizen";

  const roleBadgeClass = isSuperAdmin
    ? "sk-badge--info"
    : isManager
      ? "sk-badge--warning"
      : isLoader
        ? "sk-badge--success"
        : "sk-badge--new";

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
          {!isLoggedIn
            ? PUBLIC_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="sk-nav-item px-3 py-1.5 text-sm font-medium"
                >
                  {link.label}
                </Link>
              ))
            : appLinks.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`sk-nav-item px-2.5 py-1.5 text-xs font-medium xl:text-sm xl:px-3 ${
                      active ? "is-active font-semibold" : ""
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
        </nav>

        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <div className="hidden items-center gap-2 sm:flex">
              {pathname === "/" && (
                <Link
                  href={dashboardHref}
                  className="sk-btn sk-btn--primary min-h-9 px-3 py-1 text-xs"
                >
                  Dashboard
                </Link>
              )}
              <span className={`sk-badge ${roleBadgeClass}`}>
                {(isSuperAdmin || isManager) && (
                  <ShieldCheck className="h-3.5 w-3.5" />
                )}
                {roleLabel}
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
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="sk-btn sk-btn--outline min-h-9 px-3 py-1 text-xs"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </Link>
              <Link
                href="/login?mode=signup"
                className="sk-btn sk-btn--primary min-h-9 px-3 py-1 text-xs"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Join
              </Link>
            </div>
          )}

          {/* Mobile Toggle (wrapper div ensures lg:hidden beats unlayered .sk-btn display:inline-flex) */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="sk-btn sk-btn--outline min-h-9 px-2.5 py-1.5"
              aria-label="Toggle navigation"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {open && (
        <nav className="border-t border-[var(--sk-border)] bg-[var(--sk-surface)] px-4 py-3 lg:hidden">
          {!isLoggedIn ? (
            <div className="space-y-2">
              {PUBLIC_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="sk-nav-item block bg-[var(--sk-surface-muted)] px-3 py-2 text-sm font-medium"
                >
                  {link.label}
                </Link>
              ))}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="sk-btn sk-btn--outline text-xs"
                >
                  Sign In
                </Link>
                <Link
                  href="/login?mode=signup"
                  onClick={() => setOpen(false)}
                  className="sk-btn sk-btn--primary text-xs"
                >
                  Join Citizen
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {appLinks.map((link) => {
                  const active = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className={`sk-nav-item px-3 py-2 text-sm font-medium ${
                        active
                          ? "is-active font-semibold"
                          : "bg-[var(--sk-surface-muted)]"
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
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="sk-btn sk-btn--outline w-full text-xs"
                >
                  Sign Out ({roleLabel})
                </button>
              </div>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
