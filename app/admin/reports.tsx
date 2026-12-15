'use client';
import {Table} from '../../components/ui/table';
import {Input} from '../../components/ui/input';
import {Button} from '../../components/ui/button';
import {Select} from '../../components/ui/select';
import {Card} from '../../components/ui/card';
import {Skeleton} from '../../components/ui/skeleton';
import {useToast} from '../../components/ui/toast';
import {useState} from 'react';

const TYPES = [
  ['cashflow', 'Arus kas'],
  ['revenue', 'Pendapatan'],
  ['bookings', 'Reservasi'],
  ['payments', 'Pembayaran (DP & lunas)'],
  ['refunds', 'Refund'],
  ['fnb', 'Penjualan F&B'],
  ['occupancy', 'Okupansi room'],
  ['stock', 'Stok menu']
] as const;

type Col = {key: string; label: string};
const COLUMNS: Record<string, Col[]> = {
  cashflow: [{key: 'day', label: 'Tanggal'}, {key: 'income', label: 'Penerimaan'}, {key: 'expense', label: 'Pengeluaran'}],
  revenue: [{key: 'day', label: 'Tanggal'}, {key: 'gross', label: 'Kotor'}, {key: 'refund', label: 'Refund'}, {key: 'net', label: 'Bersih'}],
  bookings: [
    {key: 'day', label: 'Tanggal'}, {key: 'branch_id', label: 'Cabang'}, {key: 'total', label: 'Total'},
    {key: 'pending', label: 'Pending'}, {key: 'confirmed', label: 'Confirmed'}, {key: 'occupied', label: 'Occupied'},
    {key: 'completed', label: 'Selesai'}, {key: 'cancelled', label: 'Batal'}, {key: 'expired', label: 'Kedaluwarsa'}
  ],
  payments: [
    {key: 'day', label: 'Tanggal'}, {key: 'paid_count', label: 'Jml bayar'}, {key: 'paid_amount', label: 'Nilai bayar'},
    {key: 'dp_count', label: 'Jml DP'}, {key: 'dp_amount', label: 'Nilai DP'},
    {key: 'full_count', label: 'Jml lunas'}, {key: 'full_amount', label: 'Nilai lunas'}, {key: 'expired_count', label: 'Kedaluwarsa'}
  ],
  refunds: [{key: 'day', label: 'Tanggal'}, {key: 'count', label: 'Jumlah'}, {key: 'amount', label: 'Nominal'}],
  fnb: [{key: 'day', label: 'Tanggal'}, {key: 'lines', label: 'Baris'}, {key: 'qty', label: 'Qty'}, {key: 'amount', label: 'Nominal'}],
  occupancy: [
    {key: 'day', label: 'Tanggal'}, {key: 'branch_id', label: 'Cabang'},
    {key: 'booked_minutes', label: 'Menit terisi'}, {key: 'capacity_minutes', label: 'Kapasitas'}, {key: 'occupancy_percent', label: 'Okupansi %'}
  ],
  stock: [{key: 'name', label: 'Menu'}, {key: 'price', label: 'Harga'}, {key: 'stock', label: 'Stok'}, {key: 'branch_id', label: 'Cabang'}]
};

const money = (n: number) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const MONEY_KEYS = new Set(['income', 'expense', 'gross', 'refund', 'net', 'paid_amount', 'dp_amount', 'full_amount', 'amount', 'price']);

function cell(type: string, key: string, value: unknown) {
  void type;
  if (value == null) return '—';
  if (MONEY_KEYS.has(key)) return money(Number(value));
  return String(value);
}

export default function Reports() {
  const {toast} = useToast();
  const [type, setType] = useState<string>('cashflow');
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const cols = COLUMNS[type] || [];

  async function load(t = type, from?: string, to?: string) {
    const f = from || (document.querySelector('input[name=from]') as HTMLInputElement)?.value;
    const tt = to || (document.querySelector('input[name=to]') as HTMLInputElement)?.value;
    if (!f || !tt) {
      setError('Pilih periode tanggal');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const r = await fetch(`/api/reports?type=${encodeURIComponent(t)}&from=${f}&to=${tt}`, {cache: 'no-store'});
      const x = await r.json();
      if (!r.ok) throw Error(x.error || 'Laporan gagal');
      setRows(x.rows || []);
      setLoaded(true);
    } catch (e) {
      setRows([]);
      setLoaded(false);
      setError(e instanceof Error ? e.message : 'Laporan gagal');
      toast(e instanceof Error ? e.message : 'Laporan gagal', 'error');
    } finally {
      setLoading(false);
    }
  }

  function downloadCsv() {
    if (!rows.length) return;
    const header = cols.map(c => c.label).join(',');
    const body = rows.map(r => cols.map(c => `"${String(r[c.key] ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + header + '\n' + body], {type: 'text/csv;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('CSV diunduh', 'success');
  }

  const totals = loaded && rows.length && type === 'cashflow'
    ? rows.reduce((n, r) => n + Number(r.income) - Number(r.expense), 0)
    : null;

  return (
    <section aria-labelledby="reports-heading">
      <h3 id="reports-heading">Laporan</h3>
      <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void load(); }}>
        <label>
          Jenis laporan
          <Select value={type} onChange={e => setType(e.target.value)}>
            {TYPES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </Select>
        </label>
        <label>
          Dari
          <Input type="date" name="from" required />
        </label>
        <label>
          Sampai
          <Input type="date" name="to" required />
        </label>
        <Button disabled={loading}>{loading ? 'Memuat…' : 'Tampilkan'}</Button>
        <Button type="button" variant="outline" onClick={downloadCsv} disabled={!rows.length}>Unduh CSV</Button>
      </form>
      <p role="alert">{error}</p>
      {loading && <Skeleton className="mt-4 h-40 w-full" />}
      {!loading && !loaded && !error && <p className="text-gray-400">Pilih periode lalu tekan Tampilkan.</p>}
      {!loading && loaded && !rows.length && <p className="text-gray-400">Tidak ada data pada periode tersebut.</p>}
      {totals !== null && <p>Arus kas tercatat: <b>{money(totals)}</b></p>}
      {!loading && rows.length > 0 && (
        <div className="tablewrap">
          <Table>
            <thead>
              <tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {cols.map(c => <td key={c.key}>{cell(type, c.key, r[c.key])}</td>)}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
      {!loading && rows.length > 0 && type === 'stock' && (
        <Card>
          <small>STOK SAAT INI</small>
          <p>Total baris menu: {rows.length}</p>
        </Card>
      )}
    </section>
  );
}
