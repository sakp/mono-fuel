import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/PageShell";
import { getAdmin } from "@/lib/auth/admin";
import { authEnv } from "@/lib/auth/env";

export const metadata: Metadata = {
  title: "Sign in - Moto Fuel",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <PageShell tagline="Admin sign-in">
      <Suspense fallback={<div className="mx-auto h-72 max-w-md animate-pulse rounded-2xl bg-line/60" />}>
        <LoginCard searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

const MESSAGES: Record<string, string> = {
  denied: "Sign-in was cancelled.",
  state: "That sign-in expired, or was started in a different browser. Please try again.",
  exchange: "Vercel couldn't complete the sign-in. Please try again.",
  forbidden: "You signed in with Vercel, but this account isn't allowed to administer this site.",
  provider: "Vercel rejected the sign-in request.",
};

const PROVIDER_HINTS: Record<string, string> = {
  invalid_scope: "A permission isn't enabled on your Vercel app. In the app's Permissions, enable the OpenID Connect scopes openid and profile.",
  invalid_request: "Check that this site's callback URL is listed under the app's Authorization Callback URLs.",
  redirect_uri_mismatch: "This site's callback URL isn't listed under the app's Authorization Callback URLs.",
  invalid_client: "The client ID is wrong. Check AUTH_VERCEL_CLIENT_ID.",
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function LoginCard({ searchParams }: { searchParams: SearchParams }) {
  if (await getAdmin()) redirect("/admin");

  const params = await searchParams;
  const error = first(params.error);
  const uid = first(params.uid);
  const providerCode = first(params.code);
  const hint = error === "provider" && providerCode ? PROVIDER_HINTS[providerCode] : undefined;
  const env = authEnv();
  const safeUid = uid && /^[A-Za-z0-9_-]{4,64}$/.test(uid) ? uid : undefined;

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-semibold">Admin sign-in</h1>
      <p className="mt-1 text-sm text-ink-2">Log in with your Vercel account to edit bills and settings.</p>

      {error && error !== "not-configured" && MESSAGES[error] && (
        <div role="alert" className="mt-5 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm">
          <p className="font-medium text-bad">{MESSAGES[error]}</p>
          {error === "provider" && providerCode && /^[a-z_]{3,40}$/.test(providerCode) && (
            <p className="mt-2 text-ink-2">
              Error code: <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">{providerCode}</code>
              {hint ? <> - {hint}</> : null}
            </p>
          )}
          {error === "forbidden" && safeUid && (
            <p className="mt-2 text-ink-2">
              If this is you, add your Vercel user ID to <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">ADMIN_USER_IDS</code>{" "}
              and redeploy (or restart the dev server):
              <code className="mt-2 block break-all rounded bg-surface-2 px-2 py-1.5 text-ink">{safeUid}</code>
            </p>
          )}
        </div>
      )}

      {!env.ok ? (
        <div className="mt-5 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm">
          <p className="font-medium">Sign-in isn&apos;t set up yet.</p>
          <p className="mt-1 text-ink-2">Add these to <code>.env.local</code> (and to Vercel&apos;s environment variables):</p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5 font-mono text-xs">
            {env.missing.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <p className="mt-2 text-ink-2">The README walks through creating the Vercel app.</p>
        </div>
      ) : (
        // A plain link on purpose: this is a redirecting route handler that sets a cookie, not a page to prefetch.
        <a
          href="/api/auth/login"
          className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
        >
          <svg viewBox="0 0 76 65" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M37.59.25l36.95 64H.64l36.95-64z" />
          </svg>
          Continue with Vercel
        </a>
      )}
    </section>
  );
}
