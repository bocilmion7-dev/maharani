import {Button} from './button';
export function NavigationTabs({items,value,onChange}:{items:string[];value:string;onChange:(value:string)=>void}){return <nav aria-label="Modul admin" className="tabs static border-0 p-3">{items.map(item=><Button type="button" key={item} onClick={()=>onChange(item)} aria-current={value===item?'page':undefined} aria-pressed={value===item}>{item}</Button>)}</nav>}
