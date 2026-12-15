'use client';
import {Alert} from '../components/ui/alert';
import {Card} from '../components/ui/card';
import {Select} from '../components/ui/select';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {RadioGroup, RadioGroupItem} from '../components/ui/radio-group';
import {Skeleton} from '../components/ui/skeleton';
import {useToast} from '../components/ui/toast';
import BookingStatus from './booking-status';
import {useEffect, useMemo, useState} from 'react';

type Room = {id: number; name: string; capacity: number; rate: number; weekend_rate: number | null; image: string | null; branch_id: number; branch?: string};
type Branch = {id: number; name: string; address: string; opens_min: number; closes_min: number};
type Quote = {total: number; dpPercent: number; dpAmount: number; fullAmount: number};

const money = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function useCountdown(expires?: string) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!expires) { setLeft(0); return; }
    const tick = () => setLeft(Math.max(0, Math.floor((Date.parse(expires) - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expires]);
  return left;
}

function parseFaq(text: string): {q: string; a: string}[] {
  const lines = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const items: {q: string; a: string}[] = [];
  for (const line of lines) {
    if (line.endsWith('?') || /^[Q?]\.?\s*/i.test(line)) {
      items.push({q: line, a: ''});
    } else if (items.length) {
      items[items.length - 1].a = items[items.length - 1].a ? items[items.length - 1].a + '\n' + line : line;
    } else {
      items.push({q: line, a: ''});
    }
  }
  return items;
}

function FaqList({text}: {text: string}) {
  const items = useMemo(() => parseFaq(text), [text]);
  if (!items.length) return null;
  return (
    <div className="faq-list">
      {items.map((item, i) => (
        <details key={i} className="faq-item">
          <summary>{item.q}</summary>
          {item.a && <p>{item.a}</p>}
        </details>
      ))}
    </div>
  );
}

export default function Home() {
  const {toast} = useToast();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [start, setStart] = useState('');
  const [minutes, setMinutes] = useState('60');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBranch] = useState('');
  const [capacity, setCapacity] = useState('1');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState('');
  const [payFull, setPayFull] = useState(false);
  const [promo, setPromo] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const countdown = useCountdown(result?.expires);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const date = new Date(start + '+07:00');
    const q = start && Number.isFinite(+date) ? '?start=' + encodeURIComponent(date.toISOString()) + '&minutes=' + minutes : '';
    fetch('/api/public' + q, {signal: controller.signal, cache: 'no-store'})
      .then(r => r.json())
      .then(x => {
        if (controller.signal.aborted) return;
        if (x.rooms) {
          setRooms(x.rooms);
          setSettings(x.settings || {});
          setBranches(x.branches || []);
          setError('');
        } else {
          setRooms([]);
          setError(x.error || 'Gagal memuat data');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRooms([]);
          setError('Koneksi gagal. Periksa jaringan Anda.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [start, minutes, reloadKey]);

  useEffect(() => {
    if (!selected || !start) {
      setQuote(null);
      setQuoteError('');
      return;
    }
    const controller = new AbortController();
    setQuoteLoading(true);
    const date = new Date(start + '+07:00');
    if (!Number.isFinite(+date)) {
      setQuoteLoading(false);
      return;
    }
    const params = new URLSearchParams({quote: '1', room: selected, start: date.toISOString(), minutes});
    if (promo.trim()) params.set('promo', promo.trim());
    const t = setTimeout(() => {
      fetch('/api/public?' + params, {signal: controller.signal, cache: 'no-store'})
        .then(r => r.json())
        .then(x => {
          if (controller.signal.aborted) return;
          if (x.error) {
            setQuote(null);
            setQuoteError(x.error);
          } else {
            setQuote(x);
            setQuoteError('');
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setQuote(null);
            setQuoteError('Gagal memuat harga. Coba lagi.');
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setQuoteLoading(false);
        });
    }, 350);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [selected, start, minutes, promo]);

  const visible = rooms.filter(r => (!branch || String(r.branch_id) === branch) && r.capacity >= Number(capacity || 1));
  const selectedRoom = visible.find(r => String(r.id) === selected);
  const amountDue = quote ? (payFull ? quote.fullAmount : quote.dpAmount) : 0;
  const bannerSrc = settings.banner || '/images/hero-banner.jpg';
  const cafeSrc = settings.cafe_image || '/images/cafe-lounge.jpg';
  const gallery = (['gallery_1', 'gallery_2', 'gallery_3'] as const)
    .map((k, i) => settings[k] || [`/images/gallery-1.jpg`, `/images/gallery-2.jpg`, `/images/gallery-3.jpg`][i])
    .filter(Boolean) as string[];

  function resetFilters() {
    setBranch('');
    setCapacity('1');
    setMinutes('60');
  }

  async function submitBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setBookingError('');
    setResult(null);
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          room: Number(f.get('room')),
          capacity: Number(capacity),
          name: f.get('name'),
          phone: f.get('phone'),
          start: new Date(String(f.get('start')) + '+07:00').toISOString(),
          minutes: Number(f.get('minutes')),
          promo: String(f.get('promo') || ''),
          full: payFull
        })
      });
      const payload = await response.json();
      if (!response.ok || payload.error) throw Error(payload.error || 'Reservasi gagal');
      setResult(payload);
      toast('Reservasi dibuat. Selesaikan pembayaran tepat waktu.', 'success');
      document.getElementById('reservation-result')?.scrollIntoView({behavior: 'smooth', block: 'center'});
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Koneksi gagal';
      setBookingError(msg);
      toast(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  const faqText = settings.faq || '';
  const faqItems = parseFaq(faqText);

  return (
    <div className="public-site">
      <nav aria-label="Navigasi utama" className="site-nav">
        <a className="brand" href="#">
          {settings.logo && <img className="brand-logo" src={settings.logo} alt="" width={40} height={40} />}
          <span>{settings.title || 'Maharani Karaoke'}</span>
        </a>
        <div className="nav-links">
          <a href="#booking">Room</a>
          <a href="#suasana">Suasana</a>
          <a href="#reservation">Reservasi</a>
          <a href="#status-booking">Cek booking</a>
          <a href="#faq">FAQ</a>
        </div>
        <a className="button nav-cta" href="#reservation">{settings.cta || 'Pesan sekarang'}</a>
      </nav>

      <header
        className="hero"
        style={{backgroundImage: `linear-gradient(105deg, rgba(247,244,239,0.96) 0%, rgba(247,244,239,0.82) 42%, rgba(247,244,239,0.35) 100%), url(${bannerSrc})`}}
      >
        <div className="hero-inner">
          <p className="eyebrow">PRIVATE ROOMS · YOUR STAGE</p>
          <h1>{settings.headline || 'Nyanyikan malam Anda.'}</h1>
          <p className="hero-lead">{settings.subtitle || 'Temukan ruang favorit dan reservasi langsung.'}</p>
          <div className="hero-actions">
            <a className="button button-lg" href="#reservation">{settings.cta || 'Pesan sekarang'}</a>
            <a className="button button-ghost button-lg" href="#booking">Lihat room</a>
          </div>
        </div>
        <a className="hero-scroll" href="#booking" aria-label="Gulir ke daftar room">▾</a>
      </header>

      <main id="main-content">
        <section id="booking" className="section" aria-labelledby="rooms-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">RESERVASI ONLINE</p>
              <h2 id="rooms-heading">Temukan room Anda</h2>
              <p className="section-lead">Pilih tanggal, durasi, dan kapasitas — ketersediaan diperbarui langsung.</p>
            </div>
          </div>

          <div className="filter-bar" role="group" aria-label="Filter ketersediaan">
            <label>
              <span>Tanggal &amp; jam (WIB)</span>
              <Input type="datetime-local" step="1800" value={start} onChange={e => setStart(e.target.value)} />
            </label>
            <label>
              <span>Durasi</span>
              <Select value={minutes} onChange={e => setMinutes(e.target.value)}>
                {Array.from({length: 23}, (_, i) => 60 + i * 30).map(m => <option key={m} value={m}>{m / 60} jam</option>)}
              </Select>
            </label>
            <label>
              <span>Cabang</span>
              <Select value={branch} onChange={e => setBranch(e.target.value)}>
                <option value="">Semua cabang</option>
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </label>
            <label>
              <span>Jumlah orang</span>
              <Input type="number" min="1" max="100" inputMode="numeric" value={capacity} onChange={e => setCapacity(e.target.value)} />
            </label>
          </div>

          <p className="results-status" role="status" aria-live="polite">
            {loading
              ? 'Memeriksa ketersediaan…'
              : error
                ? error
                : !visible.length
                  ? 'Tidak ada room yang cocok dengan filter ini.'
                  : `${visible.length} room tersedia`}
            {!loading && error && (
              <button type="button" className="link-btn" onClick={() => setReloadKey(k => k + 1)}>Coba lagi</button>
            )}
            {!loading && !error && !visible.length && (branch || capacity !== '1') && (
              <button type="button" className="link-btn" onClick={resetFilters}>Reset filter</button>
            )}
          </p>

          <div className="room-grid" aria-label="Daftar room" aria-busy={loading}>
            {loading && Array.from({length: 4}, (_, i) => (
              <Card key={i} className="room-card">
                <Skeleton className="room-media" />
                <Skeleton className="mt-3 h-6 w-2/3" />
                <Skeleton className="mt-2 h-4 w-1/2" />
              </Card>
            ))}
            {!loading && visible.map(r => (
              <Card key={r.id} className="room-card">
                <div className="room-media">
                  {r.image
                    ? <img src={r.image} alt={`Room ${r.name}`} width={800} height={600} loading="lazy" />
                    : <img src={r.name.toLowerCase().includes('starlight') ? '/images/room-starlight.jpg' : r.name.toLowerCase().includes('harmony') ? '/images/room-harmony.jpg' : r.name.toLowerCase().includes('anggrek') ? '/images/room-anggrek.jpg' : '/images/room-melati.jpg'} alt={`Room ${r.name}`} width={800} height={600} loading="lazy" />}
                </div>
                <div className="room-body">
                  <h3>{r.name}</h3>
                  <p className="room-meta">{r.capacity} orang · {branches.find(b => b.id === r.branch_id)?.name || 'Outlet'}</p>
                  <p className="room-price">
                    Mulai <b>{money(r.rate)}</b>/jam
                    {r.weekend_rate ? <span className="room-weekend"> · Weekend {money(r.weekend_rate)}</span> : null}
                  </p>
                  <Button asChild className="room-cta">
                    <a
                      href="#reservation"
                      onClick={() => {
                        setSelected(String(r.id));
                        if (!start) {
                          const d = new Date(Date.now() + 60 * 60000);
                          d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0);
                          const pad = (n: number) => String(n).padStart(2, '0');
                          setStart(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
                        }
                      }}
                    >
                      Pilih {r.name}
                    </a>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {(settings.promo_title || settings.promo_text || settings.promo_image || true) && (
          <section className="promo-panel" aria-label="Promosi">
            <img src={settings.promo_image || '/images/promo-banner.jpg'} alt="" width={1000} height={500} loading="lazy" />
            <div className="promo-copy">
              <p className="eyebrow">PROMO</p>
              <h2>{settings.promo_title || 'Nikmati sesi karaoke favorit'}</h2>
              <p>{settings.promo_text || 'Reservasi online lebih hemat — bayar DP via QRIS dan langsung amankan room pilihan Anda.'}</p>
              <a className="button" href="#reservation">Reservasi sekarang</a>
            </div>
          </section>
        )}

        <section className="section visual-strip" aria-label="Suasana karaoke">
          <div className="visual-strip-grid">
            <figure className="visual-strip-main">
              <img src="/images/karaoke-party.jpg" alt="Teman-teman bernyanyi bersama di room karaoke" width={1200} height={800} loading="lazy" />
            </figure>
            <figure className="visual-strip-side">
              <img src="/images/lounge-wide.jpg" alt="Lounge bar modern Maharani" width={900} height={700} loading="lazy" />
            </figure>
            <figure className="visual-strip-side">
              <img src="/images/karaoke-neon.jpg" alt="Bar dengan layar dan lampu neon" width={900} height={700} loading="lazy" />
            </figure>
          </div>
          <div className="visual-strip-caption">
            <p className="eyebrow">PENGALAMAN</p>
            <p>Layar tajam, sound jernih, dan lounge nyaman — siap untuk karaoke sampai pagi.</p>
          </div>
        </section>

        <section id="suasana" className="section" aria-labelledby="suasana-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">SUASANA</p>
              <h2 id="suasana-heading">Cafe lounge &amp; galeri</h2>
              <p className="section-lead">{settings.gallery_caption || 'Nikmati kopi dan camilan sebelum sesi karaoke dimulai.'}</p>
            </div>
          </div>

          {cafeSrc && (
            <figure className="cafe-hero">
              <img src={cafeSrc} alt="Cafe lounge Maharani Karaoke" width={1200} height={800} loading="lazy" />
            </figure>
          )}

          {gallery.length > 0 && (
            <div className="gallery-grid">
              {gallery.map((src, i) => (
                <figure key={src + i} className="gallery-item">
                  <img src={src} alt={`Suasana Maharani Karaoke ${i + 1}`} width={800} height={600} loading="lazy" />
                </figure>
              ))}
            </div>
          )}
        </section>

        <section id="reservation" className="section reservation-section" aria-labelledby="reservation-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">FORMULIR</p>
              <h2 id="reservation-heading">Reservasi room</h2>
              <p className="section-lead">Isi data di bawah — ringkasan harga muncul di sebelahnya secara langsung.</p>
            </div>
          </div>

          <div className="reservation-layout">
            <form className="reservation-form" onSubmit={submitBooking}>
              {bookingError && <Alert role="alert">{bookingError}</Alert>}

              <label>
                <span>Room</span>
                <Select
                  name="room"
                  required
                  value={visible.some(r => String(r.id) === selected) ? selected : ''}
                  onChange={e => setSelected(e.target.value)}
                >
                  <option value="">Pilih room</option>
                  {visible.map(r => <option key={r.id} value={r.id}>{r.name} — {r.capacity} orang</option>)}
                </Select>
              </label>

              <div className="form-row">
                <label>
                  <span>Nama pelanggan</span>
                  <Input name="name" maxLength={100} required autoComplete="name" placeholder="Nama Anda" />
                </label>
                <label>
                  <span>Nomor telepon</span>
                  <Input name="phone" type="tel" inputMode="tel" autoComplete="tel" minLength={8} maxLength={25} placeholder="08xx xxxx xxxx" required />
                </label>
              </div>

              <div className="form-row">
                <label>
                  <span>Tanggal dan jam WIB</span>
                  <Input name="start" type="datetime-local" step="1800" required value={start} onChange={e => setStart(e.target.value)} />
                </label>
                <label>
                  <span>Durasi</span>
                  <Select name="minutes" value={minutes} onChange={e => setMinutes(e.target.value)}>
                    {Array.from({length: 23}, (_, i) => 60 + i * 30).map(m => <option key={m} value={m}>{m / 60} jam</option>)}
                  </Select>
                </label>
              </div>

              <label>
                <span>Kode promo <em>(opsional)</em></span>
                <Input name="promo" placeholder="Contoh: HEMAT10" value={promo} onChange={e => setPromo(e.target.value)} maxLength={100} autoComplete="off" />
              </label>

              <fieldset className="pay-fieldset">
                <legend>Metode pembayaran</legend>
                <RadioGroup name="paymode" value={payFull ? 'full' : 'dp'} onValueChange={v => setPayFull(v === 'full')} className="pay-options">
                  <label className="pay-option">
                    <RadioGroupItem value="dp" />
                    <span>
                      <b>Bayar DP{quote ? ` ${quote.dpPercent}%` : ''}</b>
                      {quote ? <small>{money(quote.dpAmount)} sekarang</small> : <small>Sisanya saat check-out</small>}
                    </span>
                  </label>
                  <label className="pay-option">
                    <RadioGroupItem value="full" />
                    <span>
                      <b>Bayar penuh</b>
                      {quote ? <small>{money(quote.fullAmount)} lunas di muka</small> : <small>Semua tarif di depan</small>}
                    </span>
                  </label>
                </RadioGroup>
              </fieldset>

              <Button
                className="submit-btn"
                disabled={busy || loading || quoteLoading || !visible.some(r => String(r.id) === selected) || !start || !Number.isInteger(Number(capacity)) || Number(capacity) < 1 || Number(capacity) > 100 || !!quoteError}
              >
                {busy ? 'Memproses…' : 'Bayar dengan QRIS'}
              </Button>
              <p className="form-hint">Pembayaran via QRIS. Reservasi ditahan 15 menit untuk menyelesaikan pembayaran.</p>
            </form>

            <aside className="quote-panel" aria-live="polite">
              <p className="eyebrow">RINGKASAN</p>
              <h3>Harga reservasi</h3>
              {quoteLoading && <p className="quote-loading">Menghitung harga…</p>}
              {!quoteLoading && quoteError && <Alert role="alert">{quoteError}</Alert>}
              {!quoteLoading && !quoteError && quote && selectedRoom && (
                <dl className="quote-lines">
                  <div><dt>Room</dt><dd>{selectedRoom.name}</dd></div>
                  <div><dt>Durasi</dt><dd>{Number(minutes) / 60} jam</dd></div>
                  <div><dt>Tanggal</dt><dd>{start ? new Date(start + '+07:00').toLocaleString('id-ID', {timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short'}) : '—'}</dd></div>
                  <div><dt>Total tarif</dt><dd>{money(quote.total)}</dd></div>
                  <div className="quote-due">
                    <dt>{payFull ? 'Bayar penuh' : `DP (${quote.dpPercent}%)`}</dt>
                    <dd>{money(amountDue)}</dd>
                  </div>
                  <div className="quote-rest"><dt>Sisa saat check-out</dt><dd>{money(quote.total - amountDue)}</dd></div>
                </dl>
              )}
              {!quoteLoading && !quote && !quoteError && (
                <p className="quote-empty">Pilih room dan jadwal untuk melihat rincian harga.</p>
              )}
            </aside>
          </div>
        </section>

        {result && (
          <section id="reservation-result" className="section" aria-live="polite">
            <Card className="result-card">
              <p className="eyebrow">RESERVASI DIBUAT</p>
              <h3>Kode booking Anda</h3>
              <p className="booking-code">{result.id}</p>
              {countdown > 0 && result.status !== 'paid' && (
                <p className="countdown" role="timer">
                  Selesaikan pembayaran dalam{' '}
                  <b>{String(Math.floor(countdown / 60)).padStart(2, '0')}:{String(countdown % 60).padStart(2, '0')}</b>
                  {countdown <= 60 ? ' — segera habis!' : ''}
                </p>
              )}
              {countdown === 0 && <p className="text-error">Batas pembayaran habis. Hubungi kami jika sudah membayar.</p>}
              {result.warning && <Alert role="alert">{result.warning}</Alert>}
              {result.telegram && (
                <a href={result.telegram} target="_blank" rel="noreferrer">Hubungkan Telegram untuk notifikasi</a>
              )}
              {result.qr && (
                <div className="qr-block">
                  <p>Bayar <b>{money(result.amount)}</b></p>
                  <img width={240} height={240} src={result.qr} alt="QRIS pembayaran" />
                </div>
              )}
              <a className="button" href="#status-booking">Cek status booking</a>
            </Card>
          </section>
        )}

        <BookingStatus initialId={result?.id} />

        {faqItems.length > 0 && (
          <section id="faq" className="section" aria-labelledby="faq-heading">
            <div className="section-head">
              <div>
                <p className="eyebrow">FAQ</p>
                <h2 id="faq-heading">Pertanyaan umum</h2>
              </div>
            </div>
            <FaqList text={faqText} />
          </section>
        )}

        <section id="contact" className="section info-section" aria-label="Informasi">
          <div className="info-grid">
            <div className="info-block">
              <h2>Tentang kami</h2>
              <p>{settings.about}</p>
              <h2>Jam operasional</h2>
              <p>{settings.hours}</p>
            </div>
            <div className="info-block">
              <h2>Ketentuan reservasi</h2>
              <p>{settings.terms}</p>
              <h2>Kontak</h2>
              <p>{settings.contact}</p>
            </div>
          </div>
          <div className="branch-list">
            <h2>Lokasi outlet</h2>
            {branches.map(b => (
              <Card key={b.id} className="branch-card">
                <h3>{b.name}</h3>
                <p>{b.address || 'Alamat belum diatur'}</p>
                <p className="branch-hours">
                  Buka {clock(b.opens_min)} – {clock(b.closes_min)} WIB
                  {b.opens_min === b.closes_min ? ' (24 jam)' : ''}
                </p>
              </Card>
            ))}
            {!branches.length && !loading && <p className="empty-note">Belum ada cabang terdaftar.</p>}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <b>{settings.title || 'Maharani Karaoke'}</b>
            <p>{settings.footer || 'Reservasi karaoke online'}</p>
          </div>
          <div className="footer-links">
            <a href="#booking">Room</a>
            <a href="#reservation">Reservasi</a>
            <a href="#status-booking">Cek booking</a>
            <a href="/admin">Panel admin</a>
          </div>
        </div>
      </footer>

      <div className="mobile-cta" aria-hidden="false">
        <a className="button button-lg" href="#reservation">{settings.cta || 'Pesan sekarang'}</a>
      </div>
    </div>
  );
}
