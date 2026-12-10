'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, UserRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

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
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const isDark = theme === 'dark';
  const menuClass = isDark
    ? 'border-white/15 bg-[#172a22] text-white'
    : 'border-[#d9ded6] bg-white text-[#20392e]';

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      const { error } = await createClient().auth.signOut();
      if (error) {
        setLogoutError('Could not log out. Please try again.');
        return;
      }

      setOpen(false);
      router.replace('/auth/login');
      router.refresh();
    } catch {
      setLogoutError('Could not log out. Please try again.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div ref={menuRef} className="relative">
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
          <div aria-hidden="true" className={`my-1.5 border-t ${isDark ? 'border-white/15' : 'border-[#e7e7dd]'}`} />
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition disabled:cursor-wait disabled:opacity-60 ${isDark ? 'text-[#efad85] hover:bg-white/10' : 'text-[#a94f37] hover:bg-[#f7f6f1]'}`}
          >
            <LogOut className="size-4" aria-hidden="true" />
            {isLoggingOut ? 'Logging out…' : 'Log out'}
          </button>
          {logoutError && <p role="alert" className="px-3 pb-2 text-xs text-[#a94f37]">{logoutError}</p>}
        </nav>
      )}
    </div>
  );
}
