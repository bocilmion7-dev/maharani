'use client';
import * as React from 'react';
import * as Primitive from '@radix-ui/react-select';
import {cn} from '../../lib/utils';
// Preserve existing form names, controlled values and native change handlers.
const EMPTY='__karaoke_empty_option__';
const encode=(v:string)=>v===''?EMPTY:v;
const decode=(v:string)=>v===EMPTY?'':v;
function optionText(node:React.ReactNode):string{return React.Children.toArray(node).map(n=>typeof n==='string'||typeof n==='number'?String(n):React.isValidElement<{children?:React.ReactNode}>(n)?optionText(n.props.children):'').join('')}
export function Select({children,value,defaultValue,onChange,name,required,disabled,className,id,'aria-label':label}:React.ComponentProps<'select'>){
 const options=React.Children.toArray(children).filter(React.isValidElement<{value?:string|number;children?:React.ReactNode;disabled?:boolean}>).map(n=>({value:String(n.props.value??optionText(n.props.children)),label:optionText(n.props.children),disabled:n.props.disabled}));
 const [local,setLocal]=React.useState(String(defaultValue??options[0]?.value??''));
 const current=String(value??local);const selected=options.some(o=>o.value===current)?current:(options[0]?.value??'');
 const native=React.useRef<HTMLSelectElement>(null);
 return <><select ref={native} name={name} required={required} disabled={disabled} value={selected} onChange={()=>{}} tabIndex={-1} aria-hidden="true" className="sr-only" onInvalid={e=>{e.preventDefault();document.getElementById(id??'')?.focus();e.currentTarget.nextElementSibling instanceof HTMLElement&&e.currentTarget.nextElementSibling.focus()}}>{children}</select><Primitive.Root value={encode(selected)} disabled={disabled} onValueChange={v=>{const next=decode(v);setLocal(next);if(native.current){native.current.value=next;onChange?.({target:native.current,currentTarget:native.current} as React.ChangeEvent<HTMLSelectElement>)}}}><Primitive.Trigger id={id} aria-label={label??name} aria-required={required} className={cn('inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-[#555] bg-[#292938] px-3 py-2 text-left text-white focus-visible:outline focus-visible:outline-2 disabled:opacity-50',className)}><Primitive.Value/><Primitive.Icon aria-hidden>⌄</Primitive.Icon></Primitive.Trigger><Primitive.Portal><Primitive.Content position="popper" sideOffset={4} className="z-[60] max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-white/20 bg-[#292938] text-white shadow-xl"><Primitive.Viewport className="p-1">{options.map(o=><Primitive.Item key={o.value} value={encode(o.value)} disabled={o.disabled} className="relative cursor-default select-none rounded px-3 py-2 pr-8 text-sm outline-none data-[highlighted]:bg-white/15 data-[disabled]:opacity-50"><Primitive.ItemText>{o.label}</Primitive.ItemText><Primitive.ItemIndicator className="absolute right-2">✓</Primitive.ItemIndicator></Primitive.Item>)}</Primitive.Viewport></Primitive.Content></Primitive.Portal></Primitive.Root></>;
}
