"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type PaymentState = {
  error: string | null;
};

/**
 * Simulated one-time payment. The database function checks who is calling and
 * only ever marks the caller's own account paid, so this action takes no input.
 * Swap the RPC for a Stripe Checkout redirect when real payments are added.
 */
export async function payAction(): Promise<PaymentState> {
  const supabase = await createClient();

  // Server Actions can be POSTed to directly, so check the session here too.
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    redirect("/auth/login");
  }

  const { error } = await supabase.rpc("complete_simulated_payment");

  if (error) {
    return { error: "We couldn't process your payment. Please try again." };
  }

  // Payment is stored in app_metadata, which the session's JWT carries a copy
  // of. Refresh the session so that copy picks up paid_at right away.
  await supabase.auth.refreshSession();

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
