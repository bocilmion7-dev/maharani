import * as React from 'react';
import {Slot} from '@radix-ui/react-slot';
import {cva, type VariantProps} from 'class-variance-authority';
import {cn} from '../../lib/utils';
const buttonVariants=cva('inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50',{variants:{variant:{default:'bg-[#e9ba80] text-[#18121b] hover:brightness-110',outline:'border border-[#555] bg-transparent text-[#e9ba80]',ghost:'bg-transparent text-white'},size:{default:'min-h-11 px-4 py-2',sm:'min-h-9 px-3 text-sm'}},defaultVariants:{variant:'default',size:'default'}});
export const Button=React.forwardRef<HTMLButtonElement,React.ButtonHTMLAttributes<HTMLButtonElement>&VariantProps<typeof buttonVariants>&{asChild?:boolean}>(({className,variant,size,asChild=false,...props},ref)=>{const Comp=asChild?Slot:'button';return <Comp ref={ref} className={cn(buttonVariants({variant,size}),className)} {...props}/>});
Button.displayName='Button';
