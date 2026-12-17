import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { BrandMark } from "@/components/PageShell";
import { getAdmin } from "@/lib/auth/admin";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: "Admin - Moto Fuel",
  robots: { index: false, follow: false },
};

// The layout is only chrome. Authorization happens in every page (and every
// server action) via requireAdmin(): layouts don't re-render on client navigation,
// so they can't be the gate.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-10 pt-5 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <BrandMark />
          <span className="text-lg font-semibold">Moto Fuel</span>
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-2">Admin</span>
        </Link>
        <div className="flex items-center gap-3">
          <Suspense fallback={null}>
            <WhoAmI />
          </Suspense>
          <Link href="/" className="text-sm font-medium text-ink-2 hover:text-ink">
            View site
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <AdminNav />

      <main className="mt-6 flex-1">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-line/60" aria-busy="true" />}>{children}</Suspense>
      </main>
    </div>
  );
}

async function WhoAmI() {
  const admin = await getAdmin();
  if (!admin) return null;
  return <span className="hidden text-sm text-ink-2 sm:inline">{admin.username ?? admin.name ?? "Signed in"}</span>;
}
