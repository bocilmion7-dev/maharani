'use client';
import * as React from 'react';
import {cn} from '../../lib/utils';

export function Switch({checked, defaultChecked, onCheckedChange, disabled, className, ...props}: React.ComponentProps<'button'> & {checked?: boolean; defaultChecked?: boolean; onCheckedChange?: (checked: boolean) => void}) {
  const [internal, setInternal] = React.useState(defaultChecked ?? false);
  const on = checked ?? internal;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => {
        const next = !on;
        if (checked === undefined) setInternal(next);
        onCheckedChange?.(next);
      }}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-[3px] border border-[#e8e2d9] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        on ? 'bg-[#c2410c]' : 'bg-[#e8e2d9]',
        className
      )}
      {...props}
    >
      <span aria-hidden="true" className={cn('pointer-events-none block h-5 w-5 rounded-[3px] bg-white shadow transition-transform', on ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  );
}
