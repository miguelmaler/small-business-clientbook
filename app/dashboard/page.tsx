'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import Image from 'next/image';
import { BrandLogo } from '@/components/brand-logo';
import { ProfileMenu } from '@/components/profile-menu';
import { useCraftDeskTheme } from '@/components/use-craftdesk-theme';
import { useCraftDeskLanguage, type CraftDeskLanguage } from '@/components/language-provider';
import {
  ArrowUpRight,
  Bell,
  Briefcase,
  CalendarDays,
  Check,
  CircleDollarSign,
  CircleHelp,
  ChevronDown,
  Download,
  Eye,
  Globe2,
  LockKeyhole,
  Mail,
  Moon,
  Palette,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  UserRound,
} from 'lucide-react';
import { FunctionsHttpError } from "@supabase/supabase-js";
import { boolean } from 'zod';

type DashboardSection = 'overview' | 'profile' | 'account' | 'theme';
type AccountSettingsTab = 'email' | 'security' | 'privacy' | 'preferences' | 'notifications';
type AccountPreferences = {
  emailNotifications: boolean;
  inAppNotifications: boolean;
  accountSecurity: boolean;
  clientsWorkspace: boolean;
  jobsPayments: boolean;
  productUpdates: boolean;
  clientAlerts: boolean;
  jobAlerts: boolean;
  paymentAlerts: boolean;
  optionalPreferences: boolean;
  language: string;
};

const defaultAccountPreferences: AccountPreferences = {
  emailNotifications: true,
  inAppNotifications: true,
  accountSecurity: true,
  clientsWorkspace: true,
  jobsPayments: true,
  productUpdates: true,
  clientAlerts: true,
  jobAlerts: true,
  paymentAlerts: true,
  optionalPreferences: true,
  language: 'en-US',
};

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
  const [clientsOpen, setClientsOpen] = useState(false);
  const { theme, chooseTheme } = useCraftDeskTheme();
  const { setLanguage } = useCraftDeskLanguage();
  const [profile, setProfile] = useState({ name: 'Your profile', email: '—', phone: '' });
  const [profileDraft, setProfileDraft] = useState({ name: '', email: '', phone: '' });
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [profileConfirmOpen, setProfileConfirmOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const noProfileButtonRef = useRef<HTMLButtonElement>(null);
  const [accountSettingsTab, setAccountSettingsTab] = useState<AccountSettingsTab>('email');
  const [accountPreferences, setAccountPreferences] = useState<AccountPreferences>(defaultAccountPreferences);
  const [workspaceExporting, setWorkspaceExporting] = useState(false);
  const [workspaceExportError, setWorkspaceExportError] = useState('');
  const [workspaceExportSuccess, setWorkspaceExportSuccess] = useState('');
  const [verifiedTotpFactor, setVerifiedTotpFactor] = useState<{ id: string; friendlyName: string | null } | null>(null);
  const [mfaEnrollment, setMfaEnrollment] = useState<{ id: string; qrCode: string; secret: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [mfaNotice, setMfaNotice] = useState<string | null>(null);
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');
  const [newClientError, setNewClientError] = useState('');
  const [newClientSuccess, setNewClientSuccess] = useState('');
  const [newClientSaving, setNewClientSaving] = useState(false);
  const [quickEntryMode, setQuickEntryMode] = useState<'job' | 'client'>('client');
  const [newJobClientId, setNewJobClientId] = useState('');
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobAmount, setNewJobAmount] = useState('');
  const [newJobDescription, setNewJobDescription] = useState('');
  const [newJobError, setNewJobError] = useState('');
  const [newJobSuccess, setNewJobSuccess] = useState('');
  const [newJobSaving, setNewJobSaving] = useState(false);
  const [accountDeleting, setAccountDeleting] = useState(false);
  const [accountDeleteError, setAccountDeleteError] = useState<string | null>(null);

  const loadDashboardData = async () => {
    setLoading(true);
    const [jobsRes, clientsRes] = await Promise.all([
      supabase.from('jobs').select('*').order('created_at', { ascending: false }),
      supabase.from('clients').select('id, name'),
    ]);

    if (jobsRes.data) setJobs(jobsRes.data);
    if (clientsRes.data) {
      setClients([...clientsRes.data].sort((first, second) =>
        first.name.localeCompare(second.name, undefined, { sensitivity: 'base' }),
      ));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDashboardData();
    const syncSectionFromHash = () => {
      const requestedSection = window.location.hash.slice(1);
      if (requestedSection === 'profile' || requestedSection === 'account' || requestedSection === 'theme') {
        setSection(requestedSection);
        setSettingsOpen(true);
      } else {
        setSection('overview');
        setSettingsOpen(false);
      }
    };
    syncSectionFromHash();
    window.addEventListener('hashchange', syncSectionFromHash);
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
        const preferences = JSON.parse(savedPreferences) as Record<string, unknown>;
        const readBooleanPreference = (key: string, fallback: boolean) =>
          typeof preferences[key] === 'boolean' ? preferences[key] as boolean : fallback;
        setAccountPreferences({
          ...defaultAccountPreferences,
          emailNotifications: readBooleanPreference('emailNotifications', readBooleanPreference('emailUpdates', true)),
          inAppNotifications: readBooleanPreference('inAppNotifications', true),
          accountSecurity: readBooleanPreference('accountSecurity', true),
          clientsWorkspace: readBooleanPreference('clientsWorkspace', true),
          jobsPayments: readBooleanPreference('jobsPayments', readBooleanPreference('jobReminders', true)),
          productUpdates: readBooleanPreference('productUpdates', true),
          clientAlerts: readBooleanPreference('clientAlerts', true),
          jobAlerts: readBooleanPreference('jobAlerts', true),
          paymentAlerts: readBooleanPreference('paymentAlerts', true),
          optionalPreferences: readBooleanPreference('optionalPreferences', true),
          language: typeof preferences.language === 'string' ? preferences.language : defaultAccountPreferences.language,
        });
      } catch {
        window.localStorage.removeItem('craftdesk-account-preferences');
      }
    }
    return () => window.removeEventListener('hashchange', syncSectionFromHash);
  }, []);

  const updateAccountPreferences = (changes: Partial<AccountPreferences>) => {
    setAccountPreferences((current) => {
      const next = { ...current, ...changes };
      window.localStorage.setItem('craftdesk-account-preferences', JSON.stringify(next));
      return next;
    });
  };

  const exportWorkspaceData = async () => {
    setWorkspaceExporting(true);
    setWorkspaceExportError('');
    setWorkspaceExportSuccess('');
    try {
      const [clientsResult, jobsResult] = await Promise.all([
        supabase.from('clients').select('*').order('name', { ascending: true }),
        supabase.from('jobs').select('*').order('created_at', { ascending: false }),
      ]);
      if (clientsResult.error || jobsResult.error) throw clientsResult.error || jobsResult.error;
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error('No signed-in account');

      const allClients = clientsResult.data || [];
      const allJobs = jobsResult.data || [];
      const clientNames = new Map(allClients.map((client) => [client.id, client.name]));
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      const accountSheet = XLSX.utils.aoa_to_sheet([
        ['Name', 'Email address', 'Phone number', 'Account type'],
        [user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || '', user.email || '', user.user_metadata?.phone || '', 'Contractor'],
      ]);
      const clientsSheet = XLSX.utils.aoa_to_sheet([
        ['Name', 'Email', 'Phone', 'Address', 'Notes'],
        ...allClients.map((client) => [client.name, client.email || '', client.phone || '', client.address || '', client.notes || '']),
      ]);
      const jobsSheet = XLSX.utils.aoa_to_sheet([
        ['Client', 'Job title', 'Description', 'Price', 'Status', 'Billed', 'Paid', 'Start date', 'Payment due'],
        ...allJobs.map((job) => [clientNames.get(job.client_id) || '', job.title, job.description || '', Number(job.amount || 0), job.status, job.billed ? 'Yes' : 'No', job.paid ? 'Yes' : 'No', job.started_at || '', job.payment_due_at || '']),
      ]);
      XLSX.utils.book_append_sheet(workbook, accountSheet, 'Account');
      XLSX.utils.book_append_sheet(workbook, clientsSheet, 'Clients');
      XLSX.utils.book_append_sheet(workbook, jobsSheet, 'Jobs');
      XLSX.writeFile(workbook, 'craftdesk-workspace-data.xlsx');
      setWorkspaceExportSuccess('Your workspace data has been exported.');
    } catch {
      setWorkspaceExportError('We couldn’t export your workspace data. Please try again.');
    } finally {
      setWorkspaceExporting(false);
    }
  };

  const deleteAccount = async () => {
    if(!window.confirm(
      "Permanently delete your account, clients, and jobs? This cannot be undone."
    )) {
      return;
    }

    setAccountDeleting(true);
    setAccountDeleteError(null);

    try {
      const { data, error } = await supabase.functions.invoke<{
        success: boolean;
        message: string,
      }>("delete-account", { body: {} });

      if (error) {
        let message = error.message;

        if (error instanceof FunctionsHttpError) {
          const responseBody = await error.context.json().catch(() => null);
          message = responseBody?.error ?? message;
        }

        throw new Error(message);
      }
      
      if (!data?.success) {
        throw new Error(data?.message ?? "The account could not be deleted.");
      }

      await supabase.auth.signOut({ scope: "local"});

      window.location.assign("/")
    } catch (error) {
      setAccountDeleteError(
        error instanceof Error
          ? error.message
          : "The account could not be deleted. Please try again."
      );
    } finally {
      setAccountDeleting(false);
    }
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

  const loadMfaStatus = async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) {
      setMfaError(error.message || 'We couldn’t load your authenticator settings.');
      return;
    }
    const factor = data.totp[0];
    setVerifiedTotpFactor(factor ? { id: factor.id, friendlyName: factor.friendly_name || null } : null);
  };

  useEffect(() => {
    if (section === 'account' && accountSettingsTab === 'security') {
      setMfaError(null);
      void loadMfaStatus();
    }
  }, [section, accountSettingsTab]);

  const beginMfaEnrollment = async () => {
    setMfaBusy(true);
    setMfaError(null);
    setMfaNotice(null);
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'CraftDesk authenticator' });
    setMfaBusy(false);
    if (error) {
      setMfaError(error.message || 'We couldn’t start authenticator setup.');
      return;
    }
    if (data.type !== 'totp') return;
    setMfaEnrollment({ id: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
  };

  const cancelMfaEnrollment = async () => {
    if (!mfaEnrollment) return;
    setMfaBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: mfaEnrollment.id });
    setMfaBusy(false);
    if (error) {
      setMfaError(error.message || 'We couldn’t cancel authenticator setup.');
      return;
    }
    setMfaEnrollment(null);
    setMfaCode('');
    setMfaError(null);
  };

  const verifyMfaEnrollment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!mfaEnrollment) return;
    setMfaBusy(true);
    setMfaError(null);
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: mfaEnrollment.id });
    if (challengeError) {
      setMfaBusy(false);
      setMfaError(challengeError.message || 'We couldn’t verify your authenticator code.');
      return;
    }
    const { error } = await supabase.auth.mfa.verify({ factorId: mfaEnrollment.id, challengeId: challenge.id, code: mfaCode.trim() });
    setMfaBusy(false);
    if (error) {
      setMfaError(error.message || 'That code wasn’t accepted. Check your authenticator app and try again.');
      return;
    }
    setVerifiedTotpFactor({ id: mfaEnrollment.id, friendlyName: 'CraftDesk authenticator' });
    setMfaEnrollment(null);
    setMfaCode('');
    setMfaNotice('Two-factor authentication is enabled for your account.');
  };

  const sectionTitle = {
    overview: 'Your workspace',
    profile: 'Profile',
    account: 'Account settings',
    theme: 'Theme',
  }[section];

  const selectSection = (target: DashboardSection) => {
    setSection(target);
    window.history.replaceState(null, '', target === 'overview' ? '/dashboard' : `/dashboard#${target}`);
  };

  const returnToOverview = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    selectSection('overview');
    setSettingsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateClient = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNewClientSaving(true);
    setNewClientError('');
    setNewClientSuccess('');
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('clients').insert([{
      user_id: user?.id,
      name: newClientName.trim(),
      email: newClientEmail.trim() || null,
      phone: newClientPhone.trim(),
      address: newClientAddress.trim(),
    }]);
    setNewClientSaving(false);
    if (error) {
      setNewClientError('We couldn’t add this client. Please check the details and try again.');
      return;
    }
    setNewClientName('');
    setNewClientEmail('');
    setNewClientPhone('');
    setNewClientAddress('');
    await loadDashboardData();
    setNewClientSuccess('Client added to your directory.');
  };

  const openQuickEntry = (mode: 'job' | 'client') => {
    setQuickEntryMode(mode);
    const targetHash = `#quick-entry-${mode}`;
    if (window.location.hash !== targetHash) window.location.hash = targetHash;
    window.requestAnimationFrame(() => {
      document.getElementById('quick-entry')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  useEffect(() => {
    const syncQuickEntryFromHash = () => {
      const mode = window.location.hash === '#quick-entry-job'
        ? 'job'
        : window.location.hash === '#quick-entry-client'
          ? 'client'
          : null;
      if (mode) openQuickEntry(mode);
    };
    syncQuickEntryFromHash();
    window.addEventListener('hashchange', syncQuickEntryFromHash);
    return () => window.removeEventListener('hashchange', syncQuickEntryFromHash);
  }, []);

  const handleCreateJob = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNewJobSaving(true);
    setNewJobError('');
    setNewJobSuccess('');
    const { error } = await supabase.from('jobs').insert([{
      client_id: newJobClientId,
      title: newJobTitle.trim(),
      description: newJobDescription.trim(),
      amount: Number(newJobAmount) || 0,
      status: 'pending',
      billed: false,
      paid: false,
    }]);
    setNewJobSaving(false);
    if (error) {
      setNewJobError('We couldn’t add this job. Please check the details and try again.');
      return;
    }
    setNewJobTitle('');
    setNewJobAmount('');
    setNewJobDescription('');
    await loadDashboardData();
    setNewJobSuccess('Job added to your dashboard.');
  };

  const pendingJobs = jobs.filter((j) => j.status === 'pending').length;
  const totalRevenue = jobs
    .filter((j) => j.paid)
    .reduce((sum, j) => sum + Number(j.amount || 0), 0);

  return (
    <div className={`dashboard-shell min-h-screen bg-[#f7f6f1] text-[#20392e] ${theme === 'dark' ? 'theme-dark' : ''}`}>
      <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-[260px] flex-col overflow-y-auto bg-[#20392e] px-7 py-8 text-white lg:flex">
          <BrandLogo href="/dashboard" light onClick={returnToOverview} />
          <p className="mt-3 text-xs leading-5 text-white/55">
            A little more organized, every day.
          </p>

          <nav className="mt-14 space-y-2" aria-label="Main navigation">
            <Link
              href="/dashboard"
              onClick={returnToOverview}
              className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white"
              aria-current="page"
            >
              <Briefcase className="size-4 text-[#efad85]" aria-hidden="true" />
              Dashboard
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
                    {!loading && clients.length === 0 && <p className="px-3 py-2 text-xs text-white/45">No clients yet</p>}
                  </div>
                  <Link href="/contacts/all" className="mt-1 block rounded-lg px-3 py-2.5 text-xs font-semibold text-[#efad85] transition hover:bg-white/5">All clients</Link>
                </div>
              )}
            </div>
            <div>
              <button
                type="button"
                aria-expanded={settingsOpen}
                onClick={() => {
                  setSettingsOpen((open) => !open);
                  if (!settingsOpen) selectSection('profile');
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
                      onClick={() => selectSection(target)}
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

          <div className="mt-auto">
            <Link href="/faq" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white">
              <CircleHelp className="size-4" aria-hidden="true" />FAQ
            </Link>
            <div className="mt-4 border-t border-white/15 pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#efad85]">
              CraftDesk
            </p>
            <p className="mt-2 text-xs leading-5 text-white/55">
              Built for independent contractors and growing crews.
            </p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 lg:col-start-2">
          <header className="flex items-center justify-between border-b border-[#e7e7dd] bg-[#fbfaf6] px-6 py-5 sm:px-10 lg:px-12">
            <div className="lg:hidden">
              <BrandLogo href="/dashboard" onClick={returnToOverview} />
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
                href="/contacts/all"
                className="inline-flex items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]"
              >
                <Users className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Clients</span>
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/faq" aria-label="FAQ" className="inline-flex size-10 items-center justify-center rounded-full border border-[#d9ded6] bg-white text-[#41644e] transition hover:border-[#41644e] lg:hidden">
                <CircleHelp className="size-4" aria-hidden="true" /><span className="sr-only">FAQ</span>
              </Link>
              <button
                type="button"
                onClick={() => { setSettingsOpen(true); selectSection('profile'); }}
                className="inline-flex items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] lg:hidden"
              >
                <Settings className="size-4" aria-hidden="true" /><span>Settings</span>
              </button>
              <ProfileMenu
                theme={theme}
                onSelectSection={(target) => {
                  setSettingsOpen(true);
                  selectSection(target);
                }}
              />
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
                  <button key={target} type="button" onClick={() => selectSection(target)} aria-current={section === target ? 'page' : undefined} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${section === target ? 'border-[#41644e] bg-[#edf2eb] text-[#41644e]' : 'border-[#d9ded6] bg-white text-[#68766c]'}`}>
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
                <p className="mt-2 text-sm leading-6 text-[#68766c]">Manage your notifications, security, and account preferences.</p>
                <div className="mt-8 rounded-2xl border border-[#d9ded6] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-8">
                  <div className="mb-6 rounded-xl border border-[#d9ded6] bg-[#edf2eb] px-4 py-3 text-sm leading-5 text-[#41644e]">
                    Notification preferences are saved in this browser. Email delivery requires a configured CraftDesk email service. Theme, language, and privacy preferences are saved in this browser.
                  </div>
                  <nav className="mb-5 flex gap-1 overflow-x-auto border-b border-[#d9ded6]" aria-label="Account settings sections">
                    {([
                      ['email', 'Email', Mail],
                      ['security', 'Security', LockKeyhole],
                      ['privacy', 'Privacy', Eye],
                      ['preferences', 'Account preferences', Globe2],
                      ['notifications', 'Notifications', Bell],
                    ] as const).map(([tab, label, Icon]) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setAccountSettingsTab(tab)}
                        aria-current={accountSettingsTab === tab ? 'page' : undefined}
                        className={`flex shrink-0 items-center gap-2 rounded-t-xl px-4 py-3 text-sm font-semibold transition ${accountSettingsTab === tab ? 'border-b-2 border-[#41644e] bg-[#edf2eb] text-[#20392e]' : 'text-[#68766c] hover:bg-[#fbfaf6] hover:text-[#20392e]'}`}
                      >
                        <Icon className="size-4" aria-hidden="true" />{label}
                      </button>
                    ))}
                  </nav>

                  {accountSettingsTab === 'email' && (
                    <div className="rounded-2xl border border-[#e5e6dd] p-5 sm:p-7">
                      <h2 className="text-2xl font-semibold tracking-tight text-[#20392e]">Email</h2>
                      <p className="mt-2 text-sm leading-6 text-[#68766c]">Choose which CraftDesk email updates you want to receive. Categories start enabled, and you can turn off any category.</p>
                      <div className="mt-5 border-t border-[#e5e6dd] pt-5">
                        <label className="flex cursor-pointer items-center justify-between gap-4">
                          <span><span className="block text-sm font-semibold text-[#30463a]">Email notifications</span><span className="mt-1 block text-sm text-[#68766c]">Turn this off to pause all optional email categories.</span></span>
                          <input type="checkbox" checked={accountPreferences.emailNotifications} onChange={(event) => updateAccountPreferences({ emailNotifications: event.target.checked })} className="size-5 shrink-0 accent-[#41644e]" />
                        </label>
                        <div className="mt-3 divide-y divide-[#e5e6dd]">
                          {([
                            ['accountSecurity', 'Account and security', 'Sign-in, password, and account security updates.'],
                            ['clientsWorkspace', 'Clients and workspace', 'Client directory and workspace updates.'],
                            ['jobsPayments', 'Jobs and payments', 'Job status, due dates, and payment updates.'],
                            ['productUpdates', 'CraftDesk news', 'Optional product tips and feature announcements.'],
                          ] as const).map(([key, label, help]) => (
                            <label key={key} className={`flex items-center justify-between gap-4 py-4 ${accountPreferences.emailNotifications ? 'cursor-pointer' : 'cursor-not-allowed opacity-55'}`}>
                              <span><span className="block text-sm font-semibold text-[#30463a]">{label}</span><span className="mt-1 block text-sm text-[#8a948a]">{help}</span></span>
                              <input type="checkbox" checked={accountPreferences[key]} disabled={!accountPreferences.emailNotifications} onChange={(event) => updateAccountPreferences({ [key]: event.target.checked })} className="size-5 shrink-0 accent-[#41644e]" />
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {accountSettingsTab === 'security' && (
                    <div className="rounded-2xl border border-[#e5e6dd] p-5 sm:p-7">
                      <h2 className="text-2xl font-semibold tracking-tight text-[#20392e]">Security</h2>
                      <p className="mt-2 text-sm leading-6 text-[#68766c]">Manage how you sign in and protect your CraftDesk account.</p>
                      <div className="mt-5 border-t border-[#e5e6dd] py-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div><h3 className="font-semibold text-[#20392e]">Change password</h3><p className="mt-1 text-sm leading-6 text-[#68766c]">Update the password you use to sign in to CraftDesk.</p></div>
                          <Link href="/auth/forgot-password" className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#d9ded6] bg-[#edf2eb] px-4 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]">Change password</Link>
                        </div>
                      </div>
                      <div className="border-t border-[#e5e6dd] pt-5">
                        <h3 className="text-xl font-semibold text-[#20392e]">Two-factor authentication</h3>
                        <p className="mt-2 text-sm leading-6 text-[#68766c]">Add a time-based authenticator code for extra protection at sign-in.</p>
                        <div className="mt-4 rounded-xl border border-[#d9ded6] bg-[#edf2eb] p-4 text-sm leading-6 text-[#41644e]">
                          <p className="font-semibold">Before you begin</p>
                          <p className="mt-1">Install an authenticator app from your phone’s official app store. Start setup below, scan the QR code, then verify a current six-digit code. Two-factor authentication turns on only after verification.</p>
                        </div>
                        {mfaNotice && <p role="status" className="mt-4 rounded-xl border border-[#d9ded6] bg-[#edf2eb] px-4 py-3 text-sm text-[#41644e]">{mfaNotice}</p>}
                        {mfaError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{mfaError}</p>}
                        {verifiedTotpFactor ? (
                          <div className="mt-5 flex flex-col gap-4 rounded-xl border border-[#d9ded6] p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#41644e]" aria-hidden="true" /><div><p className="font-semibold text-[#20392e]">Authenticator enabled</p><p className="mt-1 text-sm leading-6 text-[#68766c]">{verifiedTotpFactor.friendlyName || 'Your authenticator app'} is protecting your CraftDesk sign-in.</p></div></div>
                            <span className="inline-flex items-center gap-2 self-start rounded-full bg-[#edf2eb] px-3 py-1.5 text-sm font-semibold text-[#41644e]"><Check className="size-4" aria-hidden="true" />Enabled</span>
                          </div>
                        ) : mfaEnrollment ? (
                          <form onSubmit={verifyMfaEnrollment} className="mt-5 grid gap-5 rounded-xl border border-[#d9ded6] p-5 md:grid-cols-2">
                            <div>
                              <h4 className="font-semibold text-[#20392e]">1. Add your account</h4>
                              <p className="mt-2 text-sm leading-6 text-[#68766c]">Open your authenticator app, choose Add account, then scan this QR code. You can also enter the setup key manually.</p>
                              <Image src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(mfaEnrollment.qrCode)}`} alt="CraftDesk authenticator setup QR code" width={176} height={176} unoptimized className="mx-auto mt-4 h-44 w-44 rounded-xl border border-[#e5e6dd] bg-white p-2" />
                              <details className="mt-3 text-sm text-[#68766c]"><summary className="cursor-pointer font-semibold text-[#41644e]">Can’t scan the QR code?</summary><p className="mt-2 break-all rounded-lg bg-[#fbfaf6] p-3 font-mono text-xs">{mfaEnrollment.secret}</p></details>
                            </div>
                            <div>
                              <h4 className="font-semibold text-[#20392e]">2. Verify and enable</h4>
                              <p className="mt-2 text-sm leading-6 text-[#68766c]">Enter the current six-digit code from your authenticator app. MFA is enabled after CraftDesk verifies it.</p>
                              <label className="mt-5 block text-sm font-semibold text-[#30463a]" htmlFor="mfa-code">Authenticator code</label>
                              <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="mt-2 h-12 w-full rounded-xl border border-[#d9ded6] bg-white px-4 text-center text-lg tracking-[0.35em] text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                              <div className="mt-4 flex flex-wrap gap-3">
                                <button type="button" disabled={mfaBusy} onClick={() => void cancelMfaEnrollment()} className="inline-flex h-11 items-center justify-center rounded-xl border border-[#d9ded6] px-4 text-sm font-semibold text-[#41644e] disabled:opacity-60">Cancel setup</button>
                                <button type="submit" disabled={mfaBusy || mfaCode.length !== 6} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#20392e] px-4 text-sm font-semibold text-white transition hover:bg-[#304d3e] disabled:cursor-not-allowed disabled:opacity-55">{mfaBusy ? 'Verifying…' : 'Verify and enable'}</button>
                              </div>
                            </div>
                          </form>
                        ) : (
                          <div className="mt-5 rounded-xl border border-[#d9ded6] p-5">
                            <h4 className="font-semibold text-[#20392e]">Authenticator app</h4>
                            <p className="mt-1 text-sm leading-6 text-[#68766c]">Use a time-based authenticator app to generate a fresh sign-in code.</p>
                            <button type="button" onClick={() => void beginMfaEnrollment()} disabled={mfaBusy} className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#20392e] px-5 text-sm font-semibold text-white transition hover:bg-[#304d3e] disabled:opacity-60">{mfaBusy ? 'Starting setup…' : 'Set up authenticator'}</button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {accountSettingsTab === 'privacy' && (
                    <div className="rounded-2xl border border-[#e5e6dd] p-5 sm:p-7">
                      <h2 className="text-2xl font-semibold tracking-tight text-[#20392e]">Privacy</h2>
                      <p className="mt-2 text-sm leading-6 text-[#68766c]">Your account and workspace information supports your use of CraftDesk.</p>
                      <div className="mt-5 rounded-xl border border-[#d9ded6] bg-[#edf2eb] p-5"><h3 className="font-semibold text-[#30463a]">Privacy statement</h3><p className="mt-2 text-sm leading-6 text-[#41644e]">CraftDesk uses account information to provide contractor workspace features. Client and job details are available within your signed-in workspace. Browser storage keeps your sign-in session and remembers display, language, and communication preferences on this browser. We use this information to operate the service and support account security.</p></div>
                      <div className="mt-5 border-t border-[#e5e6dd] py-5"><div className="flex items-start justify-between gap-4"><div><h3 className="font-semibold text-[#20392e]">Required browser storage</h3><p className="mt-1 text-sm leading-6 text-[#68766c]">Supports sign-in and essential site preferences. It is always active.</p></div><span className="shrink-0 rounded-full border border-[#d9ded6] px-3 py-1.5 text-xs font-semibold text-[#41644e]">Required</span></div></div>
                      <div className="border-t border-[#e5e6dd] py-5"><label className="flex cursor-pointer items-center justify-between gap-4"><span><span className="block text-sm font-semibold text-[#30463a]">Optional preferences</span><span className="mt-1 block text-sm leading-6 text-[#68766c]">Allow CraftDesk to remember optional browser preferences, including language and notification choices.</span></span><input type="checkbox" checked={accountPreferences.optionalPreferences} onChange={(event) => updateAccountPreferences({ optionalPreferences: event.target.checked })} className="size-5 shrink-0 accent-[#41644e]" /></label></div>
                    </div>
                  )}

                  {accountSettingsTab === 'preferences' && (
                    <div className="rounded-2xl border border-[#e5e6dd] p-5 sm:p-7">
                      <h2 className="text-2xl font-semibold tracking-tight text-[#20392e]">Account preferences</h2>
                      <p className="mt-2 text-sm leading-6 text-[#68766c]">Choose how CraftDesk presents account and workspace settings.</p>
                      <div className="mt-5 grid gap-5 border-t border-[#e5e6dd] py-5 sm:grid-cols-[1fr_20rem] sm:items-center">
                        <div><h3 className="font-semibold text-[#20392e]">Language</h3><p className="mt-1 text-sm leading-6 text-[#68766c]">Choose your preferred language for account settings.</p><p className="mt-2 text-xs text-[#8a948a]">Your language preference is saved in this browser.</p></div>
                        <select value={accountPreferences.language} onChange={(event) => { const language = event.target.value as CraftDeskLanguage; setLanguage(language); updateAccountPreferences({ language }); }} aria-label="Preferred language" className="h-12 w-full rounded-xl border border-[#d9ded6] bg-white px-4 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15">
                          <option value="en-US">English (US)</option>
                          <option value="es">Español</option>
                          <option value="pt">Português</option>
                          <option value="fr">Français</option>
                          <option value="it">Italiano</option>
                          <option value="ja">日本語</option>
                        </select>
                      </div>
                      <div className="delete-account-panel mt-3 flex flex-col gap-5 rounded-xl border border-[#e5e6dd] bg-[#fbefe8] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <h3 className="delete-account-title font-semibold text-[#bd6845]">Delete your account</h3>
                          <p className="delete-account-description mt-1 text-sm leading-6 text-[#68766c]">For client privacy, deleting your account permanently removes your workspace data—including client and job records—from our servers. Export a copy before requesting account removal; deleted data can’t be recovered.</p>
                          <button type="button" onClick={() => void deleteAccount()} disabled={accountDeleting} className="delete-account-button mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#8a948a] px-5 text-sm font-semibold text-white">{accountDeleting ? "Deleting Account..." : "Delete Account"}</button>
                          {accountDeleteError && (
                            <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
                              {accountDeleteError}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                          <button type="button" onClick={() => void exportWorkspaceData()} disabled={workspaceExporting} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#d9ded6] bg-white px-4 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] disabled:cursor-not-allowed disabled:opacity-60">
                            <Download className="size-4" aria-hidden="true" />
                            {workspaceExporting ? 'Exporting…' : 'Export all data'}
                          </button>
                          {workspaceExportError && <p role="alert" className="max-w-xs text-xs text-red-700 sm:text-right">{workspaceExportError}</p>}
                          {workspaceExportSuccess && <p role="status" className="max-w-xs text-xs text-[#41644e] sm:text-right">{workspaceExportSuccess}</p>}
                        </div>
                      </div>
                    </div>
                  )}

                  {accountSettingsTab === 'notifications' && (
                    <div className="rounded-2xl border border-[#e5e6dd] p-5 sm:p-7">
                      <h2 className="text-2xl font-semibold tracking-tight text-[#20392e]">Notifications</h2>
                      <p className="mt-2 text-sm leading-6 text-[#68766c]">Choose which workspace reminders you want CraftDesk to show you.</p>
                      <div className="mt-5 border-t border-[#e5e6dd] pt-5">
                        <label className="flex cursor-pointer items-center justify-between gap-4"><span><span className="block text-sm font-semibold text-[#30463a]">Workspace notifications</span><span className="mt-1 block text-sm text-[#68766c]">Pause or resume optional notifications below.</span></span><input type="checkbox" checked={accountPreferences.inAppNotifications} onChange={(event) => updateAccountPreferences({ inAppNotifications: event.target.checked })} className="size-5 shrink-0 accent-[#41644e]" /></label>
                        <div className="mt-3 divide-y divide-[#e5e6dd]">
                          {([
                            ['clientAlerts', 'Client updates', 'Changes to client contact details and notes.'],
                            ['jobAlerts', 'Job reminders', 'Upcoming work and jobs that need a follow-up.'],
                            ['paymentAlerts', 'Payment reminders', 'Bills that are due and payment status updates.'],
                          ] as const).map(([key, label, help]) => (
                            <label key={key} className={`flex items-center justify-between gap-4 py-4 ${accountPreferences.inAppNotifications ? 'cursor-pointer' : 'cursor-not-allowed opacity-55'}`}><span><span className="block text-sm font-semibold text-[#30463a]">{label}</span><span className="mt-1 block text-sm text-[#8a948a]">{help}</span></span><input type="checkbox" checked={accountPreferences[key]} disabled={!accountPreferences.inAppNotifications} onChange={(event) => updateAccountPreferences({ [key]: event.target.checked })} className="size-5 shrink-0 accent-[#41644e]" /></label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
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
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => openQuickEntry('job')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737]"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add a job
                </button>
                <button
                  type="button"
                  onClick={() => openQuickEntry('client')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737]"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add a client
                </button>
              </div>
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
                <p className="mt-1 text-xs text-[#8a948a]">Across all your clients</p>
              </article>

              <article className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#68766c]">Jobs in progress</p>
                  <span className="grid size-10 place-items-center rounded-xl bg-[#fbefe8] text-[#bd6845]">
                    <Briefcase className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight text-[#20392e]">{pendingJobs}</p>
                <p className="mt-1 text-xs text-[#8a948a]">Across all your clients</p>
              </article>

              <article className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:col-span-2 xl:col-span-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#68766c]">Total paid revenue</p>
                  <span className="grid size-10 place-items-center rounded-xl bg-[#f1f0e3] text-[#78763d]">
                    <CircleDollarSign className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight text-[#20392e]">
                  ${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="mt-1 text-xs text-[#8a948a]">Across all your clients</p>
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
                    {jobs.map((job) => {
                      const clientName = clients.find((client) => client.id === job.client_id)?.name;
                      const jobLabel = clientName ? `${clientName} - ${job.title}` : job.title;
                      const jobState = job.paid
                        ? { label: 'Paid', className: 'bg-[#edf2eb] text-[#41644e]' }
                        : job.status === 'done'
                          ? { label: 'Completed', className: 'bg-[#f1f0e3] text-[#78763d]' }
                          : { label: 'In progress', className: 'bg-[#fbefe8] text-[#a95737]' };

                      return (
                        <article key={job.id} className="py-5 first:pt-0">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate font-semibold text-[#20392e]">
                                <Link
                                  href={`/contacts?clientId=${encodeURIComponent(job.client_id)}#job-${encodeURIComponent(job.id)}`}
                                  className="rounded-sm transition hover:text-[#bd6845] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#41644e] focus-visible:ring-offset-2"
                                >
                                  {jobLabel}
                                </Link>
                              </h3>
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
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section id="quick-entry" className="scroll-mt-6 rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-6">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">Quick entry</p>
                  <h2 className="mt-2 text-lg font-semibold tracking-tight text-[#20392e]">{quickEntryMode === 'job' ? 'Add a job' : 'Add a client'}</h2>
                  <p className="mt-1 text-sm text-[#8a948a]">{quickEntryMode === 'job' ? 'Keep the next piece of work moving.' : 'Save the details you need to stay in touch.'}</p>
                </div>

                {quickEntryMode === 'job' ? (
                  <form onSubmit={handleCreateJob} className="space-y-4">
                    <div className="grid gap-2">
                      <label htmlFor="dashboard-job-client" className="text-sm font-medium text-[#30463a]">Client</label>
                      <select id="dashboard-job-client" required value={newJobClientId} onChange={(event) => setNewJobClientId(event.target.value)} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15">
                        <option value="">Select a client</option>
                        {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                      </select>
                    </div>
                    <div className="grid gap-2">
                      <label htmlFor="dashboard-job-title" className="text-sm font-medium text-[#30463a]">Job title</label>
                      <input id="dashboard-job-title" required value={newJobTitle} onChange={(event) => setNewJobTitle(event.target.value)} placeholder="Kitchen remodel" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                    </div>
                    <div className="grid gap-2">
                      <label htmlFor="dashboard-job-amount" className="text-sm font-medium text-[#30463a]">Amount</label>
                      <div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#8a948a]">$</span><input id="dashboard-job-amount" required type="number" min="0" step="0.01" value={newJobAmount} onChange={(event) => setNewJobAmount(event.target.value)} placeholder="0.00" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white pl-7 pr-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
                    </div>
                    <div className="grid gap-2">
                      <label htmlFor="dashboard-job-description" className="text-sm font-medium text-[#30463a]">Description <span className="font-normal text-[#99a39a]">(optional)</span></label>
                      <textarea id="dashboard-job-description" rows={3} value={newJobDescription} onChange={(event) => setNewJobDescription(event.target.value)} placeholder="A few details about the work" className="w-full resize-y rounded-xl border border-[#d9ded6] bg-white px-3 py-2.5 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                    </div>
                    {clients.length === 0 && <p className="text-sm text-[#8a948a]">Add a client before creating a job.</p>}
                    {newJobError && <p role="alert" className="text-sm text-red-700">{newJobError}</p>}
                    {newJobSuccess && <p role="status" className="text-sm text-[#41644e]">{newJobSuccess}</p>}
                    <button type="submit" disabled={newJobSaving || clients.length === 0} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737] disabled:cursor-not-allowed disabled:opacity-60"><Plus className="size-4" aria-hidden="true" />{newJobSaving ? 'Adding job…' : 'Add job'}</button>
                  </form>
                ) : (
                <form onSubmit={handleCreateClient} className="space-y-4">
                  <div className="grid gap-2">
                    <label htmlFor="dashboard-client-name" className="text-sm font-medium text-[#30463a]">Client name</label>
                    <input id="dashboard-client-name" required value={newClientName} onChange={(event) => setNewClientName(event.target.value)} placeholder="Jordan Lee" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="dashboard-client-email" className="text-sm font-medium text-[#30463a]">Email <span className="font-normal text-[#99a39a]">(optional)</span></label>
                    <input id="dashboard-client-email" type="email" value={newClientEmail} onChange={(event) => setNewClientEmail(event.target.value)} placeholder="jordan@example.com" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="dashboard-client-phone" className="text-sm font-medium text-[#30463a]">Phone</label>
                    <input id="dashboard-client-phone" type="tel" required value={newClientPhone} onChange={(event) => setNewClientPhone(event.target.value)} placeholder="(555) 555-0123" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="dashboard-client-address" className="text-sm font-medium text-[#30463a]">Address</label>
                    <input id="dashboard-client-address" required value={newClientAddress} onChange={(event) => setNewClientAddress(event.target.value)} placeholder="Street, city, state" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
                  </div>
                  {newClientError && <p role="alert" className="text-sm text-red-700">{newClientError}</p>}
                  {newClientSuccess && <p role="status" className="text-sm text-[#41644e]">{newClientSuccess}</p>}
                  <button
                    type="submit"
                    disabled={newClientSaving}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    {newClientSaving ? 'Adding client…' : 'Add client'}
                  </button>
                </form>
                )}
              </section>
            </div>
            </>}
          </main>
        </div>
      </div>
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
