import {db} from './db';
import {midtrans} from './services';
export async function requestRefund(id:string,reason:string,branch:number|null){
 const s=db();
 const refund=await s.begin(async t=>{
  const [ref]=await t`select p.booking_id from payments p join bookings b on b.id=p.booking_id join rooms r on r.id=b.room_id where p.id=${id} and (${branch}::int is null or r.branch_id=${branch})`;
  if(!ref)throw Error('Pembayaran tidak ditemukan');
  const [b]=await t`select status from bookings where id=${ref.booking_id} for update`;
  const [p]=await t`select * from payments where id=${id} for update`;
  const [existing]=await t`select * from refunds where payment_id=${id}`;
  if(existing)return existing;
  if(!p||!b||p.status!=='paid'||!['confirmed','cancelled','expired'].includes(b.status))throw Error('Pembayaran tidak memenuhi syarat refund');
  const [pending]=await t`select id from payments where booking_id=${ref.booking_id} and status='pending'`;
  if(pending)throw Error('Masih ada pembayaran pending');
  const [row]=await t`insert into refunds(payment_id,refund_key,amount,reason,status) values(${id},${crypto.randomUUID()},${p.amount},${reason},'pending') returning *`;
  await t`update bookings set status='cancelled' where id=${ref.booking_id} and status='confirmed'`;
  return row;
 });
 if(refund.status==='confirmed')return;
 const status=await midtrans('/v2/'+encodeURIComponent(id)+'/status');
 if(status.order_id!==id||status.payment_type!=='qris'||Number(status.gross_amount)!==refund.amount)throw Error('Identitas transaksi tidak cocok');
 if(status.transaction_status!=='refund'&&refund.status==='pending'){
  await midtrans('/v2/'+encodeURIComponent(id)+'/refund',{refund_key:refund.refund_key,amount:refund.amount,reason:refund.reason});
  await s`update refunds set status='submitted' where payment_id=${id} and status='pending'`;
 }
 await reconcileRefund(id);
}
export async function reconcileRefund(id:string){
 const status=await midtrans('/v2/'+encodeURIComponent(id)+'/status');
 if(status.order_id!==id||status.payment_type!=='qris'||status.transaction_status!=='refund')return;
 await db().begin(async t=>{
  const [r]=await t`select * from refunds where payment_id=${id} for update`;
  if(!r||Number(status.gross_amount)!==r.amount)return;
  await t`update refunds set status='confirmed',confirmed_at=now() where payment_id=${id} and status<>'confirmed'`;
  await t`update payments set status='refunded' where id=${id} and status='paid'`;
 });
}
