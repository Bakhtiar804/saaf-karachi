"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Droplets,
  Factory,
  Handshake,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
import {
  GarbageBox,
  MissedBoxAlert,
  PileReport,
  Truck as TruckType,
} from "@/lib/types";
import { MOCK_CONTRACTS, MOCK_HUB_BATCH } from "@/lib/mockData";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface StaffSummary {
  id: string;
  name: string;
  email: string;
  role: string;
  district: string;
  createdAt: string;
}

export default function SuperAdminDashboard() {
  const { data: session } = useSession();
  const adminName = session?.user?.name || "Super Admin";

  const [piles, setPiles] = useState<PileReport[]>([]);
  const [trucks, setTrucks] = useState<TruckType[]>([]);
  const [boxes, setBoxes] = useState<GarbageBox[]>([]);
  const [alerts, setAlerts] = useState<MissedBoxAlert[]>([]);
  const [users, setUsers] = useState<StaffSummary[]>([]);
  const [heatCount, setHeatCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOverview() {
      try {
        const [pilesRes, fleetRes, usersRes, heatRes] = await Promise.all([
          fetch("/api/piles"),
          fetch("/api/fleet/route?district=All"),
          fetch("/api/admin/users"),
          fetch("/api/heat-points"),
        ]);

        if (pilesRes.ok) {
          const d = await pilesRes.json();
          setPiles(d.piles || []);
        }
        if (fleetRes.ok) {
          const d = await fleetRes.json();
          setTrucks(d.trucks || []);
          setBoxes(d.boxes || []);
          setAlerts(d.alerts || []);
        }
        if (usersRes.ok) {
          const d = await usersRes.json();
          setUsers(d.users || []);
        }
        if (heatRes.ok) {
          const d = await heatRes.json();
          setHeatCount(Array.isArray(d.points) ? d.points.length : 0);
        }
      } finally {
        setLoading(false);
      }
    }

    loadOverview();
  }, []);

  const openPiles = piles.filter((p) => p.status !== "cleaned");
  const activeAlerts = alerts.filter((a) => !a.acknowledged);
  const collectedBoxes = boxes.filter((b) => b.status === "collected").length;
  const managerCount = users.filter((u) => u.role === "MANAGER").length;
  const loaderCount = users.filter(
    (u) => u.role === "LOADER" || u.role === "DRIVER"
  ).length;
  const citizenCount = users.filter((u) => u.role === "CITIZEN").length;

  const totalGrossPkr = MOCK_CONTRACTS.reduce(
    (sum, c) => sum + c.grossAmountPkr,
    0
  );
  const totalFeePkr = MOCK_CONTRACTS.reduce(
    (sum, c) => sum + c.platformFeePkr,
    0
  );

  const modules = [
    {
      href: "/fleet",
      title: "Fleet Command",
      desc: "Track all trucks across 7 districts, pin garbage boxes, and dispatch open citizen piles.",
      meta: `${trucks.length} Trucks • ${boxes.length} Boxes`,
      icon: Truck,
      tone: "mint" as const,
    },
    {
      href: "/hub",
      title: "AI Garbage Hub",
      desc: "Weighbridge batch intake & Gemini Waste-to-Value conversion reports.",
      meta: `${MOCK_HUB_BATCH.incomingTons}t Sample Batch`,
      icon: Factory,
      tone: "surface" as const,
    },
    {
      href: "/marketplace",
      title: "Investors & B2B",
      desc: "Offtake contracts, 2–3% platform fee ledger, and investor net profit payouts.",
      meta: `Rs. ${totalFeePkr.toLocaleString()} Fee`,
      icon: Handshake,
      tone: "surface" as const,
    },
    {
      href: "/team",
      title: "Team & Roles",
      desc: "Create city-wide Managers and manage Loaders / Drivers across Karachi.",
      meta: `${managerCount} Managers • ${loaderCount} Loaders`,
      icon: Users,
      tone: "surface" as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <section className="sk-card sk-card--dark p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                Super Admin • City-Wide Control
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sk-primary)] px-3 py-1 text-xs font-semibold text-white">
                All 7 Karachi Districts
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Welcome back, {adminName}
            </h1>
            <p className="max-w-2xl text-sm text-white/75">
              Executive oversight across citizen garbage reports, fleet routes,
              missed-box alerts, AI hub conversions, B2B contracts, and staff
              provisioning.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/team"
              className="sk-btn whitespace-nowrap bg-white text-xs font-semibold text-[var(--sk-forest)] hover:bg-[var(--sk-mint)]"
            >
              <Users className="h-4 w-4" />
              Manage Team
            </Link>
            <Link
              href="/fleet"
              className="sk-btn whitespace-nowrap border border-white/30 bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Truck className="h-4 w-4" />
              Open Fleet Command
            </Link>
          </div>
        </div>
      </section>

      {/* Top KPI Grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--sk-text-secondary)]">
                Open Reports
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sk-radius-sm)] bg-[var(--sk-warning-bg)] text-[var(--sk-warning)]">
                <MapPin className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[var(--sk-forest)]">
              {loading ? "—" : openPiles.length}
            </p>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              {piles.length} total citizen reports logged
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--sk-text-secondary)]">
                Fleet &amp; Alerts
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-[var(--sk-radius-sm)] ${
                  activeAlerts.length > 0
                    ? "bg-[var(--sk-danger-bg)] text-[var(--sk-danger)]"
                    : "bg-[var(--sk-success-bg)] text-[var(--sk-success)]"
                }`}
              >
                {activeAlerts.length > 0 ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <Truck className="h-4 w-4" />
                )}
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[var(--sk-forest)]">
              {loading ? "—" : activeAlerts.length}
            </p>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              {collectedBoxes}/{boxes.length} boxes collected • {trucks.length}{" "}
              trucks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--sk-text-secondary)]">
                Platform Fee (2–3%)
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint)] text-[var(--sk-primary)]">
                <Sparkles className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[var(--sk-primary)]">
              Rs. {totalFeePkr.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              From Rs. {totalGrossPkr.toLocaleString()} gross contracts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--sk-text-secondary)]">
                System Users
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sk-radius-sm)] bg-[var(--sk-info-bg)] text-[var(--sk-info)]">
                <Building2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[var(--sk-forest)]">
              {loading ? "—" : users.length}
            </p>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              {managerCount} managers • {loaderCount} loaders • {citizenCount}{" "}
              citizens
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Command Modules */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link key={mod.href} href={mod.href} className="group block">
              <div
                className={`sk-card sk-card--interactive flex h-full flex-col justify-between p-5 ${
                  mod.tone === "mint" ? "sk-card--mint" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-[var(--sk-radius-sm)] ${
                        mod.tone === "mint"
                          ? "bg-white text-[var(--sk-primary)]"
                          : "bg-[var(--sk-mint)] text-[var(--sk-primary)]"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-[var(--sk-text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--sk-primary)]" />
                  </div>
                  <h2 className="mt-4 text-base font-bold text-[var(--sk-forest)]">
                    {mod.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                    {mod.desc}
                  </p>
                </div>
                <div className="mt-4 border-t border-[var(--sk-border)] pt-3">
                  <span className="text-xs font-semibold text-[var(--sk-primary)]">
                    {mod.meta}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Live Oversight Tables */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Citizen Reports Queue */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">
                Incoming Citizen Reports
              </CardTitle>
              <CardDescription>
                AI-verified piles ready to dispatch from Fleet Command.
              </CardDescription>
            </div>
            <Link
              href="/fleet"
              className="sk-btn sk-btn--outline min-h-8 whitespace-nowrap px-3 py-1 text-xs"
            >
              Dispatch in Fleet
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-[var(--sk-text-secondary)]">
                Loading reports...
              </p>
            ) : piles.length === 0 ? (
              <p className="rounded-[var(--sk-radius-md)] bg-[var(--sk-surface-muted)] p-4 text-sm text-[var(--sk-text-secondary)]">
                No citizen garbage reports submitted yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--sk-border)] text-xs uppercase text-[var(--sk-text-secondary)]">
                    <tr>
                      <th className="py-2 pr-3">Location</th>
                      <th className="py-2 pr-3">District</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sk-border)]">
                    {piles.slice(0, 6).map((pile) => (
                      <tr key={pile.id}>
                        <td className="py-3 pr-3">
                          <span className="block font-medium text-[var(--sk-text)]">
                            {pile.title}
                          </span>
                          {pile.aiAnalysis?.summary && (
                            <span className="block max-w-md truncate text-xs text-[var(--sk-text-secondary)]">
                              {pile.aiAnalysis.summary}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-xs font-medium text-[var(--sk-text)]">
                          {pile.district}
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={
                              pile.status === "cleaned"
                                ? "success"
                                : pile.status === "claimed"
                                  ? "info"
                                  : "warning"
                            }
                          >
                            {pile.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Alerts & Cooling Summary */}
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-[var(--sk-danger)]" />
                Active Missed-Box Alerts ({activeAlerts.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {activeAlerts.length === 0 ? (
                <p className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-success-bg)] px-3 py-2.5 text-xs font-medium text-[var(--sk-success)]">
                  All clear — no unacknowledged missed-box alerts right now.
                </p>
              ) : (
                activeAlerts.slice(0, 4).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-[var(--sk-radius-sm)] border border-[var(--sk-danger)]/25 bg-[var(--sk-danger-bg)] p-3 text-xs"
                  >
                    <p className="font-bold text-[var(--sk-danger)]">
                      Box #{a.boxCode} • District {a.district}
                    </p>
                    <p className="mt-0.5 text-[var(--sk-text)]">{a.message}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Droplets className="h-4 w-4 text-[var(--sk-info)]" />
                City Heat &amp; Water Network
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-2xl font-bold text-[var(--sk-forest)]">
                  {loading ? "—" : heatCount}
                </p>
                <p className="text-xs text-[var(--sk-text-secondary)]">
                  Active Sabeel &amp; shade cooling points
                </p>
              </div>
              <Link
                href="/heat"
                className="sk-btn sk-btn--outline min-h-9 whitespace-nowrap px-3 text-xs"
              >
                View Points
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
