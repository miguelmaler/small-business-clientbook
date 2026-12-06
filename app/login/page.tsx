'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://olzneubnisarpxopkvzi.supabase.co';
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_1IQJsysxYODjVkFB75ApbQ_n_Zmh6m3';
const supabase = createClient(supabaseUrl, supabaseKey);

export default function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showTrialModal, setShowTrialModal] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      setLoading(false);

      if (error) {
        setError(error.message);
      } else {
        router.push('/dashboard');
        router.refresh();
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
        setLoading(false);
      } else {
        router.push('/dashboard');
        router.refresh();
      }
    }
  };

  return (
    <div style={{ padding: '40px 20px', fontFamily: 'sans-serif', maxWidth: '420px', margin: '0 auto' }}>
      {/* Pestañas superiores */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <button
          type="button"
          onClick={() => {
            setIsSignUp(false);
            setError(null);
          }}
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: '6px',
            border: !isSignUp ? '2px solid #0070f3' : '1px solid #ccc',
            background: !isSignUp ? '#eef6ff' : '#fff',
            color: !isSignUp ? '#0070f3' : '#333',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          Sign In
        </button>

        <button
          type="button"
          onClick={() => {
            setIsSignUp(true);
            setError(null);
            setShowTrialModal(true);
          }}
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: '6px',
            border: isSignUp ? '2px solid #0070f3' : '1px solid #ccc',
            background: isSignUp ? '#eef6ff' : '#fff',
            color: isSignUp ? '#0070f3' : '#333',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          Create Account
        </button>
      </div>

      <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
        {isSignUp ? 'Create Your CraftDesk Account' : 'Sign In'}
      </h1>
      <p style={{ fontSize: '14px', color: '#555', marginBottom: '18px' }}>
        {isSignUp
          ? 'Enjoy a 90-day free trial. After the trial, there is no monthly subscription—only a one-time payment.'
          : 'Welcome back to CraftDesk.'}
      </p>

      {error && (
        <p
          style={{
            color: '#b91c1c',
            backgroundColor: '#fef2f2',
            padding: '10px',
            borderRadius: '6px',
            fontSize: '14px',
            marginBottom: '15px',
          }}
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              width: '100%',
              padding: '9px',
              boxSizing: 'border-box',
              border: '1px solid #ccc',
              borderRadius: '4px',
            }}
            placeholder="you@example.com"
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              width: '100%',
              padding: '9px',
              boxSizing: 'border-box',
              border: '1px solid #ccc',
              borderRadius: '4px',
            }}
            placeholder={isSignUp ? 'Minimum 6 characters' : ''}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '11px',
            background: '#0070f3',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
            fontSize: '15px',
          }}
        >
          {loading
            ? isSignUp
              ? 'Creating Account...'
              : 'Signing In...'
            : isSignUp
            ? 'Create Account'
            : 'Log In'}
        </button>
      </form>

      {/* Pop-up integrado directamente */}
      {showTrialModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="trial-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 9999,
            fontFamily: 'sans-serif',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              maxWidth: '440px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
            }}
          >
            <h2
              id="trial-modal-title"
              style={{
                margin: '0 0 12px 0',
                fontSize: '20px',
                fontWeight: 'bold',
                color: '#111827',
              }}
            >
              90-Day Free Trial Included
            </h2>

            <p
              style={{
                margin: '0 0 12px 0',
                fontSize: '14.5px',
                lineHeight: 1.5,
                color: '#374151',
              }}
            >
              Creating an account gives you full access to CraftDesk for a{' '}
              <strong>90-day trial period</strong>.
            </p>

            <div
              style={{
                backgroundColor: '#f3f4f6',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '12px 14px',
                marginBottom: '20px',
                fontSize: '13.5px',
                lineHeight: 1.45,
                color: '#1f2937',
              }}
            >
              <strong>No Monthly Subscription:</strong> After your 90-day trial ends,
              there are no recurring monthly fees—continued access requires only a{' '}
              <strong>single one-time payment</strong> to use the application.
            </div>

            <button
              type="button"
              onClick={() => setShowTrialModal(false)}
              style={{
                width: '100%',
                padding: '11px',
                backgroundColor: '#0070f3',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '15px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Got It, Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}