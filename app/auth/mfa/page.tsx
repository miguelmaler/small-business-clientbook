'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand-logo';
import { getSignInDestination } from '@/lib/billing';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

export default function MfaChallengePage() {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.mfa.listFactors().then(async ({ data, error: factorError }) => {
      if (factorError) {
        setError(factorError.message || 'We couldn’t load your authenticator. Please sign in again.');
      } else if (data.totp[0]) {
        setFactorId(data.totp[0].id);
      } else {
        const { data: current } = await supabase.auth.getUser();
        router.replace(getSignInDestination(current.user));
      }
      setLoading(false);
    });
  }, [router]);

  const verifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!factorId) return;
    setSubmitting(true);
    setError(null);
    const { data: verified, error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setSubmitting(false);
    if (verifyError) {
      setError('That code wasn’t accepted. Check your authenticator app and try again.');
      return;
    }
    router.replace(getSignInDestination(verified.user));
  };

  return (
    <main className="min-h-svh bg-[#f7f6f1] px-5 py-8 text-[#20392e]">
      <div className="mx-auto max-w-md">
        <BrandLogo href="/" />
        <section className="mt-12 rounded-2xl border border-[#e5e6dd] bg-white p-6 shadow-[0_8px_30px_rgba(32,57,46,0.06)] sm:p-8">
          <span className="grid size-12 place-items-center rounded-xl bg-[#edf2eb] text-[#41644e]" aria-hidden="true"><ShieldCheck className="size-6" /></span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">Verify it’s you</h1>
          <p className="mt-2 text-sm leading-6 text-[#68766c]">Enter the six-digit code from your authenticator app to finish signing in to CraftDesk.</p>
          {loading ? <p role="status" className="mt-6 text-sm text-[#68766c]">Loading your security settings…</p> : (
            <form onSubmit={verifyCode} className="mt-6 space-y-4">
              <label htmlFor="sign-in-mfa-code" className="block text-sm font-semibold text-[#30463a]">Authenticator code</label>
              <input id="sign-in-mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="h-12 w-full rounded-xl border border-[#d9ded6] bg-white px-4 text-center text-lg tracking-[0.4em] text-[#20392e] outline-none focus:border-[#41644e] focus:ring-2 focus:ring-[#41644e]/15" />
              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
              <button type="submit" disabled={submitting || loading || code.length !== 6} className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#20392e] px-5 text-sm font-semibold text-white transition hover:bg-[#304d3e] disabled:cursor-not-allowed disabled:opacity-55">{submitting ? 'Verifying…' : 'Verify and sign in'}</button>
            </form>
          )}
          {!factorId && error && <a href="/auth/login" className="mt-5 inline-block text-sm font-semibold text-[#41644e] underline-offset-4 hover:underline">Return to sign in</a>}
        </section>
      </div>
    </main>
  );
}
