'use client';
import {Badge} from '../components/ui/badge';
import {Card} from '../components/ui/card';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';

import {useEffect,useState} from 'react';
export default function BookingStatus({initialId}:{initialId?:string}){
 const [id,setId]=useState(''),[phone,setPhone]=useState(''),[query,setQuery]=useState<{id:string,phone:string}|null>(null),[data,setData]=useState<any>(null),[error,setError]=useState('');
 useEffect(()=>{if(initialId){setId(initialId);setQuery(null);setData(null)}},[initialId]);
 useEffect(()=>{if(!query)return;let active=true;const controller=new AbortController();let running=false;async function refresh(){if(running)return;running=true;try{const r=await fetch('/api/booking?'+new URLSearchParams(query!),{cache:'no-store',signal:controller.signal});const x=await r.json();if(active){if(!r.ok){setData(null);setError(x.error||'Pengecekan gagal')}else{setData(x);setError('')}}}catch{if(active)setError('Koneksi gagal')}finally{running=false}}void refresh();const timer=setInterval(refresh,10000);return()=>{active=false;controller.abort();clearInterval(timer)}},[query]);
 return <section id="status-booking"><form onSubmit={e=>{e.preventDefault();setData(null);setError('');setQuery({id:id.trim(),phone:phone.trim()})}}><h2 className="text-xl font-semibold">Cek status booking</h2><label>Kode booking<Input className="w-full" value={id} onChange={e=>setId(e.target.value)} required/></label><label>Nomor telepon<Input className="w-full" type="tel" value={phone} onChange={e=>setPhone(e.target.value)} required/></label><Button>Cek status</Button><p role="status">{error}</p></form>{data&&<Card aria-live="polite"><p>Status: <Badge status={data.status}/></p><p>Total: Rp{Number(data.total).toLocaleString('id-ID')}</p><p>Dibayar: Rp{Number(data.paid).toLocaleString('id-ID')}</p>{data.status==='pending'&&data.qr&&<img src={data.qr} alt="QRIS pembayaran" width={240}/>}<small>Diperbarui setiap 10 detik</small></Card>}</section>
}
