// Shared by server actions and the client forms that call them. Kept out of the
// "use server" file because that file may only export async functions.

export type ActionState = {
  status: "idle" | "ok" | "error";
  message: string;
};

export const IDLE: ActionState = { status: "idle", message: "" };
export const okState = (message: string): ActionState => ({ status: "ok", message });
export const errorState = (message: string): ActionState => ({ status: "error", message });
