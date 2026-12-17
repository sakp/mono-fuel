import Link from "next/link";

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <circle cx="9.5" cy="21.5" r="4" fill="none" stroke="#fff" strokeWidth="2" />
      <circle cx="23" cy="21.5" r="4" fill="none" stroke="#fff" strokeWidth="2" />
      <path d="M9.5 21.5 L14 13 H19 L23 21.5 M14 13 L12 9.5 H9.5 M17 13 L19.5 9.5 H22.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Static page chrome: contains no request data, so it prerenders. */
export function PageShell({
  children,
  tagline = "Every fill-up, a few more kilometres around the world.",
}: {
  children: React.ReactNode;
  tagline?: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-10 pt-5 sm:px-6">
      <header className="mb-5 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <BrandMark />
          <span>
            <span className="block text-lg font-semibold leading-tight">Moto Fuel</span>
            <span className="block text-xs text-ink-2 sm:text-sm">{tagline}</span>
          </span>
        </Link>
        <Link
          href="/admin"
          className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Admin
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-10 text-center text-xs text-ink-2">
        Distances to landmarks are straight-line from the start point. Fuel cost per distance pairs each bill with the
        distance its fuel carried you.
      </footer>
    </div>
  );
}
