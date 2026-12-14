export function normalizePhone(value:string):string|null {
 const raw=value.trim(); if(!/^\+?[\d\s().-]+$/.test(raw))return null;
 let digits=raw.replace(/\D/g,''); if(digits.startsWith('00'))digits=digits.slice(2); else if(digits.startsWith('0'))digits='62'+digits.slice(1);
 return /^[1-9]\d{7,14}$/.test(digits)?digits:null;
}
export function summarizeCustomers(rows:{id:string;customer:string;phone:string}[]){
 const groups=new Map<string,{key:string;name:string;phone:string|null;count:number}>();
 for(const row of rows){const phone=normalizePhone(row.phone);const key=phone?'phone:'+phone:'booking:'+row.id;const old=groups.get(key);if(old)old.count++;else groups.set(key,{key,name:row.customer,phone,count:1});}
 return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'id'));
}
