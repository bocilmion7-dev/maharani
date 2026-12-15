'use client';
import * as React from 'react';
import {cn} from '../../lib/utils';

export const Checkbox = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({className, ...props}, ref) => (
    <input
      ref={ref}
      type="checkbox"
      className={cn(
        'h-5 w-5 shrink-0 cursor-pointer rounded-[3px] border border-[#e8e2d9] bg-white accent-[#c2410c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Checkbox.displayName = 'Checkbox';
