export function validBookingStart(start:Date, now=Date.now()):boolean {
 const ms=start.getTime();
 return Number.isFinite(ms)&&ms>=now&&ms%1800000===0;
}
