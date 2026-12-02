"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSignInDestination } from "@/lib/billing";
import { createClient } from "@/lib/supabase/server";

export type SignInState = {
  error: string | null;
};

export async function signInAction(
  _previousState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return { error: "Enter your email address and password." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
    redirect("/auth/mfa");
  }

  revalidatePath("/", "layout");
  redirect(getSignInDestination(data.user));
}
