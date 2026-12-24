import LandingPage from "@/components/landing/LandingPage";

/**
 * Public interactive landing page for Saaf Karachi.
 * All internal portals (/report, /volunteer, /heat, /fleet, /driver, /hub, /marketplace)
 * are protected by proxy.ts and require login.
 */
export default function HomePage() {
  return <LandingPage />;
}
