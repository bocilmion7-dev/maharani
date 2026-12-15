'use client';
import * as React from 'react';
import {cn} from '../../lib/utils';

export function DropdownMenu({trigger, children, label}: {trigger: React.ReactNode; children: React.ReactNode; label?: string}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative inline-block">
      <span onClick={() => setOpen(v => !v)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(v => !v); } }} role="button" tabIndex={0} aria-haspopup="menu" aria-expanded={open} aria-label={label} className="inline-flex">
        {trigger}
      </span>
      {open && (
        <div role="menu" className="absolute right-0 z-[70] mt-1 min-w-[180px] overflow-hidden rounded-[3px] border border-[#e8e2d9] bg-white p-1 shadow-xl" onClick={() => setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
}

export function DropdownMenuItem({onSelect, children, className, danger}: {onSelect?: () => void; children: React.ReactNode; className?: string; danger?: boolean}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onSelect}
      className={cn(
        'block w-full rounded-[3px] px-3 py-2 text-left text-sm text-[#1c1917] hover:bg-[#fff1e7] focus-visible:bg-[#fff1e7] focus-visible:outline focus-visible:outline-2',
        danger && 'text-red-700 hover:bg-red-50',
        className
      )}
    >
      {children}
    </button>
  );
}
