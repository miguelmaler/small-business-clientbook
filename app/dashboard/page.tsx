'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand-logo';
import { useCraftDeskTheme } from '@/components/use-craftdesk-theme';
import {
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  Check,
  CircleDollarSign,
  ChevronDown,
  DollarSign,
  LockKeyhole,
  Moon,
  Palette,
  Plus,
  Settings,
  Sun,
  Users,
  UserRound,
} from 'lucide-react';

type DashboardSection = 'overview' | 'profile' | 'account' | 'theme';
const supabase = createClient();

interface Job {
  id: string;
  user_id: string;
  client_id: string;
  title: string;
  description: string | null;
  status: string;
  amount: number;
  billed: boolean;
  paid: boolean;
  created_at: string;
}

interface ClientOption {
  id: string;
  name: string;
}

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<DashboardSection>('overview');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { theme, chooseTheme } = useCraftDeskTheme();
  const [profile, setProfile] = useState({ name: 'Your profile', email: '—', phone: '' });
  const [profileDraft, setProfileDraft] = useState({ name: '', email: '', phone: '' });
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [profileConfirmOpen, setProfileConfirmOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const noProfileButtonRef = useRef<HTMLButtonElement>(null);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [jobReminders, setJobReminders] = useState(true);
  const [updatingPaidJobId, setUpdatingPaidJobId] = useState<string | null>(null);
  const [jobToConfirmPaid, setJobToConfirmPaid] = useState<Job | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const noPaymentButtonRef = useRef<HTMLButtonElement>(null);
  const paymentTriggerRef = useRef<HTMLButtonElement | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [clientId, setClientId] = useState('');

  const loadDashboardData = async () => {
    setLoading(true);
    const [jobsRes, clientsRes] = await Promise.all([
      supabase.from('jobs').select('*').order('created_at', { ascending: false }),
      supabase.from('clients').select('id, name'),
    ]);

    if (jobsRes.data) setJobs(jobsRes.data);
    if (clientsRes.data) setClients(clientsRes.data);
    setLoading(false);
  };

  useEffect(() => {
    loadDashboardData();
    const requestedSection = window.location.hash.slice(1);
    if (requestedSection === 'profile' || requestedSection === 'account' || requestedSection === 'theme') {
      setSection(requestedSection);
      setSettingsOpen(true);
    }
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setProfile({
        name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Your profile',
        email: user.email || '—',
        phone: user.user_metadata?.phone || '',
      });
    });

    const savedPreferences = window.localStorage.getItem('craftdesk-account-preferences');
    if (savedPreferences) {
      try {
        const preferences = JSON.parse(savedPreferences) as { emailUpdates?: boolean; jobReminders?: boolean };
        if (typeof preferences.emailUpdates === 'boolean') setEmailUpdates(preferences.emailUpdates);
        if (typeof preferences.jobReminders === 'boolean') setJobReminders(preferences.jobReminders);
      } catch {
        window.localStorage.removeItem('craftdesk-account-preferences');
      }
    }
  }, []);

  const saveAccountPreferences = (next: { emailUpdates: boolean; jobReminders: boolean }) => {
    setEmailUpdates(next.emailUpdates);
    setJobReminders(next.jobReminders);
    window.localStorage.setItem('craftdesk-account-preferences', JSON.stringify(next));
  };

  const startProfileEdit = () => {
    setProfileDraft(profile);
    setProfileError(null);
    setProfileNotice(null);
    setProfileEditOpen(true);
  };

  const saveProfile = async () => {
    setProfileSaving(true);
    setProfileError(null);

    const normalizedName = profileDraft.name.trim();
    const normalizedEmail = profileDraft.email.trim();
    const normalizedPhone = profileDraft.phone.trim();
    const emailChanged = normalizedEmail.toLowerCase() !== profile.email.toLowerCase();
    const updates: { email?: string; data: { full_name: string; name: string; phone: string } } = {
      data: { full_name: normalizedName, name: normalizedName, phone: normalizedPhone },
    };
    if (emailChanged) updates.email = normalizedEmail;

    const { data, error } = await supabase.auth.updateUser(updates);
    setProfileSaving(false);
    setProfileConfirmOpen(false);

    if (error) {
      setProfileError(error.message || 'We couldn’t update your profile. Please try again.');
      return;
    }

    setProfile({
      name: normalizedName,
      email: data.user?.email || profile.email,
      phone: normalizedPhone,
    });
    setProfileEditOpen(false);
    setProfileNotice(emailChanged
      ? `Your profile was saved. Check ${normalizedEmail} for a confirmation link to finish changing your sign-in email.`
      : 'Your profile changes have been saved.');
  };

  const handleProfileDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !profileSaving) {
      setProfileConfirmOpen(false);
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      const targetButton = event.shiftKey ? buttons[buttons.length - 1] : buttons[0];
      targetButton?.focus();
    }
  };

  useEffect(() => {
    if (profileConfirmOpen) noProfileButtonRef.current?.focus();
  }, [profileConfirmOpen]);

  const sectionTitle = {
    overview: 'Your workspace',
    profile: 'Profile',
    account: 'Account settings',
    theme: 'Theme',
  }[section];

  useEffect(() => {
    if (jobToConfirmPaid) {
      noPaymentButtonRef.current?.focus();
    } else {
      paymentTriggerRef.current?.focus();
    }
  }, [jobToConfirmPaid]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from('jobs').insert([
      {
        user_id: user ? user.id : '00000000-0000-0000-0000-000000000000',
        client_id: clientId,
        title,
        description,
        status: 'pending',
        amount: parseFloat(amount) || 0,
        billed: false,
        paid: false,
      },
    ]);

    if (error) {
      alert('Error creating job: ' + error.message);
    } else {
      setTitle('');
      setDescription('');
      setAmount('');
      loadDashboardData();
    }
  };

  const toggleJobPaid = async (job: Job) => {
    if (updatingPaidJobId) return;

    setUpdatingPaidJobId(job.id);

    const animationDuration = job.paid || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : 700;
    const animationFinished = new Promise<void>((resolve) => {
      window.setTimeout(resolve, animationDuration);
    });
    const updateResult = supabase
      .from('jobs')
      .update({ paid: !job.paid, status: !job.paid ? 'done' : 'pending' })
      .eq('id', job.id);

    const [{ error }] = await Promise.all([updateResult, animationFinished]);

    if (error) {
      setUpdatingPaidJobId(null);
      setPaymentError('We couldn’t update the payment status. Please try again.');
      return;
    }

    setPaymentError(null);
    setJobs((currentJobs) =>
      currentJobs.map((currentJob) =>
        currentJob.id === job.id
          ? { ...currentJob, paid: !job.paid, status: !job.paid ? 'done' : 'pending' }
          : currentJob,
      ),
    );
    setUpdatingPaidJobId(null);
  };

  const requestPaymentUpdate = (job: Job, button: HTMLButtonElement) => {
    paymentTriggerRef.current = button;
    setPaymentError(null);

    if (job.paid) {
      toggleJobPaid(job);
      return;
    }

    setJobToConfirmPaid(job);
  };

  const confirmPaymentUpdate = () => {
    if (!jobToConfirmPaid) return;

    const job = jobToConfirmPaid;
    setJobToConfirmPaid(null);
    toggleJobPaid(job);
  };

  const handlePaymentDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setJobToConfirmPaid(null);
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      const dialog = event.currentTarget;
      const buttons = dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      const targetButton = event.shiftKey ? buttons[buttons.length - 1] : buttons[0];
      targetButton?.focus();
    }
  };

  const pendingJobs = jobs.filter((j) => j.status === 'pending').length;
  const totalRevenue = jobs
    .filter((j) => j.paid)
    .reduce((sum, j) => sum + Number(j.amount || 0), 0);

  return (
    <div className={`dashboard-shell min-h-screen bg-[#f7f6f1] text-[#20392e] ${theme === 'dark' ? 'theme-dark' : ''}`}>
      <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden min-h-screen flex-col bg-[#20392e] px-7 py-8 text-white lg:flex">
          <BrandLogo href="/dashboard" light />
          <p className="mt-3 text-xs leading-5 text-white/55">
            A little more organized, every day.
          </p>

          <nav className="mt-14 space-y-2" aria-label="Main navigation">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white"
              aria-current="page"
            >
              <Briefcase className="size-4 text-[#efad85]" aria-hidden="true" />
              Dashboard
            </Link>
            <Link
              href="/contacts"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <Users className="size-4" aria-hidden="true" />
              Clients
            </Link>
            <div>
              <button
                type="button"
                aria-expanded={settingsOpen}
                onClick={() => {
                  setSettingsOpen((open) => !open);
                  if (!settingsOpen) setSection('profile');
                }}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${settingsOpen ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
              >
                <span className="flex items-center gap-3"><Settings className="size-4" aria-hidden="true" />Settings</span>
                <ChevronDown className={`size-4 transition-transform ${settingsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {settingsOpen && (
                <div className="ml-4 mt-1 space-y-1 border-l border-white/15 pl-3">
                  {([
                    ['profile', 'Profile', UserRound],
                    ['account', 'Account settings', LockKeyhole],
                    ['theme', 'Theme', theme === 'dark' ? Moon : Sun],
                  ] as const).map(([target, label, Icon]) => (
                    <button
                      key={target}
                      type="button"
                      onClick={() => setSection(target)}
                      aria-current={section === target ? 'page' : undefined}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition ${section === target ? 'bg-white/10 font-semibold text-[#efad85]' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />{label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="mt-auto border-t border-white/15 pt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#efad85]">
              CraftDesk
            </p>
            <p className="mt-2 text-xs leading-5 text-white/55">
              Built for independent contractors and growing crews.
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="flex items-center justify-between border-b border-[#e7e7dd] bg-[#fbfaf6] px-6 py-5 sm:px-10 lg:px-12">
            <div className="lg:hidden">
              <BrandLogo href="/dashboard" />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8a948a]">
                {sectionTitle}
              </p>
              <p className="mt-1 text-sm font-medium text-[#30463a]">
                {section === 'overview' ? 'Clients, jobs, and follow-ups in one place' : 'Manage your CraftDesk workspace'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/contacts"
                className="inline-flex items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]"
              >
                <Users className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Clients</span>
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => { setSettingsOpen(true); setSection('profile'); }}
                className="inline-flex items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] lg:hidden"
              >
                <Settings className="size-4" aria-hidden="true" /><span>Settings</span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-10 sm:py-10 lg:px-12">
            {settingsOpen && (
              <nav className="mb-6 flex gap-2 overflow-x-auto lg:hidden" aria-label="Settings sections">
                {([
                  ['profile', 'Profile'],
                  ['account', 'Account settings'],
                  ['theme', 'Theme'],
                ] as const).map(([target, label]) => (
                  <button key={target} type="button" onClick={() => setSection(target)} aria-current={section === target ? 'page' : undefined} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${section === target ? 'border-[#41644e] bg-[#edf2eb] text-[#41644e]' : 'border-[#d9ded6] bg-white text-[#68766c]'}`}>
                    {label}
                  </button>
                ))}
              </nav>
            )}
            {section === 'profile' && (
              <section id="profile" aria-labelledby="profile-title" className="mx-auto max-w-4xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">Your workspace</p>
                <h1 id="profile-title" className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">Your profile</h1>
                <p className="mt-2 text-sm leading-6 text-[#68766c]">View and update the account details you use with CraftDesk.</p>
                {profileNotice && <p role="status" className="mt-5 rounded-xl border border-[#d9ded6] bg-[#edf2eb] px-4 py-3 text-sm leading-6 text-[#41644e]">{profileNotice}</p>}
                {profileError && !profileEditOpen && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{profileError}</p>}
                <div className="mt-8 rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-8">
                  {profileEditOpen ? (
                    <form
                      className="space-y-5"
                      onSubmit={(event) => {
                        event.preventDefault();
                        setProfileError(null);
                        setProfileConfirmOpen(true);
                      }}
                    >
                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className="block text-sm font-medium text-[#30463a]">
                          Name
                          <input required maxLength={100} autoComplete="name" value={profileDraft.name} onChange={(event) => setProfileDraft({ ...profileDraft, name: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-base text-[#20392e] outline-none transition focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                        </label>
                        <label className="block text-sm font-medium text-[#30463a]">
                          Email address
                          <input required type="email" maxLength={320} autoComplete="email" value={profileDraft.email} onChange={(event) => setProfileDraft({ ...profileDraft, email: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-base text-[#20392e] outline-none transition focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                        </label>
                        <label className="block text-sm font-medium text-[#30463a] sm:col-span-2">
                          Phone number <span className="font-normal text-[#8a948a]">(optional)</span>
                          <input type="tel" maxLength={40} autoComplete="tel" value={profileDraft.phone} onChange={(event) => setProfileDraft({ ...profileDraft, phone: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-base text-[#20392e] outline-none transition focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                        </label>
                      </div>
                      {profileError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{profileError}</p>}
                      <div className="flex flex-wrap gap-3 border-t border-[#e5e6dd] pt-5">
                        <button type="button" onClick={() => { setProfileEditOpen(false); setProfileError(null); }} className="inline-flex h-11 items-center justify-center rounded-xl border border-[#d9ded6] px-5 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]">Cancel</button>
                        <button type="submit" className="inline-flex h-11 items-center justify-center rounded-xl bg-[#20392e] px-5 text-sm font-semibold text-white transition hover:bg-[#304d3e]">Confirm changes</button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl bg-[#fbfaf6] p-5"><p className="text-sm text-[#68766c]">Name</p><p className="mt-1 break-words text-lg font-semibold text-[#20392e]">{profile.name}</p></div>
                        <div className="rounded-xl bg-[#fbfaf6] p-5"><p className="text-sm text-[#68766c]">Email address</p><p className="mt-1 break-all text-lg font-semibold text-[#20392e]">{profile.email}</p></div>
                        <div className="rounded-xl bg-[#fbfaf6] p-5"><p className="text-sm text-[#68766c]">Phone number</p><p className="mt-1 break-words text-lg font-semibold text-[#20392e]">{profile.phone || 'Not provided'}</p></div>
                        <div className="rounded-xl bg-[#fbfaf6] p-5"><p className="text-sm text-[#68766c]">Account type</p><p className="mt-1 text-lg font-semibold text-[#20392e]">Contractor</p></div>
                      </div>
                      <button type="button" onClick={startProfileEdit} className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#20392e] px-5 text-sm font-semibold text-white transition hover:bg-[#304d3e]">
                        <UserRound className="size-4" aria-hidden="true" /> Update profile
                      </button>
                    </>
                  )}
                </div>
              </section>
            )}

            {section === 'account' && (
              <section id="account" aria-labelledby="account-title" className="mx-auto max-w-4xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">Your workspace</p>
                <h1 id="account-title" className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">Account settings</h1>
                <p className="mt-2 text-sm leading-6 text-[#68766c]">Manage your notification and account preferences.</p>
                <div className="mt-8 space-y-5 rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-8">
                  <div className="rounded-xl border border-[#eef0e9] bg-[#fbfaf6] p-5">
                    <div className="flex items-start gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf2eb] text-[#41644e]"><Users className="size-5" aria-hidden="true" /></span><div><h2 className="font-semibold text-[#20392e]">Notifications</h2><p className="mt-1 text-sm leading-6 text-[#68766c]">Choose which updates you would like CraftDesk to send you. These preferences are saved in this browser.</p></div></div>
                    <div className="mt-5 divide-y divide-[#e5e6dd]">
                      {([
                        { key: 'emailUpdates', label: 'Email updates', help: 'Account and important workspace updates.', enabled: emailUpdates },
                        { key: 'jobReminders', label: 'Job reminders', help: 'Reminders about jobs that need a follow-up.', enabled: jobReminders },
                      ] as const).map(({ key, label, help, enabled }) => (
                        <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-4">
                          <span><span className="block text-sm font-semibold text-[#30463a]">{label}</span><span className="mt-1 block text-sm text-[#8a948a]">{help}</span></span>
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={(event) => saveAccountPreferences({ emailUpdates: key === 'emailUpdates' ? event.target.checked : emailUpdates, jobReminders: key === 'jobReminders' ? event.target.checked : jobReminders })}
                            className="size-5 shrink-0 accent-[#41644e]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-4 rounded-xl border border-[#eef0e9] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fbefe8] text-[#bd6845]"><LockKeyhole className="size-5" aria-hidden="true" /></span><div><h2 className="font-semibold text-[#20392e]">Password and sign-in</h2><p className="mt-1 text-sm leading-6 text-[#68766c]">Update your password using the secure sign-in recovery flow.</p></div></div>
                    <Link href="/auth/forgot-password" className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#d9ded6] px-4 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]">Manage password</Link>
                  </div>
                </div>
              </section>
            )}

            {section === 'theme' && (
              <section id="theme" aria-labelledby="theme-title" className="mx-auto max-w-4xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">Make it yours</p>
                <h1 id="theme-title" className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">Theme</h1>
                <p className="mt-2 text-sm leading-6 text-[#68766c]">Choose the look that feels right for your workspace.</p>
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  {([
                    ['light', 'Light', 'A warm, bright workspace.', Sun],
                    ['dark', 'Dark', 'A calm, low-light workspace.', Moon],
                  ] as const).map(([value, label, description, Icon]) => (
                    <button key={value} type="button" onClick={() => chooseTheme(value)} aria-pressed={theme === value} className={`rounded-2xl border p-5 text-left transition ${theme === value ? 'border-[#41644e] bg-[#edf2eb] ring-2 ring-[#41644e]/15' : 'border-[#e5e6dd] bg-white hover:border-[#bd6845]'}`}>
                      <span className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-[#20392e] text-[#efad85]"><Icon className="size-5" aria-hidden="true" /></span>{theme === value && <Check className="size-5 text-[#41644e]" aria-label="Selected" />}</span>
                      <span className="mt-5 block font-semibold text-[#20392e]">{label}</span><span className="mt-1 block text-sm text-[#68766c]">{description}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#e5e6dd] bg-[#fbfaf6] p-4 text-sm leading-6 text-[#68766c]"><Palette className="mt-0.5 size-4 shrink-0 text-[#bd6845]" aria-hidden="true" />Your theme choice is saved in this browser and applied across the dashboard.</div>
              </section>
            )}

            {section === 'overview' && <>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">
                  Business overview
                </p>
                <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">
                  Good work starts here.
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#68766c]">
                  Keep an eye on the jobs in motion and the people who make your business run.
                </p>
              </div>
              <a
                href="#new-job"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737]"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add a job
              </a>
            </div>

            <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Business summary">
              <article className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#68766c]">Total clients</p>
                  <span className="grid size-10 place-items-center rounded-xl bg-[#edf2eb] text-[#41644e]">
                    <Users className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight text-[#20392e]">{clients.length}</p>
                <p className="mt-1 text-xs text-[#8a948a]">People in your directory</p>
              </article>

              <article className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#68766c]">Jobs in progress</p>
                  <span className="grid size-10 place-items-center rounded-xl bg-[#fbefe8] text-[#bd6845]">
                    <Briefcase className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight text-[#20392e]">{pendingJobs}</p>
                <p className="mt-1 text-xs text-[#8a948a]">Ready for your next follow-up</p>
              </article>

              <article className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:col-span-2 xl:col-span-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#68766c]">Paid revenue</p>
                  <span className="grid size-10 place-items-center rounded-xl bg-[#f1f0e3] text-[#78763d]">
                    <CircleDollarSign className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight text-[#20392e]">
                  ${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="mt-1 text-xs text-[#8a948a]">From completed, paid work</p>
              </article>
            </section>

            <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
              <section className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-[#20392e]">Recent jobs</h2>
                    <p className="mt-1 text-sm text-[#8a948a]">A quick look at what’s on your plate.</p>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f7f6f1] text-[#41644e]">
                    <CalendarDays className="size-5" aria-hidden="true" />
                  </span>
                </div>

                {loading ? (
                  <p className="py-12 text-center text-sm text-[#8a948a]">Loading your jobs…</p>
                ) : jobs.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed border-[#d9ded6] bg-[#fbfaf6] px-5 py-10 text-center">
                    <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#edf2eb] text-[#41644e]">
                      <Briefcase className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-sm font-semibold text-[#30463a]">No jobs recorded yet</h3>
                    <p className="mt-1 text-sm text-[#8a948a]">Add your first job to start tracking progress.</p>
                  </div>
                ) : (
                  <div className="mt-6 divide-y divide-[#eef0e9]">
                    {paymentError && (
                      <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                        {paymentError}
                      </p>
                    )}
                    {jobs.map((job) => {
                      const jobState = job.paid
                        ? { label: 'Paid', className: 'bg-[#edf2eb] text-[#41644e]' }
                        : job.status === 'done'
                          ? { label: 'Completed', className: 'bg-[#f1f0e3] text-[#78763d]' }
                          : { label: 'In progress', className: 'bg-[#fbefe8] text-[#a95737]' };

                      return (
                        <article key={job.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate font-semibold text-[#20392e]">{job.title}</h3>
                              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${jobState.className}`}>
                                {jobState.label}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-sm text-[#68766c]">
                              {job.description || 'No description added'}
                            </p>
                            <p className="mt-2 text-sm font-semibold text-[#30463a]">
                              ${Number(job.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(event) => requestPaymentUpdate(job, event.currentTarget)}
                            disabled={updatingPaidJobId !== null}
                            aria-label={job.paid ? `Mark ${job.title} as unpaid` : `Mark ${job.title} as paid`}
                            title={job.paid ? 'Mark as unpaid' : 'Mark as paid'}
                            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                              job.paid
                                ? 'border-[#cbdccf] bg-[#edf5ed] text-[#2f6943] hover:border-[#9dbba5] hover:bg-[#e3efe4]'
                                : 'border-[#20392e] bg-[#20392e] text-white hover:bg-[#304b3d]'
                            }`}
                          >
                            {updatingPaidJobId === job.id && !job.paid ? (
                              <span className="relative grid size-4 place-items-center" aria-hidden="true">
                                <CircleDollarSign className="size-4 opacity-35" />
                                <DollarSign className="payment-dollar-animation absolute size-3.5" />
                              </span>
                            ) : job.paid ? (
                              <Check className="size-3.5" aria-hidden="true" />
                            ) : (
                              <CircleDollarSign className="size-3.5" aria-hidden="true" />
                            )}
                            {job.paid ? 'Paid' : 'Mark as paid'}
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section id="new-job" className="scroll-mt-6 rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-6">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">Quick entry</p>
                  <h2 className="mt-2 text-lg font-semibold tracking-tight text-[#20392e]">Add a job</h2>
                  <p className="mt-1 text-sm text-[#8a948a]">Keep the next piece of work moving.</p>
                </div>

                <form onSubmit={handleCreateJob} className="space-y-4">
                  <div className="grid gap-2">
                    <label htmlFor="job-client" className="text-sm font-medium text-[#30463a]">Client</label>
                    <select
                      id="job-client"
                      required
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    >
                      <option value="">Select a client</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>{client.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="job-title" className="text-sm font-medium text-[#30463a]">Job title</label>
                    <input
                      id="job-title"
                      type="text"
                      placeholder="Kitchen remodel"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="job-amount" className="text-sm font-medium text-[#30463a]">Amount</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#8a948a]">$</span>
                      <input
                        id="job-amount"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white pl-7 pr-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="job-description" className="text-sm font-medium text-[#30463a]">Description <span className="font-normal text-[#99a39a]">(optional)</span></label>
                    <textarea
                      id="job-description"
                      rows={3}
                      placeholder="A few details about the work"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full resize-y rounded-xl border border-[#d9ded6] bg-white px-3 py-2.5 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737]"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    Create job
                  </button>
                </form>
              </section>
            </div>
            </>}
          </main>
        </div>
      </div>
      {jobToConfirmPaid && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#17251e]/50 p-4 backdrop-blur-[2px]"
          onKeyDown={handlePaymentDialogKeyDown}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="payment-confirmation-title"
            aria-describedby="payment-confirmation-description"
            className="w-full max-w-md rounded-2xl border border-[#e5e6dd] bg-white p-6 shadow-[0_24px_80px_rgba(17,34,24,0.24)] sm:p-7"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-[#fbefe8] text-[#bd6845]" aria-hidden="true">
              <CircleDollarSign className="size-5" />
            </span>
            <h2 id="payment-confirmation-title" className="mt-5 text-xl font-semibold tracking-tight text-[#20392e]">
              Confirm payment status
            </h2>
            <p id="payment-confirmation-description" className="mt-3 text-sm leading-6 text-[#68766c]">
              This item seems not to be paid, a bill needs to be processed, are you sure you want to continue?
            </p>
            <p className="mt-3 rounded-xl bg-[#f7f6f1] px-4 py-3 text-sm font-semibold text-[#30463a]">
              {jobToConfirmPaid.title}
            </p>
            <div className="mt-7 flex items-center justify-between gap-3">
              <button
                ref={noPaymentButtonRef}
                type="button"
                onClick={() => setJobToConfirmPaid(null)}
                className="inline-flex h-11 min-w-24 items-center justify-center rounded-xl border border-[#d9ded6] bg-white px-5 text-sm font-semibold text-[#41644e] transition hover:bg-[#f7f8f4]"
              >
                No
              </button>
              <button
                type="button"
                onClick={confirmPaymentUpdate}
                className="inline-flex h-11 min-w-24 items-center justify-center rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737]"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
      {profileConfirmOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#17251e]/50 p-4 backdrop-blur-[2px]" onKeyDown={handleProfileDialogKeyDown}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="profile-confirmation-title"
            aria-describedby="profile-confirmation-description"
            className="w-full max-w-md rounded-2xl border border-[#e5e6dd] bg-white p-6 shadow-[0_24px_80px_rgba(17,34,24,0.24)] sm:p-7"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-[#edf2eb] text-[#41644e]" aria-hidden="true">
              <UserRound className="size-5" />
            </span>
            <h2 id="profile-confirmation-title" className="mt-5 text-xl font-semibold tracking-tight text-[#20392e]">Confirm profile changes</h2>
            <p id="profile-confirmation-description" className="mt-3 text-sm leading-6 text-[#68766c]">Are you sure you want to make these changes?</p>
            <div className="mt-7 flex items-center justify-between gap-3">
              <button
                ref={noProfileButtonRef}
                type="button"
                disabled={profileSaving}
                onClick={() => setProfileConfirmOpen(false)}
                className="inline-flex h-11 min-w-24 items-center justify-center rounded-xl border border-[#d9ded6] bg-white px-5 text-sm font-semibold text-[#41644e] transition hover:bg-[#f7f8f4] disabled:cursor-not-allowed disabled:opacity-60"
              >
                No
              </button>
              <button
                type="button"
                disabled={profileSaving}
                onClick={() => void saveProfile()}
                className="inline-flex h-11 min-w-24 items-center justify-center rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {profileSaving ? 'Saving…' : 'Yes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
