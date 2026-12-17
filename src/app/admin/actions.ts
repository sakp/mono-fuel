"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { errorState as fail, okState as ok, type ActionState } from "@/lib/action-state";
import { cookieOptions, requireAdmin } from "@/lib/auth/admin";
import { SESSION_COOKIE } from "@/lib/auth/tokens";
import { ConfigError } from "@/lib/db";
import { DataError, countFills, deleteFill, getSettings, insertFill, saveSettings, updateFill } from "@/lib/data";
import { parseCost, parseDate, parseDistance, parseSettings } from "@/lib/validation";

/** Turns known failures into a message for the admin; anything else is logged and kept generic. */
function describe(error: unknown): ActionState {
  if (error instanceof DataError || error instanceof ConfigError) return fail(error.message);
  console.error("[admin] action failed:", error instanceof Error ? error.message : error);
  return fail("Something went wrong. Please try again.");
}

// NOTE: every action calls requireAdmin() itself. A server action is a public
// POST endpoint; hiding the form or guarding the layout is not authorization.

export async function addBill(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    const settings = await getSettings();
    const date = parseDate(form.get("filledOn"));
    if (!date.ok) return fail(date.error);
    const cost = parseCost(form.get("cost"));
    if (!cost.ok) return fail(cost.error);

    const existing = await countFills(admin);
    let distanceKm: number | null = null;
    if (existing > 0) {
      const distance = parseDistance(form.get("distance"), settings.distanceUnit);
      if (!distance.ok) return fail(`Distance since the previous bill: ${distance.error}`);
      distanceKm = distance.value;
    }

    await insertFill(admin, { filledOn: date.value, cost: cost.value, distanceKm });
    revalidatePath("/");
    return ok(existing === 0 ? "Bill 0 saved. The journey begins!" : `Bill ${existing} saved.`);
  } catch (error) {
    return describe(error);
  }
}

export async function updateBill(id: number, _prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    if (!Number.isInteger(id) || id <= 0) return fail("Unknown bill.");
    const settings = await getSettings();
    const date = parseDate(form.get("filledOn"));
    if (!date.ok) return fail(date.error);
    const cost = parseCost(form.get("cost"));
    if (!cost.ok) return fail(cost.error);

    // Only touch the stored distance when the admin actually changed it, so
    // converting km <-> miles for display never nudges the stored value.
    let distanceKm: number | undefined;
    if (form.has("distance") && form.get("distance") !== form.get("distanceInitial")) {
      const distance = parseDistance(form.get("distance"), settings.distanceUnit);
      if (!distance.ok) return fail(`Distance since the previous bill: ${distance.error}`);
      distanceKm = distance.value;
    }

    await updateFill(admin, id, { filledOn: date.value, cost: cost.value, distanceKm });
    revalidatePath("/");
    return ok("Saved.");
  } catch (error) {
    return describe(error);
  }
}

export async function deleteBill(id: number, _prev: ActionState, _form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    if (!Number.isInteger(id) || id <= 0) return fail("Unknown bill.");
    await deleteFill(admin, id);
    revalidatePath("/");
    return ok("Deleted.");
  } catch (error) {
    return describe(error);
  }
}

export async function updateSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    const parsed = parseSettings(form);
    if (!parsed.ok) return fail(parsed.error);
    await saveSettings(admin, parsed.value);
    revalidatePath("/");
    return ok("Settings saved.");
  } catch (error) {
    return describe(error);
  }
}

export async function signOut(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { ...cookieOptions(0), maxAge: 0 });
  redirect("/login");
}
