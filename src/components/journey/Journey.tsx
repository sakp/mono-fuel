"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { locate, type Stage } from "@/lib/journey";
import { formatDistance, formatNumber, kmToUnit, type DistanceUnit } from "@/lib/units";
import { Backdrop, RiderLayer, type SceneStage } from "./Scene";

type Props = {
  stages: Stage[];
  totalKm: number;
  unit: DistanceUnit;
};

type Layer = { key: number; stage: SceneStage };

const toScene = (s: Stage): SceneStage => ({
  id: s.id,
  kind: s.kind,
  sky: s.sky,
  far: s.far,
  ground: s.ground,
  sun: s.sun,
});

export function Journey({ stages, totalKm, unit }: Props) {
  const pos = useMemo(() => locate(stages, totalKm), [stages, totalKm]);
  const [preview, setPreview] = useState<number | null>(null);

  const shownIndex = Math.min(preview ?? pos.currentIndex, stages.length - 1);
  const shown = stages[shownIndex];

  // Crossfade: when the shown stage changes, stack the new backdrop on top of
  // the old one; the old one is dropped once the fade has finished.
  const [layers, setLayers] = useState<Layer[]>(() => [{ key: 0, stage: toScene(shown) }]);
  const [lastShownId, setLastShownId] = useState(shown.id);
  if (lastShownId !== shown.id) {
    setLastShownId(shown.id);
    setLayers((l) => [...l.slice(-1), { key: (l.at(-1)?.key ?? 0) + 1, stage: toScene(shown) }]);
  }
  useEffect(() => {
    if (layers.length < 2) return;
    const timer = setTimeout(() => setLayers((l) => l.slice(-1)), 1000);
    return () => clearTimeout(timer);
  }, [layers]);

  // Keep the current milestone in view in the strip.
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (list && el) list.scrollTo({ left: el.offsetLeft - list.clientWidth / 2 + el.clientWidth / 2 });
  }, [pos.currentIndex]);

  const previewing = preview !== null && preview !== pos.currentIndex;
  const status = !previewing
    ? shown.role === "start"
      ? "Starting point"
      : shown.role === "finish"
        ? "Around the world!"
        : "You are here"
    : shownIndex < pos.currentIndex
      ? "Visited"
      : `Preview · ${formatDistance(shown.atKm - totalKm, unit, 0)} away`;

  const night = shown.sun === "moon";
  const pct = Math.round(pos.legProgress * 100);

  return (
    <section aria-label="Journey" className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <div
        className="relative h-[280px] overflow-hidden bg-slate-300 sm:h-[340px] lg:h-[400px]"
        role="img"
        aria-label={`Animated scene of a rider on a motorbike at ${shown.name}`}
      >
        {layers.map((layer) => (
          <Backdrop key={layer.key} stage={layer.stage} />
        ))}
        <RiderLayer night={night} />

        <div className="absolute left-3 top-3 max-w-[80%] rounded-xl bg-black/40 px-3 py-2 text-white backdrop-blur-sm sm:left-5 sm:top-5 sm:px-4 sm:py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-white/80">{status}</p>
          <h2 className="text-lg font-semibold leading-tight sm:text-2xl">{shown.name}</h2>
          <p className="mt-0.5 text-xs text-white/90 sm:text-sm">
            {shown.country ? `${shown.country} · ` : ""}
            {shown.blurb}
          </p>
        </div>

        {previewing && (
          <button
            type="button"
            onClick={() => setPreview(null)}
            className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
          >
            Back to where I am
          </button>
        )}
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        {/* progress to the next stop */}
        <div>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 truncate font-medium">{pos.current.name}</span>
            {pos.next ? (
              <span className="min-w-0 truncate text-right text-ink-2">{pos.next.name}</span>
            ) : (
              <span className="text-ink-2">The end of the road</span>
            )}
          </div>
          <div
            className="relative mt-2 h-2 rounded-full bg-line"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Progress to the next stop"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            <div
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow"
              style={{ left: `${pct}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-ink-2">
            {pos.next ? (
              <>
                <span className="font-semibold text-ink">{formatDistance(pos.remainingKm, unit, 0)}</span> to go until{" "}
                {pos.next.name} ({pct}% of this leg)
              </>
            ) : (
              <>You rode all the way around the world. Legend.</>
            )}
          </p>
        </div>

        {/* milestones */}
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-2">
            Milestones <span className="font-normal normal-case tracking-normal">- tap one to look around</span>
          </h3>
          <ol ref={listRef} className="thin-scroll -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2">
            {stages.map((s, i) => {
              const reached = i <= pos.currentIndex;
              const current = i === pos.currentIndex;
              const selected = i === shownIndex;
              return (
                <li key={s.id} className="snap-start">
                  <button
                    type="button"
                    aria-current={current ? "step" : undefined}
                    aria-pressed={selected}
                    onClick={() => setPreview(i === pos.currentIndex ? null : i)}
                    className={[
                      "flex w-40 flex-col rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      current
                        ? "border-accent bg-accent text-accent-ink"
                        : reached
                          ? "border-accent/40 bg-accent/10 hover:bg-accent/15"
                          : "border-line bg-surface-2 text-ink-2 hover:bg-line/50",
                      selected && !current ? "ring-2 ring-accent" : "",
                    ].join(" ")}
                  >
                    <span className="truncate text-sm font-medium">{s.name}</span>
                    <span className={`text-xs ${current ? "text-accent-ink/85" : "text-ink-2"}`}>
                      {s.role === "start"
                        ? "Start"
                        : `${formatNumber(kmToUnit(s.atKm, unit), 0)} ${unit}`}
                      {reached && !current ? " · reached" : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
