import { Suspense } from "react";
import { Dashboard, DashboardSkeleton, SetupNotice } from "@/components/dashboard/Dashboard";
import { PageShell } from "@/components/PageShell";
import { getPublicData } from "@/lib/public-data";

export default function HomePage() {
  return (
    <PageShell>
      <Suspense fallback={<DashboardSkeleton />}>
        <LiveDashboard />
      </Suspense>
    </PageShell>
  );
}

async function LiveDashboard() {
  const data = await getPublicData();
  if (!data.ok) return <SetupNotice reason={data.reason} />;
  return <Dashboard settings={data.settings} fills={data.fills} />;
}
