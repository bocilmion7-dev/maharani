import * as React from 'react';
import {cn} from '../../lib/utils';
export const Input=React.forwardRef<HTMLInputElement,React.ComponentProps<'input'>>(({className,...props},ref)=><input ref={ref} className={cn('flex min-h-11 w-full rounded-[3px] border border-[#e8e2d9] bg-white px-3 py-2 text-[#1c1917] placeholder:text-[#8d857b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c2410c] disabled:opacity-50',className)} {...props}/>);
Input.displayName='Input';
