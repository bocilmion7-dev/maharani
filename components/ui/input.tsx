import * as React from 'react';
import {cn} from '../../lib/utils';
export const Input=React.forwardRef<HTMLInputElement,React.ComponentProps<'input'>>(({className,...props},ref)=><input ref={ref} className={cn('flex min-h-11 w-full rounded-lg border border-[#555] bg-[#292938] px-3 py-2 text-white placeholder:text-gray-400 focus-visible:outline focus-visible:outline-2 disabled:opacity-50',className)} {...props}/>);
Input.displayName='Input';
