import { EARTH_CIRCUMFERENCE_KM } from "@/lib/journey";
import type { Summary } from "@/lib/stats";
import {
  costPerUnit,
  formatDate,
  formatDistance,
  formatMoney,
  formatNumber,
  kmToUnit,
  type DistanceUnit,
} from "@/lib/units";

function Tile({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <p className="text-sm text-ink-2">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{value}</p>
      {children && <p className="mt-1 text-sm text-ink-2">{children}</p>}
    </div>
  );
}

export function SummaryCards({
  summary,
  unit,
  currency,
}: {
  summary: Summary;
  unit: DistanceUnit;
  currency: string;
}) {
  const aroundWorld = Math.min(100, (summary.totalDistanceKm / EARTH_CIRCUMFERENCE_KM) * 100);

  return (
    <section aria-label="Summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {/* the one hero figure */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:col-span-2 sm:p-6 lg:row-span-2 lg:flex lg:flex-col lg:justify-center">
        <p className="text-sm text-ink-2">Distance travelled</p>
        <p className="mt-1 text-5xl font-semibold tracking-tight sm:text-6xl">
          {formatNumber(kmToUnit(summary.totalDistanceKm, unit), 0)}
          <span className="ml-2 text-2xl font-medium text-ink-2 sm:text-3xl">{unit}</span>
        </p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(aroundWorld, aroundWorld > 0 ? 1 : 0)}%` }} />
        </div>
        <p className="mt-2 text-sm text-ink-2">
          {aroundWorld < 0.1 && summary.totalDistanceKm > 0 ? "<0.1" : formatNumber(aroundWorld, 1)}% of the way around the world (
          {formatDistance(EARTH_CIRCUMFERENCE_KM, unit, 0)})
        </p>
      </div>

      <Tile label="Fuel spent" value={formatMoney(summary.totalCost, currency)}>
        {summary.latest ? (
          <>
            {summary.billCount} {summary.billCount === 1 ? "bill" : "bills"} · latest {formatMoney(summary.latest.cost, currency)} on{" "}
            {formatDate(summary.latest.filledOn)}
          </>
        ) : (
          "No bills yet"
        )}
      </Tile>

      <Tile
        label={`Cost per ${unit}`}
        value={summary.costPerKm === null ? "-" : formatMoney(costPerUnit(summary.costPerKm, unit), currency, 2)}
      >
        {summary.costPerKm === null
          ? "Appears after your second bill"
          : `across ${summary.measuredTanks} measured ${summary.measuredTanks === 1 ? "bill" : "bills"}`}
      </Tile>

      <Tile
        label="Distance per bill"
        value={summary.avgDistancePerTankKm === null ? "-" : formatDistance(summary.avgDistancePerTankKm, unit, 0)}
      >
        {summary.avgDistancePerTankKm === null ? "Appears after your second bill" : "average per fill-up"}
      </Tile>

      <Tile label="Average bill" value={summary.avgCostPerBill === null ? "-" : formatMoney(summary.avgCostPerBill, currency)}>
        {summary.billCount > 0 ? `over ${summary.billCount} ${summary.billCount === 1 ? "bill" : "bills"}` : "No bills yet"}
      </Tile>
    </section>
  );
}
