// Prices are prorated across WIB calendar-day boundaries, rounded once.
export function roomPrice(start:Date,minutes:number,weekday:number,weekend:number|null){
 if(!Number.isFinite(+start)||!Number.isInteger(minutes)||minutes<=0||!Number.isSafeInteger(weekday)||weekday<=0|| (weekend!==null&&(!Number.isSafeInteger(weekend)||weekend<=0)))throw Error('Tarif atau durasi tidak valid');
 let cursor=+start,remaining=minutes*60000,total=0;
 while(remaining>0){const local=new Date(cursor+7*3600000);const day=local.getUTCDay();const midnight=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate()+1)-7*3600000;const span=Math.min(remaining,midnight-cursor);total+=span*((day===0||day===6)?weekend??weekday:weekday);cursor+=span;remaining-=span;}
 return Math.ceil(total/3600000);
}
