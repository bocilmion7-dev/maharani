'use client';
import * as React from 'react';
import {cn} from '../../lib/utils';

type RadioGroupContextValue = {value?: string; onValueChange?: (value: string) => void; name?: string};
const RadioGroupContext = React.createContext<RadioGroupContextValue>({});

export function RadioGroup({value, defaultValue, onValueChange, name, className, children, ...props}: React.ComponentProps<'div'> & {value?: string; defaultValue?: string; onValueChange?: (value: string) => void; name?: string}) {
  const [internal, setInternal] = React.useState(defaultValue ?? '');
  const current = value ?? internal;
  const set = (v: string) => {
    if (value === undefined) setInternal(v);
    onValueChange?.(v);
  };
  return (
    <RadioGroupContext.Provider value={{value: current, onValueChange: set, name}}>
      <div role="radiogroup" className={cn('grid gap-2', className)} {...props}>{children}</div>
    </RadioGroupContext.Provider>
  );
}

export function RadioGroupItem({value, className, ...props}: React.ComponentProps<'input'> & {value: string}) {
  const ctx = React.useContext(RadioGroupContext);
  return (
    <input
      type="radio"
      name={props.name ?? ctx.name}
      value={value}
      checked={ctx.value === value}
      onChange={() => ctx.onValueChange?.(value)}
      className={cn('h-5 w-5 shrink-0 cursor-pointer accent-[#c2410c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2', className)}
      {...props}
    />
  );
}
