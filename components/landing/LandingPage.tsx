"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import {
  ArrowRight,
  BellRing,
  Camera,
  Droplets,
  Factory,
  Leaf,
  Lock,
  Recycle,
  ShieldCheck,
  Sparkles,
  Sun,
  Trees,
  TrendingUp,
  Truck,
} from "lucide-react";

type PreviewTab = "ai" | "fleet" | "heat" | "roi";

const PREVIEW_TABS: { id: PreviewTab; label: string; icon: typeof Sparkles }[] = [
  { id: "ai", label: "Gemini AI Scan", icon: Sparkles },
  { id: "fleet", label: "Missed-Box Alert", icon: Truck },
  { id: "heat", label: "Heat & Sabeel", icon: Sun },
  { id: "roi", label: "2–3% ROI Split", icon: TrendingUp },
];

type WasteCategory = "all" | "energy" | "recycling" | "organic" | "water";

const WASTE_STREAMS: {
  material: string;
  process: string;
  output: string;
  buyer: string;
  category: Exclude<WasteCategory, "all">;
}[] = [
  {
    material: "Food & Kitchen Waste",
    process: "Anaerobic Digestion",
    output: "Biogas, Electricity & Fertilizer",
    buyer: "Fertilizer & Power Units",
    category: "energy",
  },
  {
    material: "PET / HDPE Plastic",
    process: "Mechanical Recycling",
    output: "Flakes, Pellets & Boards",
    buyer: "Packaging & Pipe Makers",
    category: "recycling",
  },
  {
    material: "Mixed / Multilayer Plastic",
    process: "Pyrolysis Cracking",
    output: "Pyrolysis Oil & Syngas",
    buyer: "Cement & Brick Kilns",
    category: "energy",
  },
  {
    material: "Garden & Market Organics",
    process: "Composting & BSF",
    output: "Compost & Animal Feed",
    buyer: "Agro-Farms & Nurseries",
    category: "organic",
  },
  {
    material: "Construction (C&D) Waste",
    process: "Crushing & Screening",
    output: "Recycled Aggregates & Pavers",
    buyer: "Road & Real Estate Firms",
    category: "recycling",
  },
  {
    material: "Sewage & Greywater",
    process: "MBR / RO Recycling",
    output: "Industrial & Park Water",
    buyer: "SITE / Korangi Mills & Parks",
    category: "water",
  },
  {
    material: "Used Cooking Oil",
    process: "Transesterification",
    output: "Biodiesel & Glycerine",
    buyer: "Transport & Generator Fleets",
    category: "energy",
  },
  {
    material: "E-Waste & Textile",
    process: "Recovery & Upcycling",
    output: "PCBs, Metals & Cotton Fiber",
    buyer: "Refurbishers & Textile Mills",
    category: "recycling",
  },
];

const HUB_STREAMS = [
  { label: "Organic & Food Waste", share: 0.4, ratePerTon: 40000, color: "var(--sk-primary)" },
  { label: "Construction (C&D)", share: 0.2, ratePerTon: 47500, color: "var(--sk-forest)" },
  { label: "Paper, Textile & Glass", share: 0.15, ratePerTon: 73333, color: "var(--sk-secondary)" },
  { label: "RDF & Pyrolysis Plastic", share: 0.15, ratePerTon: 60000, color: "var(--sk-info)" },
  { label: "Sorted Plastic (PET/HDPE)", share: 0.1, ratePerTon: 190000, color: "var(--sk-amber)" },
];

export default function LandingPage() {
  const { data: session } = useSession();
  const [activePreview, setActivePreview] = useState<PreviewTab>("ai");
  const [tons, setTons] = useState<number>(10);
  const [feePercent, setFeePercent] = useState<number>(2.5);
  const [wasteCat, setWasteCat] = useState<WasteCategory>("all");

  const loggedInUser = session?.user as { role?: string } | undefined;
  const userRole = String(loggedInUser?.role || "");
  const dashboardHref =
    userRole === "SUPER_ADMIN" || userRole === "ADMIN"
      ? "/admin"
      : userRole === "MANAGER"
        ? "/fleet"
        : userRole === "LOADER" || userRole === "DRIVER"
          ? "/driver"
          : "/report";

  const streamBreakdown = HUB_STREAMS.map((s) => {
    const streamTons = tons * s.share;
    const revenue = Math.round(streamTons * s.ratePerTon);
    return { ...s, streamTons, revenue };
  });

  const grossValue = streamBreakdown.reduce((acc, s) => acc + s.revenue, 0);
  const platformFee = Math.round((grossValue * feePercent) / 100);
  const investorNet = grossValue - platformFee;
  const landfillDiverted = Math.round(tons * 0.85 * 10) / 10;

  const filteredStreams =
    wasteCat === "all"
      ? WASTE_STREAMS
      : WASTE_STREAMS.filter((w) => w.category === wasteCat);

  return (
    <div className="space-y-16 pb-10">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-[var(--sk-radius-xl)] border border-[var(--sk-border)] bg-[var(--sk-surface)] p-6 shadow-[var(--sk-shadow-md)] sm:p-10 lg:p-12">
        {/* Soft mint decorative ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-70 blur-3xl"
          style={{ background: "var(--sk-mint)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full opacity-50 blur-3xl"
          style={{ background: "var(--sk-info-bg)" }}
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          {/* Left copy */}
          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="sk-badge sk-badge--new">
                <Leaf className="h-3.5 w-3.5" />
                7 Karachi Districts
              </span>
              <span className="sk-badge sk-badge--warning">
                <Sun className="h-3.5 w-3.5" />
                Live Heat Alert • 42°C
              </span>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--sk-forest)] sm:text-5xl">
              Clean Streets.{" "}
              <span className="text-[var(--sk-primary)]">
                Cool Neighborhoods.
              </span>{" "}
              Circular Value.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--sk-text-secondary)]">
              Saaf Karachi connects citizens, loaders/drivers, managers, and AI
              sorting hubs to turn urban waste into verified industrial value —
              while keeping families safe from extreme heat.
            </p>

            <div className="flex flex-wrap gap-3">
              {loggedInUser ? (
                <Link
                  href={dashboardHref}
                  className="sk-btn sk-btn--primary px-6 py-3 text-sm"
                >
                  Go to My Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login?mode=signup"
                    className="sk-btn sk-btn--primary px-6 py-3 text-sm"
                  >
                    Join as Citizen
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="sk-btn sk-btn--outline px-6 py-3 text-sm"
                  >
                    <Lock className="h-4 w-4" />
                    Sign In to Portal
                  </Link>
                </>
              )}
            </div>

            {/* Quick Proof Stats */}
            <div className="grid grid-cols-3 gap-4 border-t border-[var(--sk-border)] pt-5">
              <div>
                <p className="text-xl font-bold text-[var(--sk-forest)] sm:text-2xl">
                  19+
                </p>
                <p className="text-xs text-[var(--sk-text-secondary)]">
                  Waste Streams
                </p>
              </div>
              <div>
                <p className="text-xl font-bold text-[var(--sk-primary)] sm:text-2xl">
                  85%
                </p>
                <p className="text-xs text-[var(--sk-text-secondary)]">
                  Landfill Diverted
                </p>
              </div>
              <div>
                <p className="text-xl font-bold text-[var(--sk-forest)] sm:text-2xl">
                  2–3%
                </p>
                <p className="text-xs text-[var(--sk-text-secondary)]">
                  Platform Fee Model
                </p>
              </div>
            </div>
          </div>

          {/* Right Interactive Live System Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border)] bg-[var(--sk-background)] p-4 shadow-[var(--sk-shadow-sm)] sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--sk-text-secondary)]">
                  Interactive System Preview
                </span>
                <span className="sk-badge sk-badge--success">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--sk-success)]" />
                  Login required for live access
                </span>
              </div>

              {/* Tab switcher */}
              <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PREVIEW_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activePreview === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePreview(tab.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-[var(--sk-radius-sm)] border px-2.5 py-2 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--sk-primary)] bg-[var(--sk-primary)] text-white shadow-sm"
                          : "border-[var(--sk-border)] bg-[var(--sk-surface)] text-[var(--sk-text)] hover:border-[var(--sk-border-hover)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic preview card */}
              <div className="min-h-[230px] rounded-[var(--sk-radius-md)] border border-[var(--sk-border)] bg-[var(--sk-surface)] p-5">
                {activePreview === "ai" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--sk-primary)]">
                        <Sparkles className="h-4 w-4" />
                        Gemini Vision Verification
                      </span>
                      <span className="sk-badge sk-badge--success">
                        Verified Waste
                      </span>
                    </div>
                    <p className="text-sm text-[var(--sk-text-secondary)]">
                      Every uploaded photo is checked to block fake/non-waste
                      uploads (like QR codes or screenshots) before extracting
                      recyclable value.
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint-light)] p-3 text-xs">
                        <span className="font-bold text-[var(--sk-forest)]">
                          PET / HDPE Plastic (35%)
                        </span>
                        <span className="mt-0.5 block text-[var(--sk-primary)]">
                          Flakes &amp; Pellets • Recyclable
                        </span>
                      </div>
                      <div className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint-light)] p-3 text-xs">
                        <span className="font-bold text-[var(--sk-forest)]">
                          Food &amp; Organics (45%)
                        </span>
                        <span className="mt-0.5 block text-[var(--sk-primary)]">
                          Biogas &amp; Fertilizer • Recyclable
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activePreview === "fleet" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--sk-danger)]">
                        <BellRing className="h-4 w-4" />
                        Geofence Missed-Box Alert
                      </span>
                      <span className="sk-badge sk-badge--danger">
                        Action Needed
                      </span>
                    </div>
                    <p className="text-sm text-[var(--sk-text-secondary)]">
                      If a truck crosses any pinned garbage box without marking
                      it collected, an instant alert fires to both the driver
                      and District Command.
                    </p>
                    <div className="rounded-[var(--sk-radius-sm)] border border-[var(--sk-danger)]/30 bg-[var(--sk-danger-bg)] p-3 text-xs">
                      <p className="font-bold text-[var(--sk-danger)]">
                        Alert: Truck KHI-GB-402 crossed Box #KHI-S-102
                      </p>
                      <p className="mt-0.5 text-[var(--sk-text)]">
                        Clifton Block 2 • Fill Level: 92% • Status: Uncollected
                      </p>
                    </div>
                  </div>
                )}

                {activePreview === "heat" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--sk-warning)]">
                        <Sun className="h-4 w-4" />
                        Extreme Heat Safety
                      </span>
                      <span className="sk-badge sk-badge--info">
                        Cooling Points Live
                      </span>
                    </div>
                    <p className="text-sm text-[var(--sk-text-secondary)]">
                      Real-time heat alerts guide citizens and field loaders to
                      the nearest chilled drinking water (Sabeel) and shaded
                      shelters.
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="flex items-center gap-2.5 rounded-[var(--sk-radius-sm)] bg-[var(--sk-info-bg)] p-3 text-xs">
                        <Droplets className="h-4 w-4 shrink-0 text-[var(--sk-info)]" />
                        <div>
                          <span className="block font-bold text-[var(--sk-forest)]">
                            Teen Talwar Sabeel
                          </span>
                          <span className="text-[var(--sk-info)]">
                            Drinking Water • Verified
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint)] p-3 text-xs">
                        <Trees className="h-4 w-4 shrink-0 text-[var(--sk-primary)]" />
                        <div>
                          <span className="block font-bold text-[var(--sk-forest)]">
                            Bagh Ibn-e-Qasim
                          </span>
                          <span className="text-[var(--sk-primary)]">
                            Shaded Pavilion • Open
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activePreview === "roi" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--sk-primary)]">
                        <TrendingUp className="h-4 w-4" />
                        Investor + Offtake Model
                      </span>
                      <span className="sk-badge sk-badge--new">
                        10-Ton Sample
                      </span>
                    </div>
                    <p className="text-sm text-[var(--sk-text-secondary)]">
                      Partner investors fund sorting capacity, B2B buyers sign
                      tonnage contracts, Saaf Karachi takes 2–3% fee, and
                      investors receive 97–98% net profit.
                    </p>
                    <div className="grid grid-cols-3 gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-surface-muted)] p-3 text-center text-xs">
                      <div>
                        <span className="block text-[var(--sk-text-secondary)]">
                          Gross Buyer Pay
                        </span>
                        <strong className="text-sm text-[var(--sk-forest)]">
                          Rs. 645k
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[var(--sk-text-secondary)]">
                          SK Fee (2.5%)
                        </span>
                        <strong className="text-sm text-[var(--sk-primary)]">
                          Rs. 16.1k
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[var(--sk-text-secondary)]">
                          Investor Net
                        </span>
                        <strong className="text-sm text-[var(--sk-success)]">
                          Rs. 628.9k
                        </strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS */}
      <section id="how-it-works" className="space-y-6">
        <div className="max-w-2xl">
          <span className="sk-badge sk-badge--new">End-to-End Flow</span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--sk-forest)] sm:text-3xl">
            From Street Pile to Verified Industrial Value
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Snap, Verify & Pin",
              desc: "Citizens report garbage piles with photo + GPS. Gemini Vision blocks fake uploads and tags every recyclable material instantly.",
              icon: Camera,
            },
            {
              step: "02",
              title: "Track, Alert & Clean",
              desc: "District trucks and loaders follow fixed routes with automated missed-box geofence alerts until every report is cleared.",
              icon: Truck,
            },
            {
              step: "03",
              title: "Convert & Settle ROI",
              desc: "Hub AI matches sorted tonnage to buyer contracts (biogas, pellets, RDF, aggregates) with automated 2–3% fee & investor splits.",
              icon: Factory,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="sk-card sk-card--interactive p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[var(--sk-radius-md)] bg-[var(--sk-mint)] text-[var(--sk-primary)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-2xl font-extrabold text-[var(--sk-border-hover)]">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--sk-forest)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--sk-text-secondary)]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. INTERACTIVE WASTE-TO-VALUE SIMULATOR */}
      <section id="simulator" className="sk-card p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <span className="sk-badge sk-badge--new">Interactive Estimator</span>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--sk-forest)] sm:text-3xl">
              Hub Waste-to-Value &amp; 2–3% Fee Simulator
            </h2>
            <p className="text-sm text-[var(--sk-text-secondary)]">
              Slide the incoming daily tonnage to see how Saaf Karachi splits
              sorted waste revenue between our platform fee and the investor
              company.
            </p>

            {/* Tonnage slider */}
            <div className="space-y-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-surface-muted)] p-4">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span className="text-[var(--sk-forest)]">
                  Incoming Hub Waste
                </span>
                <span className="text-[var(--sk-primary)]">
                  {tons} Tons / batch
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={tons}
                onChange={(e) => setTons(Number(e.target.value))}
                className="w-full accent-[var(--sk-primary)]"
              />
              <div className="flex justify-between text-[11px] text-[var(--sk-text-secondary)]">
                <span>5 Tons</span>
                <span>50 Tons</span>
                <span>100 Tons</span>
              </div>
            </div>

            {/* Fee selector */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--sk-text-secondary)]">
                Saaf Karachi Platform Fee
              </span>
              <div className="flex gap-2">
                {[2, 2.5, 3].map((fee) => (
                  <button
                    key={fee}
                    type="button"
                    onClick={() => setFeePercent(fee)}
                    className={`sk-btn min-h-9 flex-1 text-xs ${
                      feePercent === fee
                        ? "sk-btn--primary"
                        : "sk-btn--outline"
                    }`}
                  >
                    {fee}% Fee
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            {/* Financial Summary Cards */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border)] bg-[var(--sk-background)] p-4">
                <span className="text-xs font-medium text-[var(--sk-text-secondary)]">
                  Gross Contract Value
                </span>
                <p className="mt-1 text-xl font-bold text-[var(--sk-forest)]">
                  Rs. {grossValue.toLocaleString()}
                </p>
              </div>
              <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-mint)] p-4">
                <span className="text-xs font-medium text-[var(--sk-primary)]">
                  SK Fee ({feePercent}%)
                </span>
                <p className="mt-1 text-xl font-bold text-[var(--sk-primary)]">
                  Rs. {platformFee.toLocaleString()}
                </p>
              </div>
              <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-forest)] p-4 text-white">
                <span className="text-xs text-white/75">
                  Investor Net ({(100 - feePercent).toFixed(1)}%)
                </span>
                <p className="mt-1 text-xl font-bold">
                  Rs. {investorNet.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Stream bars */}
            <div className="space-y-3 rounded-[var(--sk-radius-md)] border border-[var(--sk-border)] bg-[var(--sk-surface)] p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[var(--sk-forest)]">
                  Sorted Output Breakdown
                </span>
                <span className="text-[var(--sk-success)]">
                  {landfillDiverted} Tons diverted from landfill (85%)
                </span>
              </div>
              {streamBreakdown.map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--sk-text)]">
                      {s.label} ({s.streamTons.toFixed(1)}t)
                    </span>
                    <span className="font-semibold text-[var(--sk-forest)]">
                      Rs. {s.revenue.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--sk-surface-muted)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.round(s.share * 100)}%`,
                        background: s.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. WASTE CONVERSION MATRIX TEASER */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="sk-badge sk-badge--new">
              <Recycle className="h-3.5 w-3.5" />
              Waste-to-Value Matrix
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--sk-forest)]">
              Every Material Has a Buyer
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", "All"],
                ["energy", "Energy"],
                ["recycling", "Recycling"],
                ["organic", "Organic"],
                ["water", "Water"],
              ] as [WasteCategory, string][]
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setWasteCat(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  wasteCat === cat
                    ? "bg-[var(--sk-primary)] text-white"
                    : "bg-[var(--sk-surface)] text-[var(--sk-text-secondary)] border border-[var(--sk-border)] hover:border-[var(--sk-border-hover)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredStreams.map((w) => (
            <div key={w.material} className="sk-card sk-card--interactive p-4">
              <span className="sk-badge sk-badge--new text-[10px] uppercase">
                {w.category}
              </span>
              <h3 className="mt-2 text-sm font-bold text-[var(--sk-forest)]">
                {w.material}
              </h3>
              <p className="mt-1 text-xs text-[var(--sk-primary)] font-semibold">
                {w.process}
              </p>
              <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
                Output: {w.output}
              </p>
              <p className="mt-2 border-t border-[var(--sk-border)] pt-2 text-[11px] font-medium text-[var(--sk-text)]">
                Buyer: {w.buyer}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. ROLE-PROTECTED ACCESS OVERVIEW */}
      <section id="features" className="space-y-5">
        <div className="max-w-2xl">
          <span className="sk-badge sk-badge--new">No Public Role Picker</span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--sk-forest)]">
            Clear Role Hierarchy
          </h2>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            Citizens register freely online. Internal roles are provisioned
            top-down for full security and accountability.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="sk-card sk-card--mint p-5 space-y-2.5">
            <span className="sk-badge sk-badge--success">Public Signup</span>
            <h3 className="text-lg font-bold text-[var(--sk-forest)]">
              Citizen
            </h3>
            <p className="text-xs leading-relaxed text-[var(--sk-text)]">
              Report garbage piles with live camera + AI scan, track status, and
              find water &amp; shade points.
            </p>
          </div>

          <div className="sk-card p-5 space-y-2.5">
            <span className="sk-badge sk-badge--new">Created by Manager</span>
            <h3 className="text-lg font-bold text-[var(--sk-forest)]">
              Loader / Driver
            </h3>
            <p className="text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              Follow assigned garbage box routes, mark boxes collected, and
              receive live missed-box alerts.
            </p>
          </div>

          <div className="sk-card p-5 space-y-2.5">
            <span className="sk-badge sk-badge--warning">
              Created by Super Admin
            </span>
            <h3 className="text-lg font-bold text-[var(--sk-forest)]">
              Manager
            </h3>
            <p className="text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              Manage district fleet, AI Garbage Hub, B2B contracts, and create
              Loader / Driver accounts.
            </p>
          </div>

          <div className="sk-card sk-card--dark p-5 space-y-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5" />
              City-Wide Control
            </span>
            <h3 className="text-lg font-bold text-white">Super Admin</h3>
            <p className="text-xs leading-relaxed text-white/80">
              Full system visibility across all 7 districts, hub settlements,
              and Manager provisioning.
            </p>
          </div>
        </div>
      </section>

      {/* 6. FINAL CTA */}
      <section className="sk-card sk-card--dark p-8 text-center sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
          <Leaf className="h-3.5 w-3.5" />
          Secure Access • Auth Required
        </span>
        <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
          Ready to Make Karachi Cleaner &amp; Cooler?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-white/80">
          Create your free citizen account in seconds or sign in with your
          credentials to enter the Saaf Karachi platform.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/login?mode=signup"
            className="sk-btn bg-white px-6 py-3 text-sm font-semibold text-[var(--sk-forest)] hover:bg-[var(--sk-mint)]"
          >
            Get Started Free
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="sk-btn border border-white/30 bg-transparent px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}
