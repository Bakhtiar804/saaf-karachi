"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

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
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-emerald-900/15 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white shadow-sm">
            SK
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-zinc-900">
              Saaf Karachi
            </span>
            <span className="block text-[11px] font-medium text-emerald-700">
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
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-zinc-700 hover:bg-emerald-50 hover:text-emerald-800"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 lg:hidden"
          aria-label="Toggle navigation"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {/* Mobile Nav */}
      {open && (
        <nav className="border-t border-zinc-200 bg-white px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-50 text-zinc-700 hover:bg-emerald-50"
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
        </nav>
      )}
    </header>
  );
}
