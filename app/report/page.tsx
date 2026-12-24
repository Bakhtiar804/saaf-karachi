import ReportPileClient from "@/components/citizen/ReportPileClient";

/**
 * OWNER: Person 1 (feat/citizen-heat)
 * Protected route: requires login (CITIZEN or SUPER_ADMIN)
 */
export default function ReportPilePage() {
  return <ReportPileClient />;
}
