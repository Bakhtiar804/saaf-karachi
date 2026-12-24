import TeamManagerClient from "@/components/admin/TeamManagerClient";

/**
 * Protected route:
 * - SUPER_ADMIN: creates MANAGER and LOADER accounts, views all accounts
 * - MANAGER: creates LOADER / DRIVER accounts only
 */
export default function TeamPage() {
  return <TeamManagerClient />;
}
