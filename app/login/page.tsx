"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { KARACHI_DISTRICTS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Leaf, Lock, ShieldCheck, UserPlus, XCircle } from "lucide-react";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode =
    searchParams.get("mode") === "signup" ? "signup" : "signin";

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [district, setDistrict] = useState("South");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (mode === "signup") {
        const regRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, district }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          setError(regData?.error || "Could not create citizen account.");
          return;
        }
      }

      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError(res.error);
        return;
      }

      const rawCallback = searchParams.get("callbackUrl");
      if (rawCallback && rawCallback.startsWith("/")) {
        router.push(rawCallback);
        router.refresh();
        return;
      }

      // Route each role to its rightful home portal
      const sessionRes = await fetch("/api/auth/session");
      const sessionData = await sessionRes.json();
      const role = String(sessionData?.user?.role || "CITIZEN");

      if (role === "SUPER_ADMIN" || role === "ADMIN") {
        router.push("/admin");
      } else if (role === "MANAGER") {
        router.push("/fleet");
      } else if (role === "LOADER" || role === "DRIVER") {
        router.push("/driver");
      } else {
        router.push("/report");
      }
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-4xl items-center gap-8 py-6 lg:grid-cols-12">
      {/* Left Brand Info Panel */}
      <div className="hidden space-y-5 lg:col-span-5 lg:block">
        <span className="sk-badge sk-badge--new">
          <Leaf className="h-3.5 w-3.5" />
          Saaf Karachi Auth Gate
        </span>
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[var(--sk-forest)]">
          One secure gate for citizens &amp; operations.
        </h1>
        <p className="text-sm leading-relaxed text-[var(--sk-text-secondary)]">
          Sign up freely as a <strong>Citizen</strong> to report garbage piles,
          claim clean-ups, and access heat relief maps.{" "}
          <strong>Super Admin</strong> access is strictly database-provisioned
          for fleet, AI hub, and investor controls.
        </p>
        <div className="space-y-2.5 text-xs text-[var(--sk-text)]">
          <div className="flex items-center gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint-light)] px-3 py-2.5">
            <ShieldCheck className="h-4 w-4 text-[var(--sk-primary)]" />
            Passwords encrypted with scrypt + random salt in Neon DB
          </div>
          <div className="flex items-center gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint-light)] px-3 py-2.5">
            <Lock className="h-4 w-4 text-[var(--sk-primary)]" />
            All portals protected via Next.js 16 edge proxy
          </div>
        </div>
        <Link
          href="/"
          className="inline-block text-xs font-semibold text-[var(--sk-primary)] hover:underline"
        >
          ← Back to Landing Page
        </Link>
      </div>

      {/* Right Auth Card */}
      <Card className="lg:col-span-7">
        <CardHeader>
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-surface-muted)] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-[var(--sk-radius-sm)] py-2 text-xs font-semibold transition ${
                mode === "signin"
                  ? "bg-[var(--sk-surface)] text-[var(--sk-forest)] shadow-sm"
                  : "text-[var(--sk-text-secondary)]"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-[var(--sk-radius-sm)] py-2 text-xs font-semibold transition ${
                mode === "signup"
                  ? "bg-[var(--sk-surface)] text-[var(--sk-forest)] shadow-sm"
                  : "text-[var(--sk-text-secondary)]"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Citizen Account
            </button>
          </div>
          <CardTitle>
            {mode === "signin"
              ? "Welcome back to Saaf Karachi"
              : "Join as a Karachi Citizen"}
          </CardTitle>
          <CardDescription>
            {mode === "signin"
              ? "Sign in with your Citizen or Super Admin account to continue."
              : "Public registration creates a verified Citizen account."}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  Full Name
                </label>
                <Input
                  required
                  placeholder="Ayesha Khan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                Email Address
              </label>
              <Input
                required
                type="email"
                placeholder="you@karachi.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                Password
              </label>
              <Input
                required
                type="password"
                minLength={mode === "signup" ? 6 : 1}
                placeholder={
                  mode === "signup" ? "At least 6 characters" : "Your password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {mode === "signup" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  Your Karachi District
                </label>
                <Select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                >
                  {KARACHI_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      District {d}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-danger-bg)] p-3 text-xs font-medium text-[var(--sk-danger)]">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? mode === "signup"
                  ? "Creating account..."
                  : "Signing in..."
                : mode === "signup"
                  ? "Create Citizen Account & Enter"
                  : "Sign In & Enter System"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-[var(--sk-text-secondary)]">
          Loading authentication...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
