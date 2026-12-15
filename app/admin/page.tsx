'use client';
import {ConfirmDialog} from '../../components/ui/dialog';
import {DropdownMenu, DropdownMenuItem} from '../../components/ui/dropdown-menu';
import {canAdminAct} from '../../lib/admin-policy';
import {Badge} from '../../components/ui/badge';
import {Alert} from '../../components/ui/alert';
import {Table} from '../../components/ui/table';
import {Card} from '../../components/ui/card';
import {Skeleton} from '../../components/ui/skeleton';
import {Select} from '../../components/ui/select';
import {signIn, signOut} from 'next-auth/react';
import {Button} from '../../components/ui/button';
import {Input} from '../../components/ui/input';
import {useState, useEffect, useMemo} from 'react';
import {useToast} from '../../components/ui/toast';
import Content from './content';
import Timeline from './timeline';
import Reports from './reports';

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const money = (n: number) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const dt = (v: string) => new Date(v).toLocaleString('id-ID', {timeZone: 'Asia/Jakarta'});

const tabsByRole: Record<string, string[]> = {
  superadmin: ['Dashboard', 'Reservasi', 'Kalender', 'Room', 'Kasir', 'Menu', 'Pelanggan', 'Promo', 'Cabang', 'Keuangan', 'Laporan', 'Karyawan', 'Konten', 'Pengaturan', 'Audit'],
  manager: ['Dashboard', 'Reservasi', 'Kalender', 'Room', 'Kasir', 'Menu', 'Pelanggan', 'Promo', 'Cabang', 'Keuangan', 'Laporan', 'Audit'],
  receptionist: ['Dashboard', 'Reservasi', 'Kalender', 'Kasir', 'Pelanggan'],
  cashier: ['Dashboard', 'Reservasi', 'Kalender', 'Kasir'],
  roomstaff: ['Dashboard', 'Kalender', 'Room'],
  fnb: ['Dashboard', 'Kasir', 'Menu']
};

type RowAction = {action: string; booking: string; label: string; needMinutes?: boolean};

export default function Admin() {
  const {toast} = useToast();
  const [data, D] = useState<any>(null);
  const [msg, M] = useState('');
  const [tab, B] = useState('Dashboard');
  const [qr, Q] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [initializing, setInitializing] = useState(true);
  const [pending, setPending] = useState<FormData | null>(null);
  const [rowAction, setRowAction] = useState<RowAction | null>(null);
  const [extendMinutes, setExtendMinutes] = useState('30');
  const [historyPhone, setHistoryPhone] = useState('');
  const [history, setHistory] = useState<any>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [customersPage, setCustomersPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  useEffect(() => {
    void load(true).finally(() => setInitializing(false));
  }, []);

  async function load(silent = false) {
    try {
      const r = await fetch('/api/admin' + (customersPage > 1 ? `?customers_page=${customersPage}` : ''), {cache: 'no-store'});
      if (!r.ok) {
        if (r.status === 401) {
          D(null);
          Q(null);
          B('Dashboard');
        }
        throw Error('Akses gagal');
      }
      const next = await r.json();
      D(next);
      setCustomersPage(next.customersPage || 1);
      B(current => (tabsByRole[next.role] || []).includes(current) ? current : 'Dashboard');
    } catch (e) {
      if (!silent) M(String(e));
    }
  }

  async function loadCustomersPage(page: number) {
    try {
      const r = await fetch('/api/admin?customers_page=' + page, {cache: 'no-store'});
      if (!r.ok) throw Error('Gagal memuat pelanggan');
      const next = await r.json();
      D((prev: any) => ({...prev, ...next}));
      setCustomersPage(next.customersPage || page);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal memuat pelanggan', 'error');
    }
  }

  async function loadHistory(phone: string, page = 1) {
    setHistoryLoading(true);
    try {
      const r = await fetch('/api/admin?history=' + encodeURIComponent(phone) + '&page=' + page, {cache: 'no-store'});
      const x = await r.json();
      if (!r.ok) throw Error(x.error || 'Gagal memuat riwayat');
      setHistory(x);
      setHistoryPhone(phone);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal memuat riwayat', 'error');
    } finally {
      setHistoryLoading(false);
    }
  }

  async function action(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    if (['refund', 'cancel', 'content_image_remove', 'staff_password', 'staff_update'].includes(String(f.get('action')))) {
      setPending(f);
      return;
    }
    await submit(f);
  }

  async function submit(f: FormData) {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch('/api/admin', {method: 'POST', body: f});
      const x = await r.json().catch(() => ({error: r.status === 403 ? 'Akses ditolak' : 'Permintaan gagal'}));
      if (!r.ok) throw Error(x.error || 'Gagal');
      M('');
      toast('Berhasil', 'success');
      if (x.qr) Q(x);
      await load(true);
    } catch (e) {
      const m = e instanceof Error ? e.message : 'Gagal';
      M(m);
      toast(m, 'error');
    } finally {
      setBusy(false);
    }
  }

  function runRowAction() {
    if (!rowAction) return;
    const f = new FormData();
    f.set('action', rowAction.action);
    f.set('booking', rowAction.booking);
    if (rowAction.needMinutes) f.set('minutes', extendMinutes);
    setRowAction(null);
    void submit(f);
  }

  const form = (a: string, children: React.ReactNode) =>
    canAdminAct(data?.role, a) ? (
      <form onSubmit={action}>
        <input type="hidden" name="action" value={a} />
        {children}
        <Button disabled={busy}>{busy ? 'Memproses…' : 'Simpan'}</Button>
      </form>
    ) : null;

  const field = (n: string, label: string, type = 'text') => (
    <Input name={n} placeholder={label} aria-label={label} type={type} required />
  );

  const branchesSelect = () => (
    <Select name="branch" required>
      {data.branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
    </Select>
  );

  const roomsSelect = () => (
    <Select name="room">
      {data.rooms.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
    </Select>
  );

  const bookingSelect = (actionName: string) => (
    <Select name="booking" required>
      <option value="">Pilih reservasi</option>
      {data.bookings
        .filter((b: any) => (
          actionName === 'checkin' || actionName === 'cancel' ? b.status === 'confirmed'
            : actionName === 'checkout' ? b.status === 'occupied'
              : ['checkout', 'item'].includes(actionName) ? b.status === 'occupied'
                : ['confirmed', 'occupied'].includes(b.status)
        ))
        .map((b: any) => (
          <option key={b.id} value={b.id}>{b.customer} / {b.room} / {b.status}</option>
        ))}
    </Select>
  );

  const todayBookings = useMemo(() => {
    if (!data) return [];
    const now = new Date();
    const start = Date.parse(new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString());
    return data.bookings.filter((b: any) => Date.parse(b.starts) < start + 86400000 && Date.parse(b.ends) > start);
  }, [data]);

  const filteredBookings = useMemo(() => {
    if (!data) return [];
    return data.bookings.filter((b: any) =>
      (!status || b.status === status) &&
      `${b.customer} ${b.room} ${b.id}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search, status]);

  if (initializing) {
    return (
      <div className="admin-login" id="main-content">
        <div className="admin-login-card">
          <p className="eyebrow">Maharani CMS</p>
          <h1>Memeriksa sesi…</h1>
          <div className="mt-4 grid gap-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="admin-login" id="main-content">
        <div className="admin-login-card">
          <p className="eyebrow">Maharani CMS</p>
          <h1>Masuk panel admin</h1>
          <p className="lede">Operasional reservasi, kasir, dan konten website.</p>
          {msg && <Alert className="mb-2" role="alert">{msg}</Alert>}
          <form onSubmit={async e => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            const f = new FormData(e.currentTarget);
            try {
              const x = await signIn('credentials', {username: String(f.get('username')), password: String(f.get('password')), redirect: false});
              if (!x || x.error) throw Error('Login gagal');
              await load();
              M('');
            } catch (err) {
              M(err instanceof Error ? err.message : 'Login gagal');
            } finally {
              setBusy(false);
            }
          }}>
            <label>
              Username
              <Input name="username" autoComplete="username" required />
            </label>
            <label>
              Password
              <Input name="password" type="password" autoComplete="current-password" required />
            </label>
            <Button disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</Button>
          </form>
          <a className="admin-login-back" href="/">← Kembali ke website</a>
        </div>
      </div>
    );
  }

  const privileged = ['superadmin', 'manager'].includes(data.role);
  const navItems = tabsByRole[data.role] || [];

  async function logout() {
    try {
      await signOut({redirect: false});
    } catch {
      M('Logout gagal');
      return;
    }
    D(null);
    B('Dashboard');
    Q(null);
    M('');
    setDrawerOpen(false);
  }

  return (
    <div className="admin-app">
      <header className="admin-topbar">
        <button
          type="button"
          className="admin-menu-btn"
          aria-label={drawerOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={drawerOpen}
          aria-controls="admin-drawer"
          onClick={() => setDrawerOpen(o => !o)}
        >
          ☰
        </button>
        <b className="admin-topbar-brand">Maharani CMS</b>
        <span className="admin-topbar-role">{data.role}</span>
      </header>

      <div
        id="admin-drawer"
        className={drawerOpen ? 'admin-drawer is-open' : 'admin-drawer'}
        role="navigation"
        aria-label="Menu CMS"
      >
        <div className="admin-drawer-head">
          <span className="admin-brand">
            <img src="/images/logo.svg" alt="" width={36} height={36} />
            Maharani CMS
          </span>
          <button type="button" className="admin-drawer-close" aria-label="Tutup menu" onClick={() => setDrawerOpen(false)}>
            ×
          </button>
        </div>
        <nav className="admin-nav" aria-label="Modul admin">
          <p className="admin-nav-label">Operasional</p>
          {navItems.filter(x => ['Dashboard', 'Reservasi', 'Kalender', 'Room', 'Kasir'].includes(x)).map(item => (
            <button
              type="button"
              key={item}
              className="admin-nav-item"
              aria-current={tab === item ? 'page' : undefined}
              onClick={() => { B(item); setDrawerOpen(false); }}
            >
              {item}
            </button>
          ))}
          <p className="admin-nav-label">Bisnis</p>
          {navItems.filter(x => ['Menu', 'Pelanggan', 'Promo', 'Cabang', 'Keuangan', 'Laporan', 'Karyawan'].includes(x)).map(item => (
            <button
              type="button"
              key={item}
              className="admin-nav-item"
              aria-current={tab === item ? 'page' : undefined}
              onClick={() => { B(item); setDrawerOpen(false); }}
            >
              {item}
            </button>
          ))}
          <p className="admin-nav-label">Website</p>
          {navItems.filter(x => ['Konten', 'Pengaturan', 'Audit'].includes(x)).map(item => (
            <button
              type="button"
              key={item}
              className="admin-nav-item"
              aria-current={tab === item ? 'page' : undefined}
              onClick={() => { B(item); setDrawerOpen(false); }}
            >
              {item}
            </button>
          ))}
        </nav>
        <div className="admin-drawer-foot">
          <span className="admin-role-chip">{data.role}</span>
          <a href="/">Website publik</a>
          <Button type="button" variant="outline" onClick={() => { void load(); setDrawerOpen(false); }}>Refresh</Button>
          <Button type="button" variant="outline" onClick={() => void logout()}>Keluar</Button>
        </div>
      </div>
      {drawerOpen && (
        <button type="button" className="admin-scrim" aria-label="Tutup menu navigasi" onClick={() => setDrawerOpen(false)} />
      )}

      <main id="main-content" className="admin-main">
        <ConfirmDialog
          open={!!pending}
          onOpenChange={open => { if (!open) setPending(null); }}
          title="Konfirmasi tindakan"
          description="Perubahan ini akan diterapkan pada data operasional. Pastikan informasi sudah benar."
          busy={busy}
          onConfirm={() => {
            const f = pending;
            setPending(null);
            if (f) void submit(f);
          }}
        />
        <ConfirmDialog
          open={!!rowAction}
          onOpenChange={open => { if (!open) setRowAction(null); }}
          title={rowAction?.label || 'Konfirmasi'}
          description={rowAction?.needMinutes ? 'Masukkan tambahan durasi (kelipatan 30 menit, maksimal 360).' : 'Terapkan tindakan ini pada reservasi terpilih?'}
          confirmLabel="Terapkan"
          busy={busy}
          onConfirm={runRowAction}
        >
          {rowAction?.needMinutes && (
            <label className="block">
              Tambahan menit
              <Input type="number" min={30} max={360} step={30} value={extendMinutes} onChange={e => setExtendMinutes(e.target.value)} required />
            </label>
          )}
        </ConfirmDialog>

        <header className="admin-page-head">
          <div>
            <p className="eyebrow">PANEL OPERASIONAL</p>
            <h1>{tab}</h1>
          </div>
          <Button type="button" variant="outline" onClick={() => load()}>Refresh data</Button>
        </header>
        {msg && <Alert className="my-3" aria-live="polite">{msg}</Alert>}

        <div className="admin-content">
          {qr && (
            <Card>
              <h3>QRIS {money(qr.amount)}</h3>
              {qr.warning && <Alert className="mb-2">{qr.warning}</Alert>}
              <img width="240" src={qr.qr} alt="QRIS pelunasan" />
              <Button onClick={() => Q(null)}>Tutup</Button>
            </Card>
          )}

            {tab === 'Dashboard' && (
              <section className="auto-grid" aria-label="Ringkasan">
                <Card className="stat-card">
                  <span className="stat-label">Room aktif</span>
                  <span className="stat-value">{data.rooms.filter((r: any) => r.active).length}/{data.rooms.length}</span>
                </Card>
                <Card className="stat-card">
                  <span className="stat-label">Reservasi hari ini</span>
                  <span className="stat-value">{todayBookings.length}</span>
                </Card>
                <Card className="stat-card">
                  <span className="stat-label">Total reservasi (500 terakhir)</span>
                  <span className="stat-value">{data.bookings.length}</span>
                </Card>
                <Card className="stat-card">
                  <span className="stat-label">Pembayaran tercatat</span>
                  <span className="stat-value">{money(data.bookings.reduce((s: number, b: any) => s + b.paid, 0))}</span>
                </Card>
                {privileged && (
                  <Card className="stat-card">
                    <span className="stat-label">Pelanggan terdaftar</span>
                    <span className="stat-value">{data.customersTotal ?? data.customers?.length ?? 0}</span>
                  </Card>
                )}
                <Card className="stat-card">
                  <span className="stat-label">Menu aktif</span>
                  <span className="stat-value">{data.menu.length}</span>
                </Card>
              </section>
            )}

            {tab === 'Kalender' && <Timeline rooms={data.rooms} bookings={data.bookings} />}

            {tab === 'Reservasi' && (
              <>
                {['superadmin', 'manager', 'receptionist', 'cashier'].includes(data.role) && form('walkin', (
                  <>
                    {roomsSelect()}
                    {field('name', 'Nama')}
                    {field('phone', 'Telepon')}
                    {field('minutes', 'Durasi menit', 'number')}
                  </>
                ))}
                <div className="filters">
                  <Input aria-label="Cari reservasi" placeholder="Cari pelanggan atau room" value={search} onChange={e => setSearch(e.target.value)} />
                  <Select aria-label="Filter status" value={status} onChange={e => setStatus(e.target.value)}>
                    <option value="">Semua status</option>
                    {['pending', 'confirmed', 'occupied', 'completed', 'cancelled', 'expired'].map(x => <option key={x} value={x}>{x}</option>)}
                  </Select>
                </div>
                <p role="status">{filteredBookings.length} reservasi ditampilkan</p>
                <div className="tablewrap">
                  <Table>
                    <thead>
                      <tr>
                        {['Room', 'Pelanggan', 'Mulai', 'Selesai', 'Status', 'Total', 'Dibayar', 'Aksi'].map(x => <th key={x}>{x}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((b: any) => {
                        const actions: {a: string; label: string; needMinutes?: boolean}[] = [];
                        if (canAdminAct(data.role, 'checkin') && b.status === 'confirmed') actions.push({a: 'checkin', label: 'Check-in'});
                        if (canAdminAct(data.role, 'checkout') && b.status === 'occupied') actions.push({a: 'checkout', label: 'Check-out'});
                        if (canAdminAct(data.role, 'extend') && ['confirmed', 'occupied'].includes(b.status)) actions.push({a: 'extend', label: 'Perpanjang', needMinutes: true});
                        if (canAdminAct(data.role, 'balance') && ['confirmed', 'occupied'].includes(b.status)) actions.push({a: 'balance', label: 'Tagih sisa'});
                        if (canAdminAct(data.role, 'cancel') && b.status === 'confirmed') actions.push({a: 'cancel', label: 'Batalkan'});
                        return (
                          <tr key={b.id}>
                            <td>{b.room}</td>
                            <td>{b.customer}</td>
                            <td>{dt(b.starts)}</td>
                            <td>{dt(b.ends)}</td>
                            <td><Badge status={b.status} /></td>
                            <td>{money(b.total)}</td>
                            <td>{money(b.paid)}</td>
                            <td>
                              {actions.length ? (
                                <DropdownMenu label={'Aksi ' + b.customer} trigger={<Button type="button" variant="outline" size="sm">Aksi</Button>}>
                                  {actions.map(act => (
                                    <DropdownMenuItem key={act.a} onSelect={() => setRowAction({action: act.a, booking: b.id, label: act.label + ' — ' + b.customer, needMinutes: act.needMinutes})}>
                                      {act.label}
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenu>
                              ) : <span className="text-gray-500">—</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
              </>
            )}

            {tab === 'Room' && (
              <>
                <section className="auto-grid">
                  {data.rooms.map((r: any) => (
                    <Card key={r.id}>
                      {r.image && <img src={r.image} alt={r.name} />}
                      <h3>{r.name}</h3>
                      <p>{r.capacity} orang · {money(r.rate)}/jam{r.weekend_rate ? ` · weekend ${money(r.weekend_rate)}` : ''}</p>
                      <p>
                        <Badge status={r.state === 'available' ? 'completed' : r.state === 'cleaning' ? 'pending' : 'expired'}>{r.state}</Badge>
                        {' '}
                        <Badge status={r.active ? 'confirmed' : 'cancelled'}>{r.active ? 'aktif' : 'nonaktif'}</Badge>
                      </p>
                      {canAdminAct(data.role, 'room_active') && (
                        <form onSubmit={action}>
                          <input type="hidden" name="action" value="room_active" />
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="active" value={String(!r.active)} />
                          <Button type="submit" variant={r.active ? 'outline' : 'default'} disabled={busy}>
                            {r.active ? 'Nonaktifkan' : 'Aktifkan'}
                          </Button>
                        </form>
                      )}
                    </Card>
                  ))}
                </section>
                {data.role === 'superadmin' && form('room', (
                  <>
                    <Input name="id" placeholder="ID room (kosong untuk baru)" aria-label="ID room" />
                    {field('name', 'Nama room')}
                    {field('capacity', 'Kapasitas', 'number')}
                    {field('rate', 'Tarif weekday', 'number')}
                    {field('weekend', 'Tarif weekend', 'number')}
                    {branchesSelect()}
                    <label className="text-sm">Gambar<input type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label>
                  </>
                ))}
                {form('state', (
                  <>
                    {roomsSelect()}
                    <Select name="state" aria-label="Status room">
                      <option>available</option>
                      <option>cleaning</option>
                      <option>maintenance</option>
                    </Select>
                  </>
                ))}
              </>
            )}

            {tab === 'Kasir' && (
              <section className="auto-grid">
                {data.role !== 'fnb' && (
                  <div>
                    <h3>Walk-in</h3>
                    {form('walkin', (
                      <>
                        {roomsSelect()}
                        {field('name', 'Nama pelanggan')}
                        {field('phone', 'Nomor telepon', 'tel')}
                        {field('minutes', 'Durasi menit', 'number')}
                      </>
                    ))}
                  </div>
                )}
                {(data.role === 'fnb' ? ['item']
                  : ['superadmin', 'manager'].includes(data.role)
                    ? ['checkin', 'checkout', 'extend', 'balance', 'cancel', 'item']
                    : ['checkin', 'checkout', 'extend', 'balance', 'item']
                ).map(a => (
                  <div key={a}>
                    <h3>{a}</h3>
                    {form(a, (
                      <>
                        {bookingSelect(a)}
                        {a === 'extend' && field('minutes', 'Tambahan menit', 'number')}
                        {a === 'item' && (
                          <>
                            <Select name="item" aria-label="Menu">
                              {data.menu.map((m: any) => <option key={m.id} value={m.id}>{m.name} (stok {m.stock})</option>)}
                            </Select>
                            {field('qty', 'Jumlah', 'number')}
                          </>
                        )}
                      </>
                    ))}
                  </div>
                ))}
              </section>
            )}

            {tab === 'Menu' && (
              <>
                {['superadmin', 'manager'].includes(data.role) && form('menu', (
                  <>
                    {field('name', 'Nama menu')}
                    {field('price', 'Harga', 'number')}
                    {field('stock', 'Stok', 'number')}
                    {branchesSelect()}
                  </>
                ))}
                <div className="auto-grid">
                  {data.menu.map((m: any) => (
                    <Card key={m.id}>
                      <h3>{m.name}</h3>
                      <p>{money(m.price)} · stok {m.stock}</p>
                      {['superadmin', 'manager'].includes(data.role) && (
                        <form onSubmit={action}>
                          <input type="hidden" name="action" value="menu_update" />
                          <input type="hidden" name="id" value={m.id} />
                          <Input name="name" aria-label="Nama menu" defaultValue={m.name} required />
                          <Input name="price" aria-label="Harga" type="number" min="1" defaultValue={m.price} required />
                          <Input name="stock" aria-label="Stok" type="number" min="0" defaultValue={m.stock} required />
                          <Button disabled={busy}>{busy ? 'Memproses…' : 'Simpan menu'}</Button>
                        </form>
                      )}
                    </Card>
                  ))}
                </div>
              </>
            )}

            {tab === 'Pelanggan' && (
              <div>
                <div className="tablewrap">
                  <Table>
                    <thead>
                      <tr><th>Pelanggan</th><th>Telepon</th><th>Reservasi</th><th>Riwayat</th></tr>
                    </thead>
                    <tbody>
                      {(data.customers || []).map((c: any) => (
                        <tr key={c.key}>
                          <td>{c.name}</td>
                          <td>{c.phone || 'Tidak valid'}</td>
                          <td>{c.count}</td>
                          <td>
                            {c.phone ? (
                              <Button type="button" variant="outline" size="sm" onClick={() => void loadHistory(c.phone)} disabled={historyLoading}>
                                Lihat riwayat
                              </Button>
                            ) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => void loadCustomersPage(Math.max(1, customersPage - 1))} disabled={customersPage <= 1}>Sebelumnya</Button>
                  <span className="text-sm">Halaman {data.customersPage || 1} / {data.customersTotalPages || 1}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => void loadCustomersPage(customersPage + 1)} disabled={customersPage >= (data.customersTotalPages || 1)}>Berikutnya</Button>
                </div>
                <p className="mt-2 text-sm text-gray-400">
                  Identitas berdasarkan nomor telepon normalisasi. Total {data.customersTotal ?? 0} kelompok dari 5.000 reservasi terbaru. Nomor tidak valid tidak digabung.
                </p>

                {history && (
                  <Card className="mt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3>Riwayat {history.phone}</h3>
                      <Button type="button" variant="outline" size="sm" onClick={() => setHistory(null)}>Tutup</Button>
                    </div>
                    {historyLoading && <Skeleton className="mt-3 h-24 w-full" />}
                    {!historyLoading && (
                      <>
                        <p className="text-sm text-gray-400">{history.total} reservasi · halaman {history.page}/{history.totalPages}</p>
                        <div className="tablewrap">
                          <Table>
                            <thead>
                              <tr><th>Room</th><th>Mulai</th><th>Status</th><th>Total</th><th>Dibayar</th></tr>
                            </thead>
                            <tbody>
                              {history.bookings.map((b: any) => (
                                <tr key={b.id}>
                                  <td>{b.room}</td>
                                  <td>{dt(b.starts)}</td>
                                  <td><Badge status={b.status} /></td>
                                  <td>{money(b.total)}</td>
                                  <td>{money(b.paid)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <Button type="button" variant="outline" size="sm" disabled={history.page <= 1 || historyLoading} onClick={() => void loadHistory(history.phone, history.page - 1)}>Sebelumnya</Button>
                          <Button type="button" variant="outline" size="sm" disabled={history.page >= history.totalPages || historyLoading} onClick={() => void loadHistory(history.phone, history.page + 1)}>Berikutnya</Button>
                        </div>
                      </>
                    )}
                  </Card>
                )}
              </div>
            )}

            {tab === 'Promo' && (
              <>
                {data.role === 'superadmin' && form('promo', (
                  <>
                    {field('code', 'Kode promo')}
                    {field('percent', 'Diskon persen', 'number')}
                  </>
                ))}
                <div className="auto-grid">
                  {data.promos.map((p: any) => (
                    <Card key={p.code}>
                      <h3>{p.code}</h3>
                      <p>{p.percent}% · {p.active ? 'Aktif' : 'Nonaktif'}</p>
                      {data.role === 'superadmin' && (
                        <form onSubmit={action}>
                          <input type="hidden" name="action" value="promo_toggle" />
                          <input type="hidden" name="code" value={p.code} />
                          <Select name="active" defaultValue={String(p.active)} aria-label="Status promo">
                            <option value="true">Aktif</option>
                            <option value="false">Nonaktif</option>
                          </Select>
                          <Button disabled={busy}>{busy ? 'Memproses…' : 'Simpan'}</Button>
                        </form>
                      )}
                    </Card>
                  ))}
                </div>
              </>
            )}

            {tab === 'Cabang' && (
              <>
                {data.role === 'superadmin' && form('branch', (
                  <>
                    {field('name', 'Nama cabang')}
                    {field('address', 'Alamat')}
                  </>
                ))}
                <div className="auto-grid">
                  {data.branches.map((b: any) => (
                    <Card key={b.id}>
                      <h3>{b.name}</h3>
                      <p>{b.address}</p>
                      <p className="text-sm text-gray-400">Operasional {clock(b.opens_min)}–{clock(b.closes_min)}{b.opens_min === b.closes_min ? ' (24 jam)' : ''} WIB</p>
                      {data.role === 'superadmin' && (
                        <form onSubmit={action}>
                          <input type="hidden" name="action" value="branch_update" />
                          <input type="hidden" name="id" value={b.id} />
                          <Input name="name" aria-label="Nama cabang" defaultValue={b.name} required />
                          <Input name="address" aria-label="Alamat" defaultValue={b.address} />
                          <Button disabled={busy}>{busy ? 'Memproses…' : 'Simpan'}</Button>
                        </form>
                      )}
                      {data.role === 'superadmin' && (
                        <form onSubmit={action}>
                          <input type="hidden" name="action" value="branch_hours" />
                          <input type="hidden" name="branch" value={b.id} />
                          <label>Buka <Input type="time" name="opens" required defaultValue={clock(b.opens_min)} /></label>
                          <label>Tutup <Input type="time" name="closes" required defaultValue={clock(b.closes_min)} /></label>
                          <small>Jam sama = 24 jam (WIB)</small>
                          <Button disabled={busy}>{busy ? 'Memproses…' : 'Simpan jam'}</Button>
                        </form>
                      )}
                    </Card>
                  ))}
                </div>
              </>
            )}

            {tab === 'Keuangan' && (
              <>
                {form('expense', (
                  <>
                    {field('name', 'Pengeluaran')}
                    {field('amount', 'Nominal', 'number')}
                    {branchesSelect()}
                  </>
                ))}
                <h3>Pembayaran</h3>
                <div className="auto-grid">
                  {data.payments.map((p: any) => (
                    <Card key={p.id}>
                      <p className="break-all text-sm">{p.id}</p>
                      <p>{money(p.amount)} · {p.status}{p.refund_status ? ` · refund ${p.refund_status}` : ''}</p>
                      {p.status === 'paid' && form('refund', (
                        <>
                          <input type="hidden" name="payment" value={p.id} />
                          {field('reason', 'Alasan refund penuh')}
                        </>
                      ))}
                    </Card>
                  ))}
                </div>
                <h3>Insiden pembayaran</h3>
                <div className="auto-grid">
                  {data.incidents.map((i: any) => (
                    <Card key={i.payment_id}>
                      <p className="break-all text-sm">{i.payment_id}</p>
                      <p>{money(i.amount)} · {i.reason}</p>
                      <p className="text-xs text-gray-400">{dt(i.created)}</p>
                    </Card>
                  ))}
                </div>
                <h3>Pengeluaran</h3>
                <div className="auto-grid">
                  {data.expenses.map((p: any) => (
                    <Card key={p.id}>
                      <p>{p.description} · {money(p.amount)}</p>
                      <p className="text-xs text-gray-400">{dt(p.created)}</p>
                    </Card>
                  ))}
                </div>
              </>
            )}

            {tab === 'Laporan' && <Reports />}

            {tab === 'Karyawan' && (
              <>
                {form('staff', (
                  <>
                    {field('name', 'Username')}
                    {field('password', 'Password minimal 12 karakter', 'password')}
                    {branchesSelect()}
                    <Select name="role" aria-label="Role">
                      {['manager', 'receptionist', 'cashier', 'roomstaff', 'fnb'].map(x => <option key={x}>{x}</option>)}
                    </Select>
                  </>
                ))}
                <div className="auto-grid">
                  {data.staff.map((s: any) => (
                    <Card key={s.id}>
                      <h3>{s.username}</h3>
                      <p>{s.role} · {data.branches.find((b: any) => b.id === s.branch_id)?.name} · {s.active ? 'aktif' : 'nonaktif'}</p>
                      <form onSubmit={action}>
                        <input type="hidden" name="action" value="staff_update" />
                        <input type="hidden" name="id" value={s.id} />
                        <Select name="branch" defaultValue={s.branch_id} aria-label="Cabang karyawan">
                          {data.branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </Select>
                        <Select name="role" defaultValue={s.role} aria-label="Role karyawan">
                          {['manager', 'receptionist', 'cashier', 'roomstaff', 'fnb'].map(x => <option key={x}>{x}</option>)}
                        </Select>
                        <Select name="active" defaultValue={String(s.active)} aria-label="Status karyawan">
                          <option value="true">Aktif</option>
                          <option value="false">Nonaktif</option>
                        </Select>
                        <Button disabled={busy}>{busy ? 'Memproses…' : 'Simpan'}</Button>
                      </form>
                      <form onSubmit={action}>
                        <input type="hidden" name="action" value="staff_password" />
                        <input type="hidden" name="id" value={s.id} />
                        <label>
                          Password baru
                          <Input name="password" type="password" minLength={12} maxLength={256} required autoComplete="new-password" />
                        </label>
                        <Button variant="outline" disabled={busy}>{busy ? 'Memproses…' : 'Ganti password'}</Button>
                      </form>
                    </Card>
                  ))}
                </div>
              </>
            )}

            {tab === 'Konten' && (
              <Content
                key={JSON.stringify(data.settings.filter((s: any) => s.key !== 'dp_percent'))}
                settings={data.settings}
                onAction={action}
                busy={busy}
              />
            )}

            {tab === 'Pengaturan' && (
              <section className="auto-grid">
                <Card>
                  <h3>DP reservasi</h3>
                  <form onSubmit={action}>
                    <input type="hidden" name="action" value="setting" />
                    <input type="hidden" name="key" value="dp_percent" />
                    <label>
                      Persentase DP (%)
                      <Input name="value" type="number" min={1} max={100} defaultValue={(data.settings.find((s: any) => s.key === 'dp_percent')?.value) || 50} required />
                    </label>
                    <Button disabled={busy}>{busy ? 'Memproses…' : 'Simpan DP'}</Button>
                  </form>
                </Card>
                <Card>
                  <h3>Informasi sistem</h3>
                  <ul className="grid gap-1 text-sm text-gray-300">
                    <li>Role aktif: {data.role}</li>
                    <li>Jumlah room: {data.rooms.length}</li>
                    <li>Jumlah cabang: {data.branches.length}</li>
                    <li>Sesi memakai Auth.js dengan pencabutan server-side.</li>
                    <li>Zona waktu laporan: Asia/Jakarta (WIB).</li>
                  </ul>
                </Card>
              </section>
            )}

            {tab === 'Audit' && (
              <div className="auto-grid">
                {data.audit.map((a: any) => (
                  <Card key={a.id}>
                    <p className="text-sm">{a.action}</p>
                    <p className="text-xs text-gray-400">{dt(a.created)}</p>
                  </Card>
                ))}
              </div>
            )}
        </div>
      </main>
    </div>
  );
}
