'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/brand-logo';
import { ProfileMenu } from '@/components/profile-menu';
import { ArrowLeft, Briefcase, CalendarDays, Check, ChevronDown, CircleDollarSign, CircleHelp, Download, FileText, LockKeyhole, Mail, MapPin, Moon, Pencil, Phone, Plus, Settings, StickyNote, Sun, Trash2, UserRound, Users, X } from 'lucide-react';
import { useCraftDeskTheme } from '@/components/use-craftdesk-theme';

const supabase = createClient();

interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
}

interface Job {
  id: string;
  client_id: string;
  title: string;
  description: string | null;
  amount: number;
  status: string;
  billed: boolean;
  paid: boolean;
  started_at: string | null;
  payment_due_at: string | null;
  created_at: string;
}

interface ClientEditDraft {
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
}

interface JobEditDraft {
  title: string;
  description: string;
  amount: string;
  status: string;
  billed: boolean;
  paid: boolean;
  started_at: string;
  payment_due_at: string;
}

type DeleteTarget =
  | { type: 'client'; id: string; name: string }
  | { type: 'job'; id: string; name: string };

function ContactsPageContent() {
  const [clients, setClients] = useState<Client[]>([]);
  const jobRequestVersion = useRef(0);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [clientsOpen, setClientsOpen] = useState(true);
  const [mobileClientsOpen, setMobileClientsOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobAmount, setJobAmount] = useState('');
  const [jobStartDate, setJobStartDate] = useState('');
  const [jobDueDate, setJobDueDate] = useState('');
  const [jobError, setJobError] = useState('');
  const [jobSuccess, setJobSuccess] = useState('');
  const [jobSubmitting, setJobSubmitting] = useState(false);
  const [paymentJob, setPaymentJob] = useState<Job | null>(null);
  const [paymentError, setPaymentError] = useState('');
  const [updatingJobId, setUpdatingJobId] = useState<string | null>(null);
  const [clientEditOpen, setClientEditOpen] = useState(false);
  const [clientEditDraft, setClientEditDraft] = useState<ClientEditDraft>({ name: '', email: '', phone: '', address: '', notes: '' });
  const [clientEditError, setClientEditError] = useState('');
  const [clientSaving, setClientSaving] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [jobEditDraft, setJobEditDraft] = useState<JobEditDraft>({ title: '', description: '', amount: '', status: 'pending', billed: false, paid: false, started_at: '', payment_due_at: '' });
  const [jobEditError, setJobEditError] = useState('');
  const [jobSaving, setJobSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [exportSuccess, setExportSuccess] = useState('');
  const { theme } = useCraftDeskTheme();
  const requestedClientId = useSearchParams().get('clientId');

  const selectedClient = clients.find((client) => client.id === selectedClientId) ?? null;

  const fetchJobs = useCallback(async (clientId: string) => {
    const requestVersion = ++jobRequestVersion.current;
    setJobsLoading(true);
    const { data, error } = await supabase.from('jobs').select('*').eq('client_id', clientId).order('created_at', { ascending: false });
    if (requestVersion !== jobRequestVersion.current) return;
    if (error) {
      setJobError('We couldn’t load this client’s jobs. Please try again.');
      setJobs([]);
    } else {
      setJobs((data || []) as Job[]);
      setJobError('');
    }
    setJobsLoading(false);
  }, []);

  const openClient = useCallback((clientId: string) => {
    setSelectedClientId(clientId);
    setMobileClientsOpen(false);
    setJobs([]);
    setJobError('');
    setJobSuccess('');
    void fetchJobs(clientId);
  }, [fetchJobs]);

  const fetchClients = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error loading clients:', error.message);
    } else {
      setClients(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchClients();
  }, []);

  useEffect(() => {
    if (loading) return;
    if (requestedClientId && clients.some((client) => client.id === requestedClientId)) {
      if (selectedClientId !== requestedClientId) {
        setClientsOpen(true);
        openClient(requestedClientId);
      }
      return;
    }
    if (selectedClientId) {
      jobRequestVersion.current += 1;
      setSelectedClientId(null);
      setJobs([]);
      setJobsLoading(false);
      setJobError('');
      setJobSuccess('');
    }
  }, [clients, loading, openClient, requestedClientId, selectedClientId]);

  useEffect(() => {
    if (!selectedClientId || jobsLoading || !window.location.hash.startsWith('#job-')) return;
    const jobId = decodeURIComponent(window.location.hash.slice('#job-'.length));
    if (!jobs.some((job) => job.id === jobId)) return;

    window.requestAnimationFrame(() => {
      document.getElementById(`job-${jobId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [jobs, jobsLoading, selectedClientId]);

  const handleAddJob = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedClient) return;
    setJobSubmitting(true);
    setJobError('');
    setJobSuccess('');
    const { error } = await supabase.from('jobs').insert([{
      client_id: selectedClient.id,
      title: jobTitle.trim(),
      description: jobDescription.trim(),
      amount: Number(jobAmount) || 0,
      status: 'pending',
      billed: false,
      paid: false,
      started_at: jobStartDate || null,
      payment_due_at: jobDueDate || null,
    }]);
    setJobSubmitting(false);
    if (error) {
      console.error('Error adding client job:', error.code, error.message);
      const message = error.code === '42501'
        ? 'Your session does not have permission to add jobs. Sign out and back in, then try again.'
        : error.code === '23503'
          ? 'This client could not be matched to your account. Refresh the page and try again.'
          : error.code === '23514'
            ? 'Check the job title, amount, and description, then try again.'
            : error.code === '42703' || error.code === 'PGRST204'
              ? 'The database is missing a job field required by this form. Please contact the project owner.'
              : 'We couldn’t add this job. Please try again.';
      setJobError(message);
      return;
    }
    setJobTitle('');
    setJobDescription('');
    setJobAmount('');
    setJobStartDate('');
    setJobDueDate('');
    await fetchJobs(selectedClient.id);
    setJobSuccess('The job was added to this client.');
  };

  const togglePaid = async (job: Job) => {
    setUpdatingJobId(job.id);
    setPaymentError('');
    const { error } = await supabase.from('jobs')
      .update({ paid: !job.paid, billed: true, status: !job.paid ? 'done' : 'pending' })
      .eq('id', job.id);
    if (error) {
      setPaymentError('We couldn’t update the payment status. Please try again.');
      setUpdatingJobId(null);
      return;
    }
    setJobs((current) => current.map((item) => item.id === job.id
      ? { ...item, paid: !job.paid, billed: true, status: !job.paid ? 'done' : 'pending' }
      : item));
    setUpdatingJobId(null);
  };

  const markBilled = async (job: Job) => {
    if (job.paid) return;
    const billed = !job.billed;
    setUpdatingJobId(job.id);
    setPaymentError('');
    const { error } = await supabase.from('jobs').update({ billed }).eq('id', job.id);
    if (error) {
      setPaymentError('We couldn’t update the billing status. Please try again.');
      setUpdatingJobId(null);
      return;
    }
    setJobs((current) => current.map((item) => item.id === job.id ? { ...item, billed } : item));
    setUpdatingJobId(null);
  };

  const startClientEdit = () => {
    if (!selectedClient) return;
    setClientEditDraft({
      name: selectedClient.name,
      email: selectedClient.email || '',
      phone: selectedClient.phone || '',
      address: selectedClient.address || '',
      notes: selectedClient.notes || '',
    });
    setClientEditError('');
    setClientEditOpen(true);
  };

  const saveClientEdit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedClient) return;
    const updatedClient = {
      name: clientEditDraft.name.trim(),
      email: clientEditDraft.email.trim() || null,
      phone: clientEditDraft.phone.trim(),
      address: clientEditDraft.address.trim(),
      notes: clientEditDraft.notes.trim() || null,
    };
    setClientSaving(true);
    setClientEditError('');
    const { error } = await supabase.from('clients').update(updatedClient).eq('id', selectedClient.id);
    setClientSaving(false);
    if (error) {
      setClientEditError('We couldn’t save these client details. Please try again.');
      return;
    }
    setClients((current) => current
      .map((client) => client.id === selectedClient.id ? { ...client, ...updatedClient } : client)
      .sort((first, second) => first.name.localeCompare(second.name, undefined, { sensitivity: 'base' })));
    setClientEditOpen(false);
  };

  const startJobEdit = (job: Job) => {
    setEditingJob(job);
    setJobEditDraft({
      title: job.title,
      description: job.description || '',
      amount: String(job.amount ?? 0),
      status: job.status,
      billed: Boolean(job.billed),
      paid: Boolean(job.paid),
      started_at: job.started_at || '',
      payment_due_at: job.payment_due_at || '',
    });
    setJobEditError('');
  };

  const saveJobEdit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingJob) return;
    const updatedJob = {
      title: jobEditDraft.title.trim(),
      description: jobEditDraft.description.trim(),
      amount: Number(jobEditDraft.amount) || 0,
      status: jobEditDraft.status,
      billed: jobEditDraft.billed || jobEditDraft.paid,
      paid: jobEditDraft.paid,
      started_at: jobEditDraft.started_at || null,
      payment_due_at: jobEditDraft.payment_due_at || null,
    };
    setJobSaving(true);
    setJobEditError('');
    const { error } = await supabase.from('jobs').update(updatedJob).eq('id', editingJob.id);
    setJobSaving(false);
    if (error) {
      setJobEditError('We couldn’t save these job details. Please try again.');
      return;
    }
    setJobs((current) => current.map((job) => job.id === editingJob.id ? { ...job, ...updatedJob } : job));
    setEditingJob(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    setDeleteError('');
    const { error } = deleteTarget.type === 'client'
      ? await supabase.rpc('delete_client_with_jobs', { target_client_id: deleteTarget.id })
      : await supabase.from('jobs').delete().eq('id', deleteTarget.id);
    setDeleteSubmitting(false);
    if (error) {
      setDeleteError(`We couldn’t delete this ${deleteTarget.type}. Please try again.`);
      return;
    }

    if (deleteTarget.type === 'client') {
      setClients((current) => current.filter((client) => client.id !== deleteTarget.id));
      setSelectedClientId(null);
      setJobs([]);
      setClientEditOpen(false);
      window.history.replaceState(null, '', '/contacts');
    } else {
      setJobs((current) => current.filter((job) => job.id !== deleteTarget.id));
      setEditingJob(null);
    }
    setDeleteTarget(null);
  };

  const exportClientData = async () => {
    if (!selectedClient) return;
    setIsExporting(true);
    setExportError('');
    setExportSuccess('');
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      const clientSheet = XLSX.utils.aoa_to_sheet([
        ['Name', 'Email', 'Phone', 'Address', 'Notes'],
        [selectedClient.name, selectedClient.email || '', selectedClient.phone || '', selectedClient.address || '', selectedClient.notes || ''],
      ]);
      const jobsSheet = XLSX.utils.aoa_to_sheet([
        ['Job title', 'Description', 'Price', 'Status', 'Billed', 'Paid', 'Start date', 'Payment due'],
        ...jobs.map((job) => [job.title, job.description || '', Number(job.amount || 0), job.status, job.billed ? 'Yes' : 'No', job.paid ? 'Yes' : 'No', job.started_at || '', job.payment_due_at || '']),
      ]);
      XLSX.utils.book_append_sheet(workbook, clientSheet, 'Client');
      XLSX.utils.book_append_sheet(workbook, jobsSheet, 'Jobs');
      const filename = selectedClient.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'client';
      XLSX.writeFile(workbook, `${filename}-data.xlsx`);
      setExportSuccess('Client data exported.');
    } catch {
      setExportError('We couldn’t export this client’s data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportAllClientData = async () => {
    setIsExporting(true);
    setExportError('');
    setExportSuccess('');
    try {
      const clientIds = clients.map((client) => client.id);
      let allJobs: Job[] = [];
      if (clientIds.length > 0) {
        const { data, error } = await supabase.from('jobs').select('*').in('client_id', clientIds);
        if (error) throw error;
        allJobs = (data || []) as Job[];
      }

      const clientNames = new Map(clients.map((client) => [client.id, client.name]));
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      const clientsSheet = XLSX.utils.aoa_to_sheet([
        ['Name', 'Email', 'Phone', 'Address', 'Notes'],
        ...clients.map((client) => [client.name, client.email || '', client.phone || '', client.address || '', client.notes || '']),
      ]);
      const jobsSheet = XLSX.utils.aoa_to_sheet([
        ['Client', 'Job title', 'Description', 'Price', 'Status', 'Billed', 'Paid', 'Start date', 'Payment due'],
        ...allJobs.map((job) => [clientNames.get(job.client_id) || '', job.title, job.description || '', Number(job.amount || 0), job.status, job.billed ? 'Yes' : 'No', job.paid ? 'Yes' : 'No', job.started_at || '', job.payment_due_at || '']),
      ]);
      XLSX.utils.book_append_sheet(workbook, clientsSheet, 'Clients');
      XLSX.utils.book_append_sheet(workbook, jobsSheet, 'Jobs');
      XLSX.writeFile(workbook, 'all-clients-data.xlsx');
      setExportSuccess('All client data exported.');
    } catch {
      setExportError('We couldn’t export your clients’ data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');
    setFormSuccess('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('clients').insert([
        {
          user_id: user ? user.id : '00000000-0000-0000-0000-000000000000',
          name,
          email,
          phone,
          address,
          notes,
        },
      ]);

      if (error) {
        setFormError(error.message);
        return;
      }

      setName('');
      setEmail('');
      setPhone('');
      setAddress('');
      setNotes('');
      await fetchClients();
      setFormSuccess(`${name} was added to your clients.`);
    } catch {
      setFormError('We couldn’t add this client. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`dashboard-shell min-h-screen bg-[#f7f6f1] text-[#20392e] ${theme === 'dark' ? 'theme-dark' : ''}`}>
      <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-[260px] flex-col overflow-y-auto bg-[#20392e] px-7 py-8 text-white lg:flex">
          <BrandLogo href="/dashboard#overview" light />
          <p className="mt-3 text-xs leading-5 text-white/55">
            A little more organized, every day.
          </p>

          <nav className="mt-14 space-y-2" aria-label="Main navigation">
            <Link
              href="/dashboard#overview"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <Briefcase className="size-4" aria-hidden="true" />
              Dashboard
            </Link>
            <div>
              <button type="button" aria-expanded={clientsOpen} onClick={() => setClientsOpen((open) => !open)} className="flex w-full items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white">
                <span className="flex items-center gap-3"><Users className="size-4 text-[#efad85]" aria-hidden="true" />Clients</span>
                <ChevronDown className={`size-4 transition-transform ${clientsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {clientsOpen && (
                <div className="ml-4 mt-1 border-l border-white/15 pl-3" role="group" aria-label="Client navigation">
                  <div className="max-h-64 space-y-1 overflow-y-auto" role="group" aria-label="Client list">
                    {clients.map((client) => (
                      <Link key={client.id} href={`/contacts?clientId=${encodeURIComponent(client.id)}`} aria-current={selectedClientId === client.id ? 'page' : undefined} className={`block w-full truncate rounded-lg px-3 py-2.5 text-left text-sm transition ${selectedClientId === client.id ? 'bg-white/15 font-semibold text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
                        {client.name}
                      </Link>
                    ))}
                    {!loading && clients.length === 0 && <p className="px-3 py-2 text-xs text-white/45">No clients yet</p>}
                  </div>
                  <Link href="/contacts/all" aria-current={!selectedClientId ? 'page' : undefined} className={`mt-1 block w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${selectedClientId ? 'text-[#efad85] hover:bg-white/5' : 'bg-white/10 text-white'}`}>
                    All clients
                  </Link>
                </div>
              )}
            </div>
            <div>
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
                <div className="ml-4 mt-1 space-y-1 border-l border-white/15 pl-3">
                  {([
                    ['profile', 'Profile', UserRound],
                    ['account', 'Account settings', LockKeyhole],
                    ['theme', 'Theme', theme === 'dark' ? Moon : Sun],
                  ] as const).map(([target, label, Icon]) => (
                    <Link key={target} href={`/dashboard#${target}`} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-white/65 transition hover:bg-white/5 hover:text-white">
                      <Icon className="size-4" aria-hidden="true" />{label}
                    </Link>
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
              <BrandLogo href="/dashboard#overview" />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8a948a]">
                Your workspace
              </p>
              <p className="mt-1 text-sm font-medium text-[#30463a]">
                Clients, jobs, and follow-ups in one place
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard#overview"
                className="inline-flex items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Back to dashboard</span>
              </Link>
              <Link href="/faq" aria-label="FAQ" className="inline-flex size-10 items-center justify-center rounded-full border border-[#d9ded6] bg-white text-[#41644e] transition hover:border-[#41644e] lg:hidden">
                <CircleHelp className="size-4" aria-hidden="true" /><span className="sr-only">FAQ</span>
              </Link>
              <button type="button" onClick={() => setSettingsOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] lg:hidden">
                <Settings className="size-4" aria-hidden="true" /><span>Settings</span>
              </button>
              <button type="button" aria-expanded={mobileClientsOpen} onClick={() => setMobileClientsOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] lg:hidden">
                <Users className="size-4" aria-hidden="true" /><span>Clients</span><ChevronDown className={`size-4 transition-transform ${mobileClientsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              <ProfileMenu theme={theme} />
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
                  <Link key={target} href={`/dashboard#${target}`} className="shrink-0 rounded-full border border-[#d9ded6] bg-white px-4 py-2 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]">
                    {label}
                  </Link>
                ))}
              </nav>
            )}
            {mobileClientsOpen && (
              <nav className="mb-6 grid gap-2 rounded-2xl border border-[#e5e6dd] bg-white p-3 lg:hidden" aria-label="Clients">
                {clients.map((client) => <Link key={client.id} href={`/contacts?clientId=${encodeURIComponent(client.id)}`} aria-current={selectedClientId === client.id ? 'page' : undefined} className={`truncate rounded-lg px-3 py-2.5 text-left text-sm transition ${selectedClientId === client.id ? 'bg-[#edf2eb] font-semibold text-[#41644e]' : 'text-[#30463a] hover:bg-[#f7f6f1]'}`}>{client.name}</Link>)}
                {!loading && clients.length === 0 && <p className="px-3 py-2 text-sm text-[#8a948a]">No clients yet</p>}
                <Link href="/contacts/all" aria-current={!selectedClientId ? 'page' : undefined} className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${selectedClientId ? 'text-[#bd6845] hover:bg-[#f7f6f1]' : 'bg-[#edf2eb] text-[#41644e]'}`}>All clients</Link>
              </nav>
            )}
            {selectedClient ? (
              <>
                <Link href="/contacts/all" className="inline-flex items-center gap-2 text-sm font-semibold text-[#41644e] hover:text-[#20392e]"><ArrowLeft className="size-4" aria-hidden="true" />All clients</Link>
                <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">Client dashboard</p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <h1 className="text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">{selectedClient.name}</h1>
                      <button type="button" onClick={startClientEdit} aria-label="Edit client details" title="Edit client details" className="inline-flex size-9 items-center justify-center rounded-xl border border-[#d9ded6] bg-white text-[#41644e] transition hover:border-[#41644e] hover:bg-[#edf2eb]">
                        <Pencil className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-[#68766c]">Jobs, payment status, and dates for this client.</p>
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <button type="button" onClick={() => void exportClientData()} disabled={jobsLoading || isExporting} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#d9ded6] bg-white px-4 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] disabled:cursor-not-allowed disabled:opacity-60">
                      <Download className="size-4" aria-hidden="true" />
                      {isExporting ? 'Exporting…' : 'Export client data'}
                    </button>
                    {exportError && <p role="alert" className="text-xs text-red-700">{exportError}</p>}
                    {exportSuccess && <p role="status" className="text-xs text-[#41644e]">{exportSuccess}</p>}
                  </div>
                </div>
                <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
                  <section className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-6" aria-labelledby="client-jobs-heading">
                    <div className="flex items-start justify-between gap-4"><div><h2 id="client-jobs-heading" className="text-lg font-semibold tracking-tight text-[#20392e]">{selectedClient.name}&apos;s jobs</h2><p className="mt-1 text-sm text-[#8a948a]">Track work and payment dates.</p></div><span className="grid size-10 place-items-center rounded-xl bg-[#f7f6f1] text-[#41644e]"><CalendarDays className="size-5" aria-hidden="true" /></span></div>
                    {paymentError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{paymentError}</p>}
                    {jobError && !jobsLoading && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{jobError}</p>}
                    {jobsLoading ? (
                      <p className="py-12 text-center text-sm text-[#8a948a]">Loading jobs…</p>
                    ) : jobs.length === 0 ? (
                      <div className="mt-6 rounded-xl border border-dashed border-[#d9ded6] bg-[#fbfaf6] px-5 py-10 text-center">
                        <h3 className="text-sm font-semibold text-[#30463a]">No jobs for {selectedClient.name} yet</h3>
                        <p className="mt-1 text-sm text-[#8a948a]">Add the first job to start tracking this client’s work.</p>
                      </div>
                    ) : (
                      <div className="mt-6 divide-y divide-[#eef0e9]">
                        {jobs.map((job) => (
                          <article id={`job-${job.id}`} key={job.id} className="scroll-mt-6 flex flex-col gap-4 py-5 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold text-[#20392e]">{job.title}</h3>
                                <button type="button" onClick={() => startJobEdit(job)} aria-label={`Edit ${job.title}`} title={`Edit ${job.title}`} className="inline-flex size-7 items-center justify-center rounded-lg border border-[#d9ded6] bg-white text-[#41644e] transition hover:border-[#41644e] hover:bg-[#edf2eb]">
                                  <Pencil className="size-3.5" aria-hidden="true" />
                                </button>
                                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${job.paid ? 'bg-[#edf2eb] text-[#41644e]' : job.status === 'done' ? 'bg-[#f1f0e3] text-[#78763d]' : 'bg-[#fbefe8] text-[#a95737]'}`}>{job.paid ? 'Paid' : job.status === 'done' ? 'Completed' : 'In progress'}</span>
                              </div>
                              <p className="mt-2 text-sm font-semibold text-[#30463a]">${Number(job.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#8a948a]">
                                <span>Started: {new Date(job.started_at || job.created_at).toLocaleDateString()}</span>
                                <span>Payment due: {job.payment_due_at ? new Date(`${job.payment_due_at}T00:00:00`).toLocaleDateString() : 'Not set'}</span>
                                {job.billed && <span className="font-semibold text-[#41644e]">Billed</span>}
                              </div>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <button type="button" disabled={updatingJobId !== null || job.paid} onClick={() => void markBilled(job)} title={job.paid ? 'Paid jobs stay billed' : undefined} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${job.billed ? 'border-[#cbdccf] bg-[#edf5ed] text-[#2f6943]' : 'border-[#d9ded6] bg-white text-[#41644e] hover:border-[#41644e]'}`}>
                                {job.billed ? <Check className="size-3.5" aria-hidden="true" /> : <FileText className="size-3.5" aria-hidden="true" />}
                                {job.billed ? 'Billed' : 'Mark as billed'}
                              </button>
                              <button type="button" disabled={updatingJobId !== null} onClick={() => job.paid ? void togglePaid(job) : setPaymentJob(job)} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${job.paid ? 'border-[#cbdccf] bg-[#edf5ed] text-[#2f6943] hover:border-[#9dbba5]' : 'border-[#20392e] bg-[#20392e] text-white hover:bg-[#304b3d]'}`}>
                                {job.paid ? <Check className="size-3.5" aria-hidden="true" /> : <CircleDollarSign className="size-3.5" aria-hidden="true" />}
                                {job.paid ? 'Paid' : 'Mark as paid'}
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                  <section id="new-job" className="scroll-mt-6 rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-6"><div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">Quick entry</p><h2 className="mt-2 text-lg font-semibold tracking-tight text-[#20392e]">Add a job</h2><p className="mt-1 text-sm text-[#8a948a]">Add work for {selectedClient.name}.</p></div>
                    <form onSubmit={handleAddJob} className="space-y-4"><div className="grid gap-2"><label htmlFor="client-job-title" className="text-sm font-medium text-[#30463a]">Job title</label><input id="client-job-title" required value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} placeholder="Kitchen remodel" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
                      <div className="grid gap-2"><label htmlFor="client-job-amount" className="text-sm font-medium text-[#30463a]">Price</label><div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#8a948a]">$</span><input id="client-job-amount" type="number" step="0.01" min="0" required value={jobAmount} onChange={(event) => setJobAmount(event.target.value)} placeholder="0.00" className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white pl-7 pr-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div></div>
                      <div className="grid gap-2"><label htmlFor="client-job-start" className="text-sm font-medium text-[#30463a]">Start date</label><input id="client-job-start" type="date" value={jobStartDate} onChange={(event) => setJobStartDate(event.target.value)} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
                      <div className="grid gap-2"><label htmlFor="client-job-due" className="text-sm font-medium text-[#30463a]">Payment due</label><input id="client-job-due" type="date" value={jobDueDate} onChange={(event) => setJobDueDate(event.target.value)} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
                      <div className="grid gap-2"><label htmlFor="client-job-description" className="text-sm font-medium text-[#30463a]">Description <span className="font-normal text-[#99a39a]">(optional)</span></label><textarea id="client-job-description" rows={3} value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} placeholder="A few details about the work" className="w-full resize-y rounded-xl border border-[#d9ded6] bg-white px-3 py-2.5 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
                      {jobError && <p role="alert" className="text-sm text-red-700">{jobError}</p>}{jobSuccess && <p role="status" className="text-sm text-[#41644e]">{jobSuccess}</p>}<button type="submit" disabled={jobSubmitting} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737] disabled:opacity-60"><Plus className="size-4" aria-hidden="true" />{jobSubmitting ? 'Adding job…' : 'Add job'}</button>
                    </form>
                  </section>
                </div>
              </>
            ) : <>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#bd6845]">
                  Client directory
                </p>
                <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#20392e] sm:text-4xl">
                  Good work starts with good people.
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#68766c]">
                  Keep every client’s details close, so it’s easier to stay connected and keep work moving.
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-3 sm:justify-end">
                <div className="flex flex-col items-start gap-2">
                  <button type="button" onClick={() => void exportAllClientData()} disabled={loading || isExporting} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#d9ded6] bg-white px-4 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] disabled:cursor-not-allowed disabled:opacity-60">
                    <Download className="size-4" aria-hidden="true" />
                    {isExporting ? 'Exporting…' : 'Export all client data'}
                  </button>
                  {exportError && <p role="alert" className="text-xs text-red-700">{exportError}</p>}
                  {exportSuccess && <p role="status" className="text-xs text-[#41644e]">{exportSuccess}</p>}
                </div>
                <a
                  href="#new-client"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737]"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add a client
                </a>
              </div>
            </div>

            <section className="mt-8 grid gap-4 sm:grid-cols-2" aria-label="Client summary">
              <article className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#68766c]">Total clients</p>
                  <span className="grid size-10 place-items-center rounded-xl bg-[#edf2eb] text-[#41644e]">
                    <Users className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight text-[#20392e]">
                  {loading ? '—' : clients.length}
                </p>
                <p className="mt-1 text-xs text-[#8a948a]">People in your directory</p>
              </article>
              <article className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#68766c]">Stay connected</p>
                  <span className="grid size-10 place-items-center rounded-xl bg-[#fbefe8] text-[#bd6845]">
                    <Mail className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-5 text-lg font-semibold tracking-tight text-[#20392e]">Every detail, together</p>
                <p className="mt-1 text-xs text-[#8a948a]">Contact information and notes in one place</p>
              </article>
            </section>

            <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
              <section className="rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-6" aria-labelledby="clients-heading">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 id="clients-heading" className="text-lg font-semibold tracking-tight text-[#20392e]">
                      Your clients
                    </h2>
                    <p className="mt-1 text-sm text-[#8a948a]">The people behind the work you do.</p>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f7f6f1] text-[#41644e]">
                    <Users className="size-5" aria-hidden="true" />
                  </span>
                </div>

                {loading ? (
                  <p className="py-12 text-center text-sm text-[#8a948a]">Loading your clients…</p>
                ) : clients.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed border-[#d9ded6] bg-[#fbfaf6] px-5 py-10 text-center">
                    <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#edf2eb] text-[#41644e]">
                      <Users className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-sm font-semibold text-[#30463a]">Your directory is ready</h3>
                    <p className="mt-1 text-sm text-[#8a948a]">Add your first client to keep their details handy.</p>
                  </div>
                ) : (
                  <div className="mt-6 divide-y divide-[#eef0e9]">
                    {clients.map((client) => {
                      const initials = client.name
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join('')
                        .toUpperCase();

                      return (
                        <article key={client.id} className="flex gap-4 py-5 first:pt-0 last:pb-0">
                          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#edf2eb] text-sm font-semibold text-[#41644e]" aria-hidden="true">
                            {initials}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="truncate font-semibold text-[#20392e]">
                                <Link
                                  href={`/contacts?clientId=${encodeURIComponent(client.id)}`}
                                  aria-label={`Open ${client.name} dashboard`}
                                  className="rounded-sm text-left transition hover:text-[#bd6845] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#41644e] focus-visible:ring-offset-2"
                                >
                                  {client.name}
                                </Link>
                              </h3>
                              <span className="rounded-full bg-[#f7f6f1] px-2.5 py-1 text-[11px] font-semibold text-[#68766c]">
                                Client
                              </span>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#68766c]">
                              {client.email && (
                                <span className="inline-flex min-w-0 items-center gap-1.5">
                                  <Mail className="size-3.5 shrink-0 text-[#8a948a]" aria-hidden="true" />
                                  <span className="truncate">{client.email}</span>
                                </span>
                              )}
                              {client.phone && (
                                <span className="inline-flex items-center gap-1.5">
                                  <Phone className="size-3.5 shrink-0 text-[#8a948a]" aria-hidden="true" />
                                  {client.phone}
                                </span>
                              )}
                              {!client.email && !client.phone && (
                                <span className="text-[#8a948a]">No contact details yet</span>
                              )}
                            </div>
                            {client.address && (
                              <p className="mt-2 inline-flex items-start gap-1.5 text-sm text-[#68766c]">
                                <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#8a948a]" aria-hidden="true" />
                                {client.address}
                              </p>
                            )}
                            {client.notes && (
                              <p className="mt-2 inline-flex items-start gap-1.5 text-sm leading-5 text-[#68766c]">
                                <StickyNote className="mt-0.5 size-3.5 shrink-0 text-[#8a948a]" aria-hidden="true" />
                                {client.notes}
                              </p>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section id="new-client" className="scroll-mt-6 rounded-2xl border border-[#e5e6dd] bg-white p-5 shadow-[0_8px_30px_rgba(32,57,46,0.04)] sm:p-6">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">Quick entry</p>
                  <h2 className="mt-2 text-lg font-semibold tracking-tight text-[#20392e]">Add a client</h2>
                  <p className="mt-1 text-sm text-[#8a948a]">Save the details you need to stay in touch.</p>
                </div>

                <form onSubmit={handleAddClient} className="space-y-4">
                  <div className="grid gap-2">
                    <label htmlFor="client-name" className="text-sm font-medium text-[#30463a]">Client name</label>
                    <input
                      id="client-name"
                      type="text"
                      placeholder="Jordan Lee"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="client-email" className="text-sm font-medium text-[#30463a]">Email <span className="font-normal text-[#99a39a]">(optional)</span></label>
                    <input
                      id="client-email"
                      type="email"
                      placeholder="jordan@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="client-phone" className="text-sm font-medium text-[#30463a]">Phone <span className="font-normal text-[#99a39a]">(optional)</span></label>
                    <input
                      id="client-phone"
                      type="tel"
                      placeholder="(555) 555-0123"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="client-address" className="text-sm font-medium text-[#30463a]">Address <span className="font-normal text-[#99a39a]">(optional)</span></label>
                    <input
                      id="client-address"
                      type="text"
                      placeholder="Street, city, state"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="client-notes" className="text-sm font-medium text-[#30463a]">Notes <span className="font-normal text-[#99a39a]">(optional)</span></label>
                    <textarea
                      id="client-notes"
                      rows={3}
                      placeholder="Anything useful to remember"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full resize-y rounded-xl border border-[#d9ded6] bg-white px-3 py-2.5 text-sm text-[#20392e] outline-none transition placeholder:text-[#99a39a] focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"
                    />
                  </div>
                  {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
                  {formSuccess && <p role="status" className="text-sm text-[#41644e]">{formSuccess}</p>}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#bd6845] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a95737] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    {isSubmitting ? 'Adding client…' : 'Add client'}
                  </button>
                </form>
              </section>
            </div>
            </>}
          </main>
        </div>
      </div>
      {clientEditOpen && selectedClient && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#17251e]/55 p-4 backdrop-blur-[2px]">
          <form role="dialog" aria-modal="true" aria-labelledby="edit-client-title" onSubmit={saveClientEdit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5e6dd] bg-white p-6 shadow-[0_24px_80px_rgba(17,34,24,0.24)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">Client details</p>
                <h2 id="edit-client-title" className="mt-2 text-2xl font-semibold tracking-tight text-[#20392e]">Edit {selectedClient.name}</h2>
                <p className="mt-1 text-sm text-[#8a948a]">Update this client’s contact information and notes.</p>
              </div>
              <button type="button" aria-label="Close client editor" onClick={() => setClientEditOpen(false)} className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#d9ded6] text-[#41644e] transition hover:bg-[#f7f6f1]"><X className="size-4" aria-hidden="true" /></button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><label htmlFor="edit-client-name" className="text-sm font-medium text-[#30463a]">Client name</label><input id="edit-client-name" required value={clientEditDraft.name} onChange={(event) => setClientEditDraft((draft) => ({ ...draft, name: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2"><label htmlFor="edit-client-email" className="text-sm font-medium text-[#30463a]">Email</label><input id="edit-client-email" type="email" value={clientEditDraft.email || ''} onChange={(event) => setClientEditDraft((draft) => ({ ...draft, email: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2"><label htmlFor="edit-client-phone" className="text-sm font-medium text-[#30463a]">Phone</label><input id="edit-client-phone" type="tel" value={clientEditDraft.phone || ''} onChange={(event) => setClientEditDraft((draft) => ({ ...draft, phone: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2"><label htmlFor="edit-client-address" className="text-sm font-medium text-[#30463a]">Address</label><input id="edit-client-address" value={clientEditDraft.address || ''} onChange={(event) => setClientEditDraft((draft) => ({ ...draft, address: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2 sm:col-span-2"><label htmlFor="edit-client-notes" className="text-sm font-medium text-[#30463a]">Notes</label><textarea id="edit-client-notes" rows={3} value={clientEditDraft.notes || ''} onChange={(event) => setClientEditDraft((draft) => ({ ...draft, notes: event.target.value }))} className="w-full resize-y rounded-xl border border-[#d9ded6] bg-white px-3 py-2.5 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
            </div>
            {clientEditError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{clientEditError}</p>}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => { setDeleteError(''); setDeleteTarget({ type: 'client', id: selectedClient.id, name: selectedClient.name }); }} className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#d9a39b] bg-[#fff7f5] px-5 text-sm font-semibold text-[#a83227] transition hover:border-[#b42318] hover:bg-[#fef0ee]">
                <Trash2 className="size-4" aria-hidden="true" />Delete client
              </button>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setClientEditOpen(false)} className="h-11 rounded-xl border border-[#d9ded6] px-5 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]">Cancel</button>
                <button type="submit" disabled={clientSaving} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#20392e] px-5 text-sm font-semibold text-white transition hover:bg-[#304b3d] disabled:cursor-not-allowed disabled:opacity-60">{clientSaving ? 'Saving…' : 'Save client details'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
      {editingJob && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#17251e]/55 p-4 backdrop-blur-[2px]">
          <form role="dialog" aria-modal="true" aria-labelledby="edit-job-title" onSubmit={saveJobEdit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5e6dd] bg-white p-6 shadow-[0_24px_80px_rgba(17,34,24,0.24)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bd6845]">Job details</p>
                <h2 id="edit-job-title" className="mt-2 text-2xl font-semibold tracking-tight text-[#20392e]">Edit {editingJob.title}</h2>
                <p className="mt-1 text-sm text-[#8a948a]">Update the job, schedule, and billing details.</p>
              </div>
              <button type="button" aria-label="Close job editor" onClick={() => setEditingJob(null)} className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#d9ded6] text-[#41644e] transition hover:bg-[#f7f6f1]"><X className="size-4" aria-hidden="true" /></button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><label htmlFor="edit-job-name" className="text-sm font-medium text-[#30463a]">Job title</label><input id="edit-job-name" required value={jobEditDraft.title} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, title: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2"><label htmlFor="edit-job-amount" className="text-sm font-medium text-[#30463a]">Price</label><input id="edit-job-amount" type="number" min="0" step="0.01" required value={jobEditDraft.amount} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, amount: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2"><label htmlFor="edit-job-status" className="text-sm font-medium text-[#30463a]">Job status</label><select id="edit-job-status" value={jobEditDraft.status} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, status: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15"><option value="pending">In progress</option><option value="done">Completed</option></select></div>
              <div className="grid gap-2"><label htmlFor="edit-job-started" className="text-sm font-medium text-[#30463a]">Start date</label><input id="edit-job-started" type="date" value={jobEditDraft.started_at} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, started_at: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2"><label htmlFor="edit-job-due" className="text-sm font-medium text-[#30463a]">Payment due</label><input id="edit-job-due" type="date" value={jobEditDraft.payment_due_at} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, payment_due_at: event.target.value }))} className="h-11 w-full rounded-xl border border-[#d9ded6] bg-white px-3 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <div className="grid gap-2 sm:col-span-2"><label htmlFor="edit-job-description" className="text-sm font-medium text-[#30463a]">Description</label><textarea id="edit-job-description" rows={3} value={jobEditDraft.description} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, description: event.target.value }))} className="w-full resize-y rounded-xl border border-[#d9ded6] bg-white px-3 py-2.5 text-sm text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" /></div>
              <label className="flex items-center gap-3 rounded-xl border border-[#e5e6dd] bg-[#fbfaf6] px-4 py-3 text-sm font-medium text-[#30463a]"><input type="checkbox" checked={jobEditDraft.billed} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, billed: event.target.checked }))} className="size-4 accent-[#41644e]" />Billed</label>
              <label className="flex items-center gap-3 rounded-xl border border-[#e5e6dd] bg-[#fbfaf6] px-4 py-3 text-sm font-medium text-[#30463a]"><input type="checkbox" checked={jobEditDraft.paid} onChange={(event) => setJobEditDraft((draft) => ({ ...draft, paid: event.target.checked }))} className="size-4 accent-[#41644e]" />Paid</label>
            </div>
            {jobEditError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{jobEditError}</p>}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => { setDeleteError(''); setDeleteTarget({ type: 'job', id: editingJob.id, name: editingJob.title }); }} className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#d9a39b] bg-[#fff7f5] px-5 text-sm font-semibold text-[#a83227] transition hover:border-[#b42318] hover:bg-[#fef0ee]">
                <Trash2 className="size-4" aria-hidden="true" />Delete job
              </button>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setEditingJob(null)} className="h-11 rounded-xl border border-[#d9ded6] px-5 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e]">Cancel</button>
                <button type="submit" disabled={jobSaving} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#20392e] px-5 text-sm font-semibold text-white transition hover:bg-[#304b3d] disabled:cursor-not-allowed disabled:opacity-60">{jobSaving ? 'Saving…' : 'Save job details'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
      {paymentJob && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#17251e]/50 p-4 backdrop-blur-[2px]">
          <div role="alertdialog" aria-modal="true" aria-labelledby="client-payment-title" aria-describedby="client-payment-description" className="w-full max-w-md rounded-2xl border border-[#e5e6dd] bg-white p-6 shadow-[0_24px_80px_rgba(17,34,24,0.24)]">
            <span className="grid size-11 place-items-center rounded-xl bg-[#fbefe8] text-[#bd6845]"><CircleDollarSign className="size-5" aria-hidden="true" /></span>
            <h2 id="client-payment-title" className="mt-5 text-xl font-semibold text-[#20392e]">Confirm payment status</h2>
            <p id="client-payment-description" className="mt-3 text-sm leading-6 text-[#68766c]">This item seems not to be paid, a bill needs to be processed, are you sure you want to continue?</p>
            <p className="mt-3 rounded-xl bg-[#f7f6f1] px-4 py-3 text-sm font-semibold text-[#30463a]">{paymentJob.title}</p>
            <div className="mt-7 flex justify-between gap-3">
              <button type="button" onClick={() => setPaymentJob(null)} className="h-11 min-w-24 rounded-xl border border-[#d9ded6] px-5 text-sm font-semibold text-[#41644e]">No</button>
              <button type="button" onClick={() => { const job = paymentJob; setPaymentJob(null); void togglePaid(job); }} className="h-11 min-w-24 rounded-xl bg-[#bd6845] px-5 text-sm font-semibold text-white">Yes</button>
            </div>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-[#17251e]/60 p-4 backdrop-blur-[3px]">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-confirmation-title" aria-describedby="delete-confirmation-description" className="destructive-dialog w-full max-w-md rounded-2xl border border-[#efd0ca] bg-white p-6 shadow-[0_24px_80px_rgba(17,34,24,0.3)]">
            <span className="grid size-11 place-items-center rounded-xl bg-[#fff0ed] text-[#b42318]"><Trash2 className="size-5" aria-hidden="true" /></span>
            <h2 id="delete-confirmation-title" className="mt-5 text-xl font-semibold text-[#20392e]">Delete this {deleteTarget.type}?</h2>
            <p id="delete-confirmation-description" className="delete-confirmation-warning mt-3 rounded-xl border border-[#efd0ca] bg-[#fff7f5] px-4 py-3 text-sm leading-6 text-[#8f3027]">Deleting this {deleteTarget.type} is permanent and can’t be undone.{deleteTarget.type === 'client' ? ' This also permanently deletes all jobs for this client.' : ''}</p>
            <p className="delete-confirmation-name mt-3 rounded-xl bg-[#fbfaf6] px-4 py-3 text-sm font-semibold text-[#30463a]">{deleteTarget.name}</p>
            {deleteError && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{deleteError}</p>}
            <div className="mt-7 flex justify-between gap-3">
              <button type="button" disabled={deleteSubmitting} onClick={() => setDeleteTarget(null)} className="h-11 min-w-24 rounded-xl border border-[#d9ded6] px-5 text-sm font-semibold text-[#41644e] transition hover:border-[#41644e] disabled:opacity-60">No</button>
              <button type="button" disabled={deleteSubmitting} onClick={() => void confirmDelete()} className="inline-flex h-11 min-w-24 items-center justify-center gap-2 rounded-xl bg-[#b42318] px-5 text-sm font-semibold text-white transition hover:bg-[#961b13] disabled:cursor-not-allowed disabled:opacity-60"><Trash2 className="size-4" aria-hidden="true" />{deleteSubmitting ? 'Deleting…' : 'Yes, delete'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ContactsPage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-7xl px-5 py-10 text-sm text-[#68766c]">Loading clients…</main>}>
      <ContactsPageContent />
    </Suspense>
  );
}
