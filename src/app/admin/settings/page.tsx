import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth/admin";
import { ConfigError } from "@/lib/db";
import { DataError, getSettings } from "@/lib/data";

export default async function AdminSettingsPage() {
  await requireAdmin();

  let settings;
  try {
    settings = await getSettings();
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

  return (
    <section aria-labelledby="settings-title" className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <h1 id="settings-title" className="mb-5 text-lg font-semibold">
        Settings
      </h1>
      <SettingsForm settings={settings} />
    </section>
  );
}
