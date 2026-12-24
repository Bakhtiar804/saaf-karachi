"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { KARACHI_DISTRICTS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: string;
  district: string;
  createdAt: string;
}

export default function TeamManagerClient() {
  const { data: session } = useSession();
  const callerRole = String(
    (session?.user as { role?: string } | undefined)?.role || ""
  );
  const isSuperAdmin = callerRole === "SUPER_ADMIN" || callerRole === "ADMIN";

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [district, setDistrict] = useState("South");
  const [roleToCreate, setRoleToCreate] = useState<"MANAGER" | "LOADER">(
    "LOADER"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (isSuperAdmin) {
      setRoleToCreate("MANAGER");
    } else {
      setRoleToCreate("LOADER");
    }
  }, [isSuperAdmin]);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          district:
            isSuperAdmin && roleToCreate === "MANAGER" ? "ALL" : district,
          role: isSuperAdmin ? roleToCreate : "LOADER",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to create account.");
        return;
      }

      setUsers((prev) => [data.user, ...prev]);
      setSuccess(
        `${data.user.role} account created for ${data.user.email}. Share these credentials securely with them.`
      );
      setName("");
      setEmail("");
      setPassword("");
    } catch {
      setError("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  }

  const badgeForRole = (role: string) => {
    if (role === "SUPER_ADMIN" || role === "ADMIN") return "info";
    if (role === "MANAGER") return "warning";
    if (role === "LOADER" || role === "DRIVER") return "success";
    return "new";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sk-card sk-card--mint p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant={isSuperAdmin ? "info" : "warning"}>
              {isSuperAdmin ? "Super Admin Control" : "Manager Control"}
            </Badge>
            <h1 className="mt-2 text-2xl font-bold text-[var(--sk-forest)]">
              {isSuperAdmin ? "Team & Role Hierarchy" : "Manage Loaders & Drivers"}
            </h1>
            <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
              {isSuperAdmin
                ? "Super Admin provisions District Managers (and Loaders). Citizens register publicly without picking roles."
                : "Create Loader / Driver accounts assigned to collect garbage boxes in your district."}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--sk-forest)]">
            <ShieldCheck className="h-4 w-4 text-[var(--sk-primary)]" />
            Strict Server-Enforced Hierarchy
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Staff Account */}
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-4 w-4 text-[var(--sk-primary)]" />
              {isSuperAdmin
                ? "Create Manager or Loader"
                : "Create Loader / Driver"}
            </CardTitle>
            <CardDescription>
              {isSuperAdmin
                ? "Only Super Admin can create Manager accounts."
                : "Managers can only create Loader / Driver accounts."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3.5">
              {isSuperAdmin && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                    Account Type
                  </label>
                  <Select
                    value={roleToCreate}
                    onChange={(e) =>
                      setRoleToCreate(e.target.value as "MANAGER" | "LOADER")
                    }
                  >
                    <option value="MANAGER">Manager (All Districts)</option>
                    <option value="LOADER">Loader / Driver (Garbage Truck)</option>
                  </Select>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  Full Name
                </label>
                <Input
                  required
                  placeholder={
                    roleToCreate === "MANAGER" ? "Salman Siddiqui" : "Bilal Ahmed"
                  }
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  Email Address
                </label>
                <Input
                  required
                  type="email"
                  placeholder={
                    roleToCreate === "MANAGER"
                      ? "manager.south@saafkarachi.pk"
                      : "loader1@saafkarachi.pk"
                  }
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  Initial Password
                </label>
                <Input
                  required
                  type="password"
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {(isSuperAdmin ? roleToCreate === "LOADER" : true) && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                    Assigned District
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

              {isSuperAdmin && roleToCreate === "MANAGER" && (
                <p className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-mint-light)] px-3 py-2 text-xs text-[var(--sk-primary)]">
                  Managers have <strong>city-wide access</strong> across all 7
                  Karachi districts (not locked to South/East/etc.).
                </p>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-danger-bg)] p-3 text-xs font-medium text-[var(--sk-danger)]">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-success-bg)] p-3 text-xs font-medium text-[var(--sk-success)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  {success}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting
                  ? "Creating..."
                  : isSuperAdmin
                    ? `Create ${roleToCreate === "MANAGER" ? "Manager" : "Loader"} Account`
                    : "Create Loader / Driver Account"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Directory Table */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              {isSuperAdmin ? (
                <Users className="h-4 w-4 text-[var(--sk-primary)]" />
              ) : (
                <Truck className="h-4 w-4 text-[var(--sk-primary)]" />
              )}
              {isSuperAdmin ? "All Accounts" : "Loaders & Drivers"} ({users.length})
            </CardTitle>
            <CardDescription>
              Live records synced from Neon PostgreSQL.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-[var(--sk-text-secondary)]">
                Loading accounts...
              </p>
            ) : users.length === 0 ? (
              <p className="text-sm text-[var(--sk-text-secondary)]">
                No staff accounts yet. Create one using the form.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--sk-border)] text-xs uppercase text-[var(--sk-text-secondary)]">
                    <tr>
                      <th className="py-2.5 pr-3">Name</th>
                      <th className="py-2.5 pr-3">Email</th>
                      <th className="py-2.5 pr-3">Role</th>
                      <th className="py-2.5">District</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sk-border)]">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-3 font-medium text-[var(--sk-text)]">
                          {u.name}
                        </td>
                        <td className="py-3 pr-3 text-xs text-[var(--sk-text-secondary)]">
                          {u.email}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge variant={badgeForRole(u.role)}>
                            {u.role}
                          </Badge>
                        </td>
                        <td className="py-3 text-xs text-[var(--sk-text)]">
                          {u.role === "SUPER_ADMIN" ||
                          u.role === "MANAGER" ||
                          u.district === "ALL"
                            ? "All Districts"
                            : u.district}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
