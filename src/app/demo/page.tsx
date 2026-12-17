import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { PageShell } from "@/components/PageShell";
import { DEMO_FILLS, DEMO_SETTINGS } from "@/lib/demo";

export const metadata: Metadata = {
  title: "Demo - Moto Fuel",
  robots: { index: false },
};

export default function DemoPage() {
  return (
    <PageShell>
      <Dashboard settings={DEMO_SETTINGS} fills={DEMO_FILLS} isDemo />
    </PageShell>
  );
}
