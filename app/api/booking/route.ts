import {normalizePhone} from '../../../lib/customer';
import {sameOrigin} from '../../../lib/request-security';
import {validBookingStart} from '../../../lib/booking-time';
import {buildQuote} from '../../../lib/quote';
import {withinHours} from '../../../lib/hours';
import {charge} from '../../../lib/payment';
import {hitRateLimit, clientIp} from '../../../lib/rate-limit';
import {db} from '../../../lib/db';
import {notify} from '../../../lib/services';
import {z} from 'zod';
import {randomUUID, randomBytes} from 'crypto';

export async function GET(req: Request) {
  try {
    const ip = clientIp(req);
    if (!(await hitRateLimit('booking-status:' + ip, 90, 10))) {
      return Response.json({error: 'Terlalu banyak permintaan. Coba lagi nanti.'}, {status: 429});
    }
    const q = new URL(req.url).searchParams;
    const id = q.get('id');
    if (id) {
      if (!z.string().uuid().safeParse(id).success) return Response.json({error: 'Kode booking tidak valid'}, {status: 400});
      const phone = q.get('phone') || '';
      const normalized = normalizePhone(phone);
      if (!normalized) return Response.json({error: 'Nomor telepon tidak valid'}, {status: 400});
      const [b] = await db()`select b.id,b.status,b.total,b.expires,coalesce((select sum(amount) from payments where booking_id=b.id and status='paid'),0)::int as paid,(select qr from payments where booking_id=b.id and status='pending' order by updated_at desc limit 1) as qr from bookings b where b.id=${id} and (b.phone=${normalized} or b.phone=${phone})`;
      return Response.json(b || {error: 'Booking tidak ditemukan'}, {status: b ? 200 : 404, headers: {'Cache-Control': 'no-store'}});
    }
    return Response.json(await db()`select r.id,r.name,r.capacity,r.rate,r.weekend_rate,r.image,r.branch_id,b.name as branch from rooms r left join branches b on b.id=r.branch_id where r.active=true and r.state<>'maintenance' order by r.id`);
  } catch {
    return Response.json({error: 'Database belum siap'}, {status: 503});
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req, process.env.APP_ORIGIN)) return Response.json({error: 'Origin tidak diizinkan'}, {status: 403});
  try {
    if (!(await hitRateLimit('booking-create:' + clientIp(req), 20, 10))) {
      return Response.json({error: 'Terlalu banyak permintaan reservasi. Coba lagi nanti.'}, {status: 429});
    }
    if (!process.env.MIDTRANS_SERVER_KEY) return Response.json({error: 'Pembayaran belum tersedia'}, {status: 503});
    const p = z.object({
      room: z.number().int(),
      name: z.string().trim().min(2).max(100),
      phone: z.string().min(8).max(25),
      start: z.string().datetime({offset: true}),
      minutes: z.number().int().min(60).max(720).multipleOf(30),
      capacity: z.number().int().min(1).max(100).optional(),
      promo: z.string().max(100).optional(),
      full: z.boolean().optional()
    }).parse(await req.json());
    const phone = normalizePhone(p.phone);
    if (!phone) throw Error('Nomor telepon tidak valid');
    const start = new Date(p.start), end = new Date(+start + p.minutes * 60000);
    if (!validBookingStart(start)) throw Error('Jadwal tidak valid');
    const id = randomUUID(), order = id + '-dp', link = randomBytes(24).toString('hex');
    const sql = db();
    const created = await sql.begin(async t => {
      const [room] = await t`select * from rooms where id=${p.room} and active=true and state<>'maintenance' for update`;
      if (!room || (p.capacity && p.capacity > room.capacity)) throw Error('Room tidak tersedia');
      const [hours] = await t`select opens_min,closes_min from branches where id=${room.branch_id}`;
      if (!hours || !withinHours(start, end, hours.opens_min, hours.closes_min)) throw Error('Di luar jam operasional');
      await t`update bookings set status='expired' where room_id=${p.room} and status='pending' and expires<=now()`;
      const [setting] = await t`select value from settings where key='dp_percent'`;
      const dpPercent = Math.min(100, Math.max(1, Number(setting?.value) || 50));
      let promoPercent: number | null = null;
      if (p.promo) {
        const [promo] = await t`select percent from promos where code=${p.promo.trim().toUpperCase()} and active`;
        if (!promo) throw Error('Promo tidak valid');
        promoPercent = promo.percent;
      }
      const quote = buildQuote(start, p.minutes, room.rate, room.weekend_rate, dpPercent, promoPercent);
      const amount = p.full ? quote.fullAmount : quote.dpAmount;
      await t`insert into bookings(id,room_id,customer,phone,starts,ends,total,expires,telegram_link)
        values(${id},${p.room},${p.name},${phone},${start},${end},${quote.total},now()+interval '15 minutes',${link})`;
      await t`insert into payments(id,booking_id,amount) values(${order},${id},${amount})`;
      return {amount, total: quote.total, expires: new Date(Date.now() + 15 * 60000).toISOString()};
    });
    let qr: string | null = null;
    try {
      qr = await charge(order, created.amount);
    } catch {
      // Gateway may have accepted the charge; retain reservation for reconciliation.
    }
    await notify('Booking baru: ' + id);
    return Response.json({
      id,
      amount: created.amount,
      total: created.total,
      expires: created.expires,
      qr,
      warning: qr ? null : 'QR belum tersedia. Simpan kode booking dan cek status kembali.',
      telegram: process.env.TELEGRAM_BOT_USERNAME ? `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${link}` : null
    });
  } catch (e) {
    if (e && typeof e === 'object' && 'code' in e && (e as {code?: string}).code === '23P01') {
      return Response.json({error: 'Room sudah terisi pada jadwal tersebut. Pilih waktu lain.'}, {status: 409});
    }
    const known = ['Nomor telepon tidak valid', 'Jadwal tidak valid', 'Room tidak tersedia', 'Di luar jam operasional', 'Promo tidak valid'];
    const message = e instanceof Error && known.includes(e.message) ? e.message : null;
    return Response.json({error: message || 'Booking gagal. Periksa jadwal, konfigurasi dan ketersediaan room.'}, {status: 409});
  }
}
