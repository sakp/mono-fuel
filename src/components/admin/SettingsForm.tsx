"use client";

import Link from "next/link";
import { useActionState, useMemo, useState, useTransition } from "react";
import { updateSettings } from "@/app/admin/actions";
import { IDLE } from "@/lib/action-state";
import { buildJourney, START_PRESETS } from "@/lib/journey";
import type { Settings } from "@/lib/settings";
import { CURRENCIES, DISTANCE_UNITS, formatNumber, kmToUnit } from "@/lib/units";
import { Field, Notice, PrimaryButton, inputClass } from "./ui";

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, pending] = useActionState(updateSettings, IDLE);
  const [, startTransition] = useTransition();
  const [name, setName] = useState(settings.start.name);
  const [lat, setLat] = useState(String(settings.start.lat));
  const [lng, setLng] = useState(String(settings.start.lng));
  const [unit, setUnit] = useState(settings.distanceUnit);
  const [currency, setCurrency] = useState(settings.currency);

  const applyPreset = (id: string) => {
    const p = START_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setName(p.name);
    setLat(String(p.lat));
    setLng(String(p.lng));
  };

  // A live look at the first stops from the typed coordinates: catches a swapped lat/lng at a glance.
  const nextStops = useMemo(() => {
    const la = Number(lat);
    const ln = Number(lng);
    if (!lat.trim() || !lng.trim() || !Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) return null;
    return buildJourney({ name, lat: la, lng: ln }).filter((s) => s.role === "stop").slice(0, 4);
  }, [name, lat, lng]);

  return (
    // Submitted via onSubmit rather than <form action>: React 19 resets a form after its action runs, which
    // snaps controlled <select>s back to their first option and makes the UI disagree with what was saved.
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <fieldset className="space-y-4">
        <legend className="text-base font-semibold">Start location</legend>
        <p className="-mt-2 text-sm text-ink-2">
          The journey starts here. Landmarks are visited in order of straight-line distance from this point.
        </p>

        <Field label="Choose a preset" htmlFor="preset">
          <select id="preset" defaultValue="" onChange={(e) => applyPreset(e.target.value)} className={inputClass}>
            <option value="">Pick a city to fill in the fields below...</option>
            {START_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Name" htmlFor="startName">
            <input id="startName" name="startName" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Latitude" htmlFor="startLat" hint="-90 to 90">
            <input id="startLat" name="startLat" type="number" step="any" min="-90" max="90" required value={lat} onChange={(e) => setLat(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Longitude" htmlFor="startLng" hint="-180 to 180">
            <input id="startLng" name="startLng" type="number" step="any" min="-180" max="180" required value={lng} onChange={(e) => setLng(e.target.value)} className={inputClass} />
          </Field>
        </div>

        {nextStops && (
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink-2">
            First stops from here:{" "}
            {nextStops.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ", "}
                <span className="text-ink">{s.name}</span> ({formatNumber(kmToUnit(s.atKm, unit), 0)} {unit})
              </span>
            ))}
          </p>
        )}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-semibold">Units</legend>
        <Field label="Distance unit" htmlFor="distanceUnit" hint="Stored in kilometres; switching only changes how it is entered and shown.">
          <select
            id="distanceUnit"
            name="distanceUnit"
            value={unit}
            onChange={(e) => setUnit(e.target.value === "mi" ? "mi" : "km")}
            className={inputClass}
          >
            {DISTANCE_UNITS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Currency" htmlFor="currency" hint="A label only. Existing amounts are not converted.">
          <select id="currency" name="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputClass}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <PrimaryButton type="submit" pending={pending}>
          Save settings
        </PrimaryButton>
        <Notice state={state} />
        {state.status === "ok" && (
          <Link href="/" className="text-sm font-medium text-accent underline underline-offset-2">
            View the site
          </Link>
        )}
      </div>
    </form>
  );
}
