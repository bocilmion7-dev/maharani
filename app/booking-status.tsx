'use client';
import {Badge} from '../components/ui/badge';
import {Card} from '../components/ui/card';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {Skeleton} from '../components/ui/skeleton';
import {useEffect, useState} from 'react';

const money = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

export default function BookingStatus({initialId}: {initialId?: string}) {
  const [id, setId] = useState('');
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState<{id: string; phone: string} | null>(null);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (initialId) {
      setId(initialId);
      setQuery(null);
      setData(null);
    }
  }, [initialId]);

  useEffect(() => {
    if (!query) return;
    let active = true;
    const controller = new AbortController();
    let running = false;
    async function refresh() {
      if (running) return;
      running = true;
      setChecking(true);
      try {
        const r = await fetch('/api/booking?' + new URLSearchParams(query!), {cache: 'no-store', signal: controller.signal});
        const x = await r.json();
        if (active) {
          if (!r.ok) {
            setData(null);
            setError(x.error || 'Pengecekan gagal. Periksa kode dan nomor telepon.');
          } else {
            setData(x);
            setError('');
          }
        }
      } catch {
        if (active) setError('Koneksi gagal. Coba lagi sebentar.');
      } finally {
        running = false;
        if (active) setChecking(false);
      }
    }
    void refresh();
    const timer = setInterval(refresh, 10000);
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
    };
  }, [query]);

  useEffect(() => {
    if (!data?.expires || data.status !== 'pending') {
      setLeft(0);
      return;
    }
    const tick = () => setLeft(Math.max(0, Math.floor((Date.parse(data.expires) - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [data?.expires, data?.status]);

  return (
    <section id="status-booking" aria-labelledby="status-heading">
      <p className="eyebrow">CEK BOOKING</p>
      <h2 id="status-heading">Status reservasi Anda</h2>
      <p className="section-lead">Masukkan kode booking dan nomor telepon yang digunakan saat reservasi.</p>
      <form
        onSubmit={e => {
          e.preventDefault();
          setData(null);
          setError('');
          setQuery({id: id.trim(), phone: phone.trim()});
        }}
      >
        <label>
          <span>Kode booking</span>
          <Input value={id} onChange={e => setId(e.target.value)} required placeholder="Contoh: a1b2c3d4-…" autoComplete="off" />
        </label>
        <label>
          <span>Nomor telepon</span>
          <Input type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} required placeholder="Nomor saat reservasi" autoComplete="tel" />
        </label>
        <Button disabled={checking}>{checking && !data ? 'Memeriksa…' : 'Cek status'}</Button>
        {error && <p role="alert" className="text-error" style={{margin: 0}}>{error}</p>}
      </form>
      {checking && !data && <Skeleton className="h-32 w-full" />}
      {data && (
        <Card aria-live="polite" style={{marginTop: '1rem'}}>
          <p style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
            Status: <Badge status={data.status} />
          </p>
          <p>Total: <b>{money(Number(data.total))}</b></p>
          <p>Dibayar: <b>{money(Number(data.paid))}</b></p>
          {data.status === 'pending' && left > 0 && (
            <p className="countdown" role="timer">
              Batas pembayaran:{' '}
              <b>
                {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
              </b>
            </p>
          )}
          {data.status === 'pending' && left === 0 && (
            <p className="text-error">Batas pembayaran habis. Reservasi akan dilepas.</p>
          )}
          {data.status === 'pending' && data.qr && (
            <div className="qr-block">
              <img src={data.qr} alt="QRIS pembayaran" width={240} height={240} />
            </div>
          )}
          <small>Diperbarui otomatis setiap 10 detik</small>
        </Card>
      )}
    </section>
  );
}
