import SuperAdminDashboard from "@/components/admin/SuperAdminDashboard";

/**
 * Protected route: SUPER_ADMIN / ADMIN only (enforced by proxy.ts)
 */
export default function AdminOverviewPage() {
  return <SuperAdminDashboard />;
}
