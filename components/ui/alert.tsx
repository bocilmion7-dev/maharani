import * as React from 'react';
import {cn} from '../../lib/utils';
export function Alert({className,...props}:React.ComponentProps<'div'>){return <div role="status" className={cn('rounded-[3px] border border-[#fed7aa] bg-[#fff1e7] p-3 text-sm text-[#7c2d12]',className)} {...props}/>}
