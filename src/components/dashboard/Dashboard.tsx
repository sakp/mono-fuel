import Link from "next/link";
import { Journey } from "@/components/journey/Journey";
import { buildJourney } from "@/lib/journey";
import type { Settings } from "@/lib/settings";
import { summarize, toBillRows, type Fill } from "@/lib/stats";
import { FuelChart } from "./FuelChart";
import { SummaryCards } from "./SummaryCards";

export function Dashboard({ settings, fills, isDemo = false }: { settings: Settings; fills: Fill[]; isDemo?: boolean }) {
  const summary = summarize(fills);
  const bills = toBillRows(fills);
  const stages = buildJourney(settings.start);

  return (
    <div className="space-y-5">
      {isDemo && (
        <p className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm">
          <strong>Sample data.</strong> This is a preview with made-up fill-ups. Your real journey is on the{" "}
          <Link href="/" className="font-semibold underline underline-offset-2">
            home page
          </Link>
          .
        </p>
      )}

      <Journey stages={stages} totalKm={summary.totalDistanceKm} unit={settings.distanceUnit} />

      <SummaryCards summary={summary} unit={settings.distanceUnit} currency={settings.currency} />

      {bills.length > 0 ? (
        <FuelChart bills={bills} unit={settings.distanceUnit} currency={settings.currency} />
      ) : (
        <section className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <h2 className="text-lg font-semibold">No bills yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">
            Log your first fill-up (bill 0) in the admin to start the journey. From bill 1 onwards, add the distance
            you rode on the previous bill&apos;s fuel.
          </p>
          <div className="mt-4 flex justify-center gap-3 text-sm font-medium">
            <Link href="/admin" className="rounded-lg bg-accent px-4 py-2 text-accent-ink hover:opacity-90">
              Open admin
            </Link>
            <Link href="/demo" className="rounded-lg border border-line px-4 py-2 hover:bg-surface-2">
              See a demo
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      <div className="h-[280px] animate-pulse rounded-2xl bg-line/60 sm:h-[340px] lg:h-[400px]" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-36 animate-pulse rounded-2xl bg-line/60 sm:col-span-2 lg:row-span-2" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[4.5rem] animate-pulse rounded-2xl bg-line/60 sm:h-28" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-line/60" />
    </div>
  );
}

const NOTICES: Record<"not-configured" | "missing-tables" | "error", { title: string; body: React.ReactNode }> = {
  "not-configured": {
    title: "Supabase isn't configured yet",
    body: (
      <>
        Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code>{" "}
        (or in your Vercel project&apos;s environment variables), then reload.
      </>
    ),
  },
  "missing-tables": {
    title: "The database tables are missing",
    body: (
      <>
        Run <code>npm run db:migrate</code> once to create them (see the README), then reload.
      </>
    ),
  },
  error: {
    title: "Couldn't load the data",
    body: <>The database didn&apos;t respond as expected. Check the server logs, then try again in a moment.</>,
  },
};

export function SetupNotice({ reason }: { reason: keyof typeof NOTICES }) {
  const { title, body } = NOTICES[reason];
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-6 text-center shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-ink-2 [&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-ink">{body}</p>
      <p className="mt-4 text-sm">
        <Link href="/demo" className="font-medium text-accent underline underline-offset-2">
          Preview the app with sample data
        </Link>
      </p>
    </section>
  );
}
