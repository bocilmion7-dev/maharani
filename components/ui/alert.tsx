import * as React from 'react';
import {cn} from '../../lib/utils';
export function Alert({className,...props}:React.ComponentProps<'div'>){return <div role="status" className={cn('rounded-lg border border-amber-400/30 bg-amber-950/30 p-3 text-sm text-amber-100',className)} {...props}/>}
