'use client';

import React from 'react';

export interface SearchableClient {
  id: string | number;
  name?: string | null;
  notes?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}

export function filterClientsAndJobs<T extends SearchableClient>(
  items: T[],
  query: string
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return items;

  return items.filter((item) => {
    const nameMatch = (item.name ?? '').toLowerCase().includes(normalized);
    const notesMatch = (item.notes ?? '').toLowerCase().includes(normalized);
    const emailMatch = (item.email ?? '').toLowerCase().includes(normalized);
    const addressMatch = (item.address ?? '').toLowerCase().includes(normalized);
    return nameMatch || notesMatch || emailMatch || addressMatch;
  });
}

interface ClientJobSearchProps {
  value: string;
  onChange: (value: string) => void;
  totalCount: number;
  filteredCount: number;
}

export default function ClientJobSearch({
  value,
  onChange,
  totalCount,
  filteredCount,
}: ClientJobSearchProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        marginBottom: '20px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 320px' }}>
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search by client name or job type / notes..."
          aria-label="Search by client name or job type"
          style={{
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #ccc',
            borderRadius: '6px',
            fontSize: '14px',
          }}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            style={{
              padding: '10px 12px',
              border: '1px solid #ccc',
              borderRadius: '6px',
              background: '#f5f5f5',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            Clear
          </button>
        )}
      </div>

      <p style={{ fontSize: '13px', color: '#666', margin: 0 }}>
        Showing <strong>{filteredCount}</strong> of <strong>{totalCount}</strong> clients
      </p>
    </div>
  );
}