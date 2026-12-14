import * as React from 'react';
import {cn} from '../../lib/utils';
const colors:Record<string,string>={pending:'bg-amber-950 text-amber-200',confirmed:'bg-blue-950 text-blue-200',occupied:'bg-emerald-950 text-emerald-200',completed:'bg-slate-700 text-white',cancelled:'bg-red-950 text-red-200',expired:'bg-slate-800 text-slate-300'};
export function Badge({status,className,...props}:React.ComponentProps<'span'>&{status:string}){return <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-medium',colors[status]||'bg-slate-800 text-white',className)} {...props}>{props.children??status}</span>}
