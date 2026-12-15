import * as React from 'react';
import {cn} from '../../lib/utils';
export const Textarea=React.forwardRef<HTMLTextAreaElement,React.ComponentProps<'textarea'>>(({className,...props},ref)=><textarea ref={ref} className={cn('min-h-[100px] w-full resize-y rounded-[3px] border border-[#e8e2d9] bg-white px-3 py-2 text-[#1c1917] placeholder:text-[#8d857b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c2410c] disabled:opacity-50',className)} {...props}/>);
Textarea.displayName='Textarea';
