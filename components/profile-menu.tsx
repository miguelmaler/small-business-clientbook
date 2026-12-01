'use client';

import { useState } from 'react';
import Link from 'next/link';
import { UserRound } from 'lucide-react';

type ProfileSection = 'profile' | 'account' | 'theme';

type ProfileMenuProps = {
  theme: 'light' | 'dark';
  onSelectSection?: (section: ProfileSection) => void;
};

const sections: Array<{ id: ProfileSection; label: string }> = [
  { id: 'profile', label: 'Profile' },
  { id: 'account', label: 'Account settings' },
  { id: 'theme', label: 'Theme' },
];

export function ProfileMenu({ theme, onSelectSection }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const isDark = theme === 'dark';
  const menuClass = isDark
    ? 'border-white/15 bg-[#172a22] text-white'
    : 'border-[#d9ded6] bg-white text-[#20392e]';

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Open profile menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`grid size-10 place-items-center rounded-full border transition ${menuClass} ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#f7f6f1]'}`}
      >
        <UserRound className="size-5" aria-hidden="true" />
      </button>
      {open && (
        <nav
          aria-label="Profile menu"
          role="menu"
          className={`absolute right-0 z-50 mt-2 w-48 rounded-xl border p-1.5 shadow-lg ${menuClass}`}
        >
          {sections.map(({ id, label }) => onSelectSection ? (
            <button
              key={id}
              type="button"
              role="menuitem"
              onClick={() => { onSelectSection(id); setOpen(false); }}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#f7f6f1]'}`}
            >
              {label}
            </button>
          ) : (
            <Link
              key={id}
              role="menuitem"
              href={`/dashboard#${id}`}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-3 py-2 text-sm transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#f7f6f1]'}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
