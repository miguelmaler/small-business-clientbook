import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { createClient } from "@/lib/supabase/server";
import { getAccountAccess, type AccountAccess } from "@/lib/billing";
import { PayForm } from "./pay-form";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long" });

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function StatusMessage({ access }: { access: AccountAccess }) {
  switch (access.status) {
    case "paid":
      return (
        <>
          <h1 className="text-2xl font-semibold">You&apos;re all set</h1>
          <p className="text-muted-foreground">
            Paid on {dateFormat.format(access.paidAt)}. Your account is fully unlocked.
          </p>
          <Link href="/dashboard" className="text-sm font-medium underline">
            Back to your dashboard
          </Link>
        </>
      );
    case "trialing":
      return (
        <>
          <h1 className="text-2xl font-semibold">Free trial</h1>
          <p className="text-muted-foreground">
            {plural(access.daysLeft, "day")} left, ending{" "}
            {dateFormat.format(access.trialEndsAt)}. Pay any time to keep full access
            when it ends.
          </p>
          <PayForm />
        </>
      );
    case "locked":
      return (
        <>
          <h1 className="text-2xl font-semibold">Your free trial has ended</h1>
          <p className="text-muted-foreground">
            Your account is read-only. You can still view your clients and jobs, but
            you can&apos;t add or change anything until you pay.
          </p>
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            If you don&apos;t pay, your account and all of its data will be permanently
            deleted on {dateFormat.format(access.deletionAt)} (
            {plural(access.daysUntilDeletion, "day")} from now).
          </p>
          <PayForm />
          <Link href="/dashboard" className="text-sm font-medium underline">
            View my data (read-only)
          </Link>
        </>
      );
  }
}

async function BillingStatus() {
  const supabase = await createClient();

  // getUser() asks the Auth server for the current record, so a payment made a
  // moment ago shows up. getClaims() reads the JWT, which can be stale.
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/auth/login");
  }

  return <StatusMessage access={getAccountAccess(data.user)} />;
}

export default function BillingPage() {
  return (
    <main className="flex min-h-svh flex-col items-center bg-[#f7f6f1] px-6 py-8 text-[#20392e]">
      <div className="w-full max-w-md">
        <BrandLogo href="/dashboard" />
      </div>
      <section className="my-auto flex w-full max-w-md flex-col gap-4 rounded-xl border bg-white p-8 shadow-sm">
        <Suspense fallback={<p className="text-muted-foreground">Loading billing details...</p>}>
          <BillingStatus />
        </Suspense>
      </section>
    </main>
  );
}
