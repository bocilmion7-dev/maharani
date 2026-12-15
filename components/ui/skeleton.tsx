import * as React from 'react';
import {cn} from '../../lib/utils';

export function Skeleton({className, ...props}: React.ComponentProps<'div'>) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-[3px] bg-[#e8e2d9]', className)} {...props} />;
}
