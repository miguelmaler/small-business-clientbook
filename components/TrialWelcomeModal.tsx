'use client';

import React from 'react';

interface TrialWelcomeModalProps {
  isOpen: boolean;
  onContinue: () => void;
}

export default function TrialWelcomeModal({
  isOpen,
  onContinue,
}: TrialWelcomeModalProps) {
  if (!isOpen) return null;

  return (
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
        zIndex: 1000,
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
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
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
          onClick={onContinue}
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
  );
}