import * as React from 'react';
import {cn} from '../../lib/utils';

const colors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900 border border-amber-200',
  confirmed: 'bg-blue-100 text-blue-900 border border-blue-200',
  occupied: 'bg-emerald-100 text-emerald-900 border border-emerald-200',
  completed: 'bg-slate-200 text-slate-900 border border-slate-300',
  cancelled: 'bg-red-100 text-red-900 border border-red-200',
  expired: 'bg-slate-100 text-slate-600 border border-slate-200'
};

export function Badge({status, className, ...props}: React.ComponentProps<'span'> & {status: string}) {
  return (
    <span
      className={cn('inline-flex rounded-[3px] px-2.5 py-1 text-xs font-medium', colors[status] || 'bg-slate-100 text-slate-800 border border-slate-200', className)}
      {...props}
    >
      {props.children ?? status}
    </span>
  );
}
