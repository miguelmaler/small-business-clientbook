import Link from "next/link";
import { ArrowRight, MailCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export default function Page() {
  return (
    <main className="min-h-svh w-full bg-[#f7f6f1] text-[#20392e] lg:grid lg:grid-cols-[1.04fr_0.96fr]">
      <section className="relative hidden min-h-svh overflow-hidden bg-[#20392e] px-12 py-12 text-white lg:flex lg:flex-col xl:px-20">
        <div className="pointer-events-none absolute -right-32 -top-24 size-[30rem] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-16 -top-8 size-[22rem] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 size-[27rem] rounded-full bg-[#b96948]/20 blur-3xl" />
        <BrandLogo light />

        <div className="relative my-auto max-w-xl py-16">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[0.22em] text-[#efad85]">
            Made for the people who make it happen
          </p>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-[-0.055em] xl:text-6xl">
            Make more room for the work you love.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-white/70">
            Bring clients, jobs, and follow-ups together, so every workday feels
            a little more organized from the very first step.
          </p>

          <div className="mt-12 flex items-center gap-4 border-t border-white/15 pt-6">
            <div className="flex -space-x-2" aria-hidden="true">
              <span className="grid size-9 place-items-center rounded-full border-2 border-[#20392e] bg-[#edc4a3] text-xs font-semibold text-[#20392e]">
                J
              </span>
              <span className="grid size-9 place-items-center rounded-full border-2 border-[#20392e] bg-[#d58c68] text-xs font-semibold text-white">
                M
              </span>
              <span className="grid size-9 place-items-center rounded-full border-2 border-[#20392e] bg-[#d6d6b5] text-xs font-semibold text-[#20392e]">
                A
              </span>
            </div>
            <p className="text-sm text-white/65">
              Your business, your clients, all in one calm place.
            </p>
          </div>
        </div>

        <p className="relative text-xs text-white/45">
          Built for independent contractors and growing crews.
        </p>
      </section>

      <section className="flex min-h-svh flex-col px-6 py-8 sm:px-10 lg:px-14 xl:px-24">
        <div className="lg:hidden">
          <BrandLogo />
        </div>
        <div className="flex flex-1 items-center justify-center py-12 lg:py-0">
          <div className="w-full max-w-[420px] rounded-3xl border border-[#e5e6dd] bg-white p-7 shadow-[0_20px_60px_rgba(32,57,46,0.08)] sm:p-9">
            <div className="mb-7 grid size-14 place-items-center rounded-2xl bg-[#edf2eb] text-[#41644e]">
              <MailCheck aria-hidden="true" className="size-7" />
            </div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">
              Account created
            </p>
            <h2 className="text-3xl font-semibold tracking-[-0.045em] text-[#20392e] sm:text-4xl">
              Check your email
            </h2>
            <p className="mt-4 text-sm leading-6 text-[#68766c]">
              We sent you a confirmation link. Open the email and confirm your
              address to finish setting up your CraftDesk account.
            </p>

            <div className="mt-6 rounded-2xl border border-[#d9ded6] bg-[#f7f6f1] p-4">
              <p className="text-sm font-semibold text-[#30463a]">
                What happens next?
              </p>
              <p className="mt-1 text-sm leading-6 text-[#68766c]">
                After confirming your email, sign in to continue to your
                dashboard.
              </p>
            </div>

            <Link
              href="/auth/login"
              className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#41644e] focus-visible:ring-offset-2"
            >
              Continue to sign in
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
        <p className="text-center text-xs text-[#68766c]">
          Your work, a little more organized.
        </p>
      </section>
    </main>
  );
}
