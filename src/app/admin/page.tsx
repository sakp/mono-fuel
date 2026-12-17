import { BillForm } from "@/components/admin/BillForm";
import { BillsTable } from "@/components/admin/BillsTable";
import { requireAdmin } from "@/lib/auth/admin";
import { ConfigError } from "@/lib/db";
import { DataError, getFills, getSettings } from "@/lib/data";
import { sortFills } from "@/lib/stats";

export default async function AdminBillsPage() {
  await requireAdmin();

  let loaded;
  try {
    const [settings, fills] = await Promise.all([getSettings(), getFills()]);
    loaded = { settings, fills: sortFills(fills) };
  } catch (error) {
    if (error instanceof ConfigError || error instanceof DataError) {
      return (
        <p role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {error.message}
        </p>
      );
    }
    throw error;
  }

  const { settings, fills } = loaded;
  const bills = fills.map((f, i) => ({ id: f.id, no: i, filledOn: f.filledOn, cost: f.cost, distanceKm: f.distanceKm }));

  return (
    <div className="space-y-8">
      <section aria-labelledby="add-title" className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <h1 id="add-title" className="text-lg font-semibold">
          Add a bill
        </h1>
        <p className="mb-4 mt-1 text-sm text-ink-2">
          Enter what you paid, and how far you rode on the <em>previous</em> bill&apos;s fuel.
        </p>
        <BillForm nextNo={fills.length} unit={settings.distanceUnit} currency={settings.currency} />
      </section>

      <section aria-labelledby="bills-title">
        <h2 id="bills-title" className="mb-3 text-lg font-semibold">
          All bills <span className="text-sm font-normal text-ink-2">({bills.length})</span>
        </h2>
        <BillsTable bills={bills} unit={settings.distanceUnit} currency={settings.currency} />
      </section>
    </div>
  );
}
