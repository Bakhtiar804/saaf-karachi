"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KARACHI_DISTRICTS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("CITIZEN");
  const [district, setDistrict] = useState("South");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await signIn("credentials", {
      name: name || "Karachi Citizen",
      email,
      role,
      district,
      redirect: false,
    });
    setLoading(false);
    router.push(role === "VOLUNTEER" ? "/volunteer" : "/");
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader>
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint)] text-[var(--sk-primary)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <CardTitle>Sign in to Saaf Karachi</CardTitle>
          <CardDescription>
            Join as a Citizen or Volunteer to track reports, earn clean-up
            points, and help keep your district cool.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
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

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                Email
              </label>
              <Input
                required
                type="email"
                placeholder="ayesha@karachi.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  Role
                </label>
                <Select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="CITIZEN">Citizen</option>
                  <option value="VOLUNTEER">Volunteer</option>
                  <option value="DRIVER">Driver</option>
                  <option value="INVESTOR">Investor</option>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  District
                </label>
                <Select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                >
                  {KARACHI_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Continue"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
