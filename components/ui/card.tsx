import * as React from 'react';
import {cn} from '../../lib/utils';
export function Card({className,...props}:React.ComponentProps<'article'>){return <article className={cn('my-3 rounded-[3px] border border-[#e8e2d9] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.05),0_8px_24px_rgba(28,25,23,0.06)] sm:p-[22px]',className)} {...props}/>}
