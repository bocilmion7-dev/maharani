import * as React from 'react';
import {cn} from '../../lib/utils';
export function Card({className,...props}:React.ComponentProps<'article'>){return <article className={cn('my-3 rounded-2xl border border-[#353544] bg-[#1e1e2b] p-4 shadow-lg sm:p-[22px]',className)} {...props}/>}
