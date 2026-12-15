'use client';
import * as React from 'react';
import {cn} from '../../lib/utils';

export function Popover({trigger, children, label, align = 'start'}: {trigger: React.ReactNode; children: React.ReactNode; label?: string; align?: 'start' | 'end'}) {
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
      <span onClick={() => setOpen(v => !v)} role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={open} aria-label={label} className="inline-flex">
        {trigger}
      </span>
      {open && (
        <div role="dialog" aria-label={label} className={cn('absolute z-[70] mt-1 min-w-[240px] rounded-[3px] border border-[#e8e2d9] bg-white p-3 text-[#1c1917] shadow-xl', align === 'end' ? 'right-0' : 'left-0')}>
          {children}
        </div>
      )}
    </div>
  );
}
