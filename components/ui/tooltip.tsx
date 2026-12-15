'use client';
import * as React from 'react';
import {cn} from '../../lib/utils';

export function Tooltip({label, children, className}: {label: string; children: React.ReactNode; className?: string}) {
  const [show, setShow] = React.useState(false);
  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
    >
      {children}
      {show && (
        <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-[80] mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-[3px] bg-[#1c1917] px-2 py-1 text-xs text-white shadow">
          {label}
        </span>
      )}
    </span>
  );
}
