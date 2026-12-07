'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Briefcase, ChevronDown, CircleHelp, Play, Settings, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/brand-logo';
import { ProfileMenu } from '@/components/profile-menu';
import { useCraftDeskTheme } from '@/components/use-craftdesk-theme';

const questions = [
  {
    question: 'How do I add a client?',
    answer: 'Open Clients in the sidebar and choose Add a client. Enter the client’s name and any contact details you want to keep, then save. You can also use Add a client from the dashboard.',
  },
  {
    question: 'How do I add a job for a client?',
    answer: 'Choose the client from the Clients list. In that client’s dashboard, use the Add a job form to enter the title, price, dates, and description. You can also start from Add a job on the dashboard and select the client there.',
  },
  {
    question: 'What is the difference between billed and paid?',
    answer: 'Billed means you have sent or issued the bill for the work. Paid means you have received the payment. A job can be marked as billed first, then marked paid when the money arrives.',
  },
  {
    question: 'How can I edit client or job details?',
    answer: 'Open the client’s dashboard. Use the pencil button beside the client name to edit contact details, or the pencil beside a job title to update that job’s information.',
  },
  {
    question: 'How do I export a client’s information?',
    answer: 'Open that client’s dashboard and choose Export client data. CraftDesk downloads a spreadsheet with the client’s contact details and job information.',
  },
  {
    question: 'Where can I change my language or theme?',
    answer: 'Open Settings in the sidebar and choose Theme or Account settings. Your language and theme preferences are saved in this browser and apply across the CraftDesk pages you visit here.',
  },
];

const supabase = createClient();

interface FAQClient {
  id: string;
  name: string;
}

export default function FAQPage() {
  const { theme } = useCraftDeskTheme();
  const [clients, setClients] = useState<FAQClient[]>([]);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [clientsOpen, setClientsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadClients = async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, name')
        .order('name', { ascending: true });

      if (cancelled) return;
      if (!error && data) {
        setClients([...data].sort((first, second) =>
          first.name.localeCompare(second.name, undefined, { sensitivity: 'base' }),
        ));
      }
      setClientsLoading(false);
    };

    void loadClients();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={`dashboard-shell min-h-screen bg-[#f7f6f1] text-[#20392e] ${theme === 'dark' ? 'theme-dark' : ''}`}>
      <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-[260px] flex-col overflow-y-auto bg-[#20392e] px-7 py-8 text-white lg:flex">
          <BrandLogo href="/dashboard#overview" light />
          <p className="mt-3 text-xs leading-5 text-white/55">A little more organized, every day.</p>

          <nav className="mt-14 space-y-2" aria-label="Main navigation">
            <Link href="/dashboard#overview" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white">
              <Briefcase className="size-4" aria-hidden="true" />Dashboard
            </Link>
            <div>
              <button
                type="button"
                aria-expanded={clientsOpen}
                onClick={() => setClientsOpen((open) => !open)}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${clientsOpen ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
              >
                <span className="flex items-center gap-3"><Users className="size-4" aria-hidden="true" />Clients</span>
                <ChevronDown className={`size-4 transition-transform ${clientsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {clientsOpen && (
                <div className="ml-4 mt-1 border-l border-white/15 pl-3" role="group" aria-label="Client navigation">
                  <div className="max-h-64 space-y-1 overflow-y-auto" role="group" aria-label="Client list">
                    {clients.map((client) => (
                      <Link key={client.id} href={`/contacts?clientId=${encodeURIComponent(client.id)}`} className="block w-full truncate rounded-lg px-3 py-2.5 text-sm text-white/65 transition hover:bg-white/5 hover:text-white">
                        {client.name}
                      </Link>
                    ))}
                    {!clientsLoading && clients.length === 0 && <p className="px-3 py-2 text-xs text-white/45">No clients yet</p>}
                  </div>
                  <Link href="/contacts/all" className="mt-1 block rounded-lg px-3 py-2.5 text-xs font-semibold text-[#efad85] transition hover:bg-white/5">All clients</Link>
                </div>
              )}
            </div>
            <button
              type="button"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen((open) => !open)}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${settingsOpen ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
            >
              <span className="flex items-center gap-3"><Settings className="size-4" aria-hidden="true" />Settings</span>
              <ChevronDown className={`size-4 transition-transform ${settingsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {settingsOpen && (
              <div className="ml-4 space-y-1 border-l border-white/15 pl-3">
                {[
                  { label: 'Profile', href: '/dashboard#profile' },
                  { label: 'Account settings', href: '/dashboard#account' },
                  { label: 'Theme', href: '/dashboard#theme' },
                ].map(({ label, href }) => (
                  <Link key={label} href={href} className="block rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-white/10 hover:text-white">
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </nav>

          <div className="mt-auto">
            <Link href="/faq" aria-current="page" className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white">
              <CircleHelp className="size-4 text-[#efad85]" aria-hidden="true" />FAQ
            </Link>
            <div className="mt-4 border-t border-white/15 pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#efad85]">CraftDesk</p>
              <p className="mt-2 text-xs leading-5 text-white/55">Built for independent contractors and growing crews.</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 lg:col-start-2">
          <header className="flex items-center justify-between gap-4 border-b border-[#e7e7dd] bg-[#fbfaf6] px-5 py-4 sm:px-10 lg:px-12 lg:py-5">
            <div className="flex min-w-0 items-center gap-4">
              <div className="lg:hidden"><BrandLogo href="/dashboard#overview" /></div>
              <div className="hidden lg:block">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8a948a]">Your workspace</p>
                <p className="mt-1 text-sm font-medium text-[#30463a]">Help for your day-to-day work</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/dashboard#overview" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]">
                <Briefcase className="size-4" aria-hidden="true" /><span className="hidden sm:inline">Dashboard</span><ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
              <ProfileMenu theme={theme} />
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">Help center</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">Frequently asked questions</h1>
              <p className="mt-3 text-sm leading-6 text-[#68766c] sm:text-base">Find quick answers for clients, jobs, billing, and your workspace.</p>
            </div>

            <section className="mt-8 overflow-hidden rounded-2xl border border-[#e5e6dd] bg-white shadow-[0_8px_30px_rgba(32,57,46,0.04)]" aria-labelledby="video-guide-title">
              <div className="grid gap-6 p-6 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:p-8">
                <span className="grid size-14 place-items-center rounded-2xl bg-[#edf2eb] text-[#41644e]">
                  <Play className="ml-0.5 size-6 fill-current" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">Video guide</p>
                  <h2 id="video-guide-title" className="mt-2 text-xl font-semibold tracking-tight text-[#20392e]">Your first day with CraftDesk: a quick tour</h2>
                  <p className="mt-2 text-sm leading-6 text-[#68766c]">See how to add clients, manage jobs, and keep billing details organized.</p>
                </div>
                <iframe
                  className="aspect-video w-full rounded-xl border-0 sm:w-[320px]"
                  src="https://www.youtube.com/embed/UoMqfNC7j3Y"
                  title="Your first day with CraftDesk: a quick tour"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </section>

            <section className="mt-8" aria-labelledby="common-questions-title">
              <h2 id="common-questions-title" className="text-xl font-semibold tracking-tight text-[#20392e]">Common questions</h2>
              <div className="mt-4 space-y-3">
                {questions.map(({ question, answer }) => (
                  <details key={question} className="group rounded-2xl border border-[#e5e6dd] bg-white px-5 py-4 shadow-[0_4px_20px_rgba(32,57,46,0.03)] sm:px-6">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#20392e] sm:text-base">
                      {question}
                      <ChevronDown className="size-4 shrink-0 text-[#41644e] transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <p className="max-w-4xl pt-3 text-sm leading-6 text-[#68766c]">{answer}</p>
                  </details>
                ))}
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
