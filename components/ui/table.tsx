import * as React from 'react';
import {cn} from '../../lib/utils';
export function Table({className,...props}:React.ComponentProps<'table'>){return <table className={cn('w-full border-collapse text-sm',className)} {...props}/>}
