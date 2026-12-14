// All business hours are WIB; equal opening and closing means 24 hours.
export function withinHours(start: Date, end: Date, open: number, close: number): boolean {
  if (!Number.isFinite(+start) || !Number.isFinite(+end) || +end <= +start) return false;
  if (![open,close].every(v=>Number.isInteger(v)&&v>=0&&v<1440)) return false;
  if(open===close)return true;
  const local=+start+7*3600000;
  const day=Math.floor(local/86400000)*86400000;
  const duration=(close-open+1440)%1440*60000;
  return [day,day-86400000].some(d=>{const a=d+open*60000;return local>=a&&+end+7*3600000<=a+duration});
}
export function minuteOfDay(value:string):number {
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))throw Error('Jam tidak valid');
  const [h,m]=value.split(':').map(Number);return h*60+m;
}
