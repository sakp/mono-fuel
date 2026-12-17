"use client";

import { useActionState, useState } from "react";
import { addBill } from "@/app/admin/actions";
import { IDLE, type ActionState } from "@/lib/action-state";
import type { DistanceUnit } from "@/lib/units";
import { Field, Notice, PrimaryButton, inputClass } from "./ui";

const localToday = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export function BillForm({ nextNo, unit, currency }: { nextNo: number; unit: DistanceUnit; currency: string }) {
  const isFirst = nextNo === 0;
  const [date, setDate] = useState(localToday);
  const [cost, setCost] = useState("");
  const [distance, setDistance] = useState("");

  // Fields stay put when the server rejects the input, and clear after a save.
  const [state, action, pending] = useActionState(async (prev: ActionState, form: FormData) => {
    const result = await addBill(prev, form);
    if (result.status === "ok") {
      setCost("");
      setDistance("");
    }
    return result;
  }, IDLE);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Date" htmlFor="filledOn">
          <input
            id="filledOn"
            name="filledOn"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            suppressHydrationWarning
            className={inputClass}
          />
        </Field>
        <Field label={`Cost of bill ${nextNo} (${currency})`} htmlFor="cost">
          <input
            id="cost"
            name="cost"
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            required
            placeholder="140"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className={inputClass}
          />
        </Field>
        {isFirst ? (
          <div className="flex items-end text-sm text-ink-2 sm:pb-2">
            This is bill 0, so only the cost is needed. From bill 1 you&apos;ll also enter the distance.
          </div>
        ) : (
          <Field label={`Distance since bill ${nextNo - 1} (${unit})`} htmlFor="distance" hint={`How far you rode on bill ${nextNo - 1}'s fuel.`}>
            <input
              id="distance"
              name="distance"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              required
              placeholder="120"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              className={inputClass}
            />
          </Field>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <PrimaryButton type="submit" pending={pending}>
          Add bill {nextNo}
        </PrimaryButton>
        <Notice state={state} />
      </div>
    </form>
  );
}
