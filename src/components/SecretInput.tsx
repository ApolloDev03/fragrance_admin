'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';

export function EyeIcon({ off }: { off: boolean }) {
  return off ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.6 18.6 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.6 18.6 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { id: string };

// v20: text input that is hidden (password dots) until the eye icon is clicked — used for API keys, secrets, passwords.
export default function SecretInput({ id, className, ...rest }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative flex items-center">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete="off"
        spellCheck={false}
        className={cn(ui.input, 'pr-[42px]', className)}
        {...rest}
      />
      <button
        type="button"
        data-testid={`${id}-eye`}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide' : 'Show'}
        aria-pressed={visible}
        title={visible ? 'Hide' : 'Show'}
        className="absolute right-[10px] border-none bg-transparent text-ink-400 cursor-pointer flex items-center p-1"
      >
        <EyeIcon off={visible} />
      </button>
    </div>
  );
}
