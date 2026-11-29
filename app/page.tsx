import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CircleDollarSign,
  ClipboardList,
  UsersRound,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const features = [
  {
    icon: UsersRound,
    title: "Know your clients",
    description:
      "Keep contact details and the notes you need close at hand.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Keep jobs moving",
    description:
      "See what is underway, what is finished, and what needs attention.",
  },
  {
    icon: CircleDollarSign,
    title: "Stay on top of payment",
    description:
      "Track job amounts and see which work has been paid for.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f6f1] text-[#20392e]">
      <header className="border-b border-[#e7e7dd] bg-[#fbfaf6]">
        <nav
          className="mx-auto flex h-[76px] w-full max-w-7xl items-center justify-between px-5 sm:px-8"
          aria-label="Main navigation"
        >
          <BrandLogo href="/" />
          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="rounded-full px-4 py-2.5 text-sm font-semibold text-[#41644e] transition hover:bg-[#edf2eb]"
            >
              Sign in
            </Link>
            <Link
              href="/auth/sign-up"
              className="rounded-full bg-[#20392e] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#304b3d]"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[1fr_0.95fr] lg:gap-16 lg:pb-28 lg:pt-24">
        <div className="relative z-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#dce4d9] bg-white/75 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#41644e]">
            <span className="size-2 rounded-full bg-[#bd6845]" aria-hidden="true" />
            A calmer way to run the day
          </p>
          <h1 className="mt-6 max-w-2xl text-5xl font-semibold leading-[1.04] tracking-[-0.065em] text-[#20392e] sm:text-6xl lg:text-[4.4rem]">
            Good work deserves a little less paperwork.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#68766c] sm:text-lg sm:leading-8">
            CraftDesk keeps your clients, jobs, and payments together, so you
            can spend less time tracking details and more time doing the work.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/auth/sign-up"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(189,104,69,0.18)] transition hover:bg-[#a95737]"
            >
              Create your workspace
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-[#d9ded6] bg-white px-5 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]"
            >
              I already have an account
            </Link>
          </div>
          <p className="mt-5 text-xs leading-5 text-[#8a948a]">
            A straightforward home for the people and projects behind your
            business.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[570px] lg:ml-auto">
          <div className="absolute -right-16 -top-16 size-56 rounded-full bg-[#e9e8d8] blur-3xl" aria-hidden="true" />
          <div className="absolute -bottom-12 -left-10 size-48 rounded-full bg-[#f1ddd0] blur-3xl" aria-hidden="true" />
          <div className="relative rounded-[28px] border border-[#e5e6dd] bg-white p-4 shadow-[0_24px_80px_rgba(32,57,46,0.12)] sm:p-6">
            <div className="flex items-center justify-between border-b border-[#eef0e9] pb-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[#20392e] text-white">
                  <ClipboardList className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#20392e]">Your workspace</p>
                  <p className="mt-0.5 text-xs text-[#8a948a]">Everything in its place</p>
                </div>
              </div>
              <span className="rounded-full bg-[#edf2eb] px-3 py-1.5 text-[11px] font-semibold text-[#41644e]">
                This week
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#f7f8f4] p-4">
                <div className="flex items-center justify-between text-[#68766c]">
                  <span className="text-xs font-medium">Active jobs</span>
                  <BriefcaseBusiness className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#20392e]">08</p>
                <p className="mt-1 text-[11px] text-[#8a948a]">A good week of work</p>
              </div>
              <div className="rounded-2xl bg-[#fbf4ef] p-4">
                <div className="flex items-center justify-between text-[#916249]">
                  <span className="text-xs font-medium">To follow up</span>
                  <CircleDollarSign className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#20392e]">03</p>
                <p className="mt-1 text-[11px] text-[#8a948a]">Keep payments in view</p>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#20392e]">Recent work</h2>
                <span className="text-xs font-medium text-[#8a948a]">A quick snapshot</span>
              </div>
              <div className="space-y-2.5">
                <div className="flex items-center gap-3 rounded-xl border border-[#eef0e9] p-3.5">
                  <span className="grid size-9 place-items-center rounded-xl bg-[#edf2eb] text-[#41644e]">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#30463a]">Porch refresh</p>
                    <p className="mt-0.5 text-xs text-[#8a948a]">Jordan Lee · Completed</p>
                  </div>
                  <span className="text-sm font-semibold text-[#30463a]">$840</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-[#eef0e9] p-3.5">
                  <span className="grid size-9 place-items-center rounded-xl bg-[#fbefe8] text-[#bd6845]">
                    <BriefcaseBusiness className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#30463a]">Kitchen cabinet install</p>
                    <p className="mt-0.5 text-xs text-[#8a948a]">Sam Rivera · In progress</p>
                  </div>
                  <span className="text-sm font-semibold text-[#30463a]">$2,400</span>
                </div>
              </div>
            </div>
          </div>
          <div className="relative mx-auto mt-4 flex w-fit items-center gap-2 rounded-full border border-[#e5e6dd] bg-white px-4 py-2.5 text-xs font-medium text-[#68766c] shadow-sm sm:absolute sm:-bottom-5 sm:left-[-26px] sm:mt-0">
            <span className="grid size-6 place-items-center rounded-full bg-[#edf2eb] text-[#41644e]">
              <UsersRound className="size-3.5" aria-hidden="true" />
            </span>
            Your people and projects, together
          </div>
        </div>
      </section>

      <section className="border-y border-[#e7e7dd] bg-[#fbfaf6]">
        <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">
              Made for the workday
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">
              The details that keep a business moving.
            </h2>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-2xl border border-[#e5e6dd] bg-white p-5 sm:p-6"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-[#edf2eb] text-[#41644e]">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-[#20392e]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#68766c]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-7 text-xs text-[#8a948a] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <BrandLogo href="/" compact />
        <p>CraftDesk · A little more organized, every day.</p>
      </footer>
    </main>
  );
}
