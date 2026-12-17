"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteBill, updateBill } from "@/app/admin/actions";
import { IDLE, type ActionState } from "@/lib/action-state";
import { formatDate, formatDistance, formatMoney, kmToUnit, type DistanceUnit } from "@/lib/units";
import { GhostButton, Notice, PrimaryButton, inputClass } from "./ui";

export type BillDTO = {
  id: number;
  /** position in the log; bill 0 is the first */
  no: number;
  filledOn: string;
  cost: number;
  distanceKm: number | null;
};

type Props = { bills: BillDTO[]; unit: DistanceUnit; currency: string };

export function BillsTable({ bills, unit, currency }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);

  if (bills.length === 0) {
    return <p className="text-sm text-ink-2">No bills yet. Add your first one above.</p>;
  }

  return (
    <div className="thin-scroll overflow-x-auto rounded-xl border border-line">
      <table className="tnum w-full min-w-[640px] text-sm">
        <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-ink-2">
          <tr>
            <th className="px-3 py-2.5">Bill</th>
            <th className="px-3 py-2.5">Date</th>
            <th className="px-3 py-2.5 text-right">Cost</th>
            <th className="px-3 py-2.5 text-right">Distance since previous bill</th>
            <th className="px-3 py-2.5 text-right">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {[...bills].reverse().map((bill) =>
            editingId === bill.id ? (
              <EditRow key={bill.id} bill={bill} unit={unit} currency={currency} onDone={() => setEditingId(null)} />
            ) : (
              <ViewRow key={bill.id} bill={bill} unit={unit} currency={currency} onEdit={() => setEditingId(bill.id)} />
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

function ViewRow({ bill, unit, currency, onEdit }: { bill: BillDTO; unit: DistanceUnit; currency: string; onEdit: () => void }) {
  const [state, action, pending] = useActionState(deleteBill.bind(null, bill.id), IDLE);

  return (
    <tr className="border-t border-line">
      <td className="px-3 py-2.5 font-medium">{bill.no}</td>
      <td className="px-3 py-2.5">{formatDate(bill.filledOn)}</td>
      <td className="px-3 py-2.5 text-right">{formatMoney(bill.cost, currency)}</td>
      <td className="px-3 py-2.5 text-right">
        {bill.no === 0 || bill.distanceKm === null ? (
          <span className="text-ink-2" title={bill.no === 0 ? "The first bill has no distance" : "No distance recorded"}>
            {bill.no === 0 ? "first bill" : "missing"}
          </span>
        ) : (
          formatDistance(bill.distanceKm, unit)
        )}
      </td>
      <td className="px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-end gap-2">
          {state.status === "error" && <Notice state={state} />}
          <GhostButton onClick={onEdit}>Edit</GhostButton>
          <form
            action={action}
            onSubmit={(e) => {
              if (!window.confirm(`Delete bill ${bill.no}? This can't be undone.`)) e.preventDefault();
            }}
          >
            <GhostButton type="submit" disabled={pending} className="text-bad">
              {pending ? "Deleting..." : "Delete"}
            </GhostButton>
          </form>
        </div>
      </td>
    </tr>
  );
}

function EditRow({ bill, unit, currency, onDone }: { bill: BillDTO; unit: DistanceUnit; currency: string; onDone: () => void }) {
  const initialDistance =
    bill.no > 0 && bill.distanceKm !== null ? String(Math.round(kmToUnit(bill.distanceKm, unit) * 100) / 100) : "";

  const [state, action, pending] = useActionState(async (prev: ActionState, form: FormData) => {
    const result = await updateBill(bill.id, prev, form);
    if (result.status === "ok") onDone();
    return result;
  }, IDLE);

  const [, startTransition] = useTransition();
  const formId = `edit-${bill.id}`;
  return (
    <tr className="border-t border-line bg-accent/5 align-top">
      <td className="px-3 py-2.5 font-medium">{bill.no}</td>
      <td className="px-3 py-2.5">
        <input form={formId} name="filledOn" type="date" required defaultValue={bill.filledOn} aria-label="Date" className={inputClass} />
      </td>
      <td className="px-3 py-2.5">
        <input
          form={formId}
          name="cost"
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          required
          defaultValue={bill.cost}
          aria-label={`Cost (${currency})`}
          className={`${inputClass} text-right`}
        />
      </td>
      <td className="px-3 py-2.5">
        {bill.no === 0 ? (
          <span className="block text-right text-ink-2">first bill</span>
        ) : (
          <>
            <input form={formId} type="hidden" name="distanceInitial" value={initialDistance} />
            <input
              form={formId}
              name="distance"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              required
              defaultValue={initialDistance}
              aria-label={`Distance since previous bill (${unit})`}
              className={`${inputClass} text-right`}
            />
          </>
        )}
      </td>
      <td className="px-3 py-2.5">
        <form
          id={formId}
          className="flex flex-wrap items-center justify-end gap-2"
          onSubmit={(e) => {
            // Not <form action>: React would reset the inputs after a rejected save and discard the edit.
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => action(data));
          }}
        >
          {state.status === "error" && <Notice state={state} />}
          <PrimaryButton type="submit" pending={pending}>
            Save
          </PrimaryButton>
          <GhostButton onClick={onDone}>Cancel</GhostButton>
        </form>
      </td>
    </tr>
  );
}
