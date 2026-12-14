export function paymentTransition(current:string,gateway:string):'paid'|'expired'|null {
 if(current!=='pending'&&current!=='expired')return null;
 if(gateway==='settlement')return 'paid';
 if(current==='pending'&&['expire','cancel','deny'].includes(gateway))return 'expired';
 return null;
}
