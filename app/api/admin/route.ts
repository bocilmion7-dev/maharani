import {normalizePhone} from '../../../lib/customer';
import {summarizeCustomers} from '../../../lib/customer';
import {canAdminAct} from '../../../lib/admin-policy';
import {validateContent} from '../../../lib/content-validation';
import {imageFields} from '../../../lib/content';
import {sameOrigin} from '../../../lib/request-security';
import {roomPrice} from '../../../lib/pricing';
import {requestRefund} from '../../../lib/refund';
import {withinHours, minuteOfDay} from '../../../lib/hours';
import {hitRateLimit, clientIp} from '../../../lib/rate-limit';
import {db} from '../../../lib/db';
import {auth, hashPassword} from '../../../lib/auth';
import {charge} from '../../../lib/payment';
import {uploadImage, removeUnusedImage} from '../../../lib/images';
import {z} from 'zod';

const positive = z.coerce.number().int().positive().max(2147483647);
const username = z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_.-]+$/);
const name = z.string().trim().min(1).max(200);
const uuid = z.string().uuid();

function friendlyError(e: unknown): string {
  if (e && typeof e === 'object' && 'code' in e && (e as {code?: string}).code === '23P01') {
    return 'Jadwal bentrok dengan reservasi lain pada room tersebut.';
  }
  if (e && typeof e === 'object' && 'issues' in e) {
    return 'Input tidak valid. Periksa kembali nilai yang dimasukkan.';
  }
  if (e instanceof Error && [
    'Room tidak tersedia', 'Room masih ditempati', 'Di luar jam operasional',
    'Nomor telepon tidak valid', 'Stok kurang', 'Belum lunas', 'Sudah lunas',
    'Selesaikan pembayaran pending dahulu', 'Status tidak sesuai', 'Aksi tidak dikenal',
    'Booking tidak ditemukan', 'Room atau waktu check-in tidak tersedia',
    'Durasi maksimal 12 jam', 'Pembayaran perlu refund manual sebelum pembatalan',
    'Masih ada pembayaran pending', 'Booking tidak valid', 'Menu tidak ditemukan',
    'Cabang tidak ditemukan', 'Promo tidak ditemukan', 'Karyawan tidak ditemukan',
    'Room tidak ditemukan', 'Gambar tidak valid', 'Username dicadangkan',
    'Pembayaran belum tersedia', 'Pembayaran tidak memenuhi syarat refund',
    'Pembayaran tidak ditemukan', 'Identitas transaksi tidak cocok', 'Jadwal tidak valid'
  ].includes(e.message)) return e.message;
  return 'Aksi gagal. Periksa data, status reservasi dan ketersediaan.';
}

async function loadCustomersPage(s: ReturnType<typeof db>, branch: number | null, page: number) {
  const rows = await s<{id: string; customer: string; phone: string}[]>`select b.id,b.customer,b.phone from bookings b
    join rooms r on r.id=b.room_id where (${branch}::int is null or r.branch_id=${branch}) order by b.created desc limit 5000`;
  const all = summarizeCustomers(rows);
  const perPage = 50;
  const totalPages = Math.max(1, Math.ceil(all.length / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  return {customers: all.slice((current - 1) * perPage, current * perPage), page: current, totalPages, total: all.length};
}

async function loadCustomerHistory(s: ReturnType<typeof db>, branch: number | null, phoneRaw: string, page: number) {
  const phone = normalizePhone(phoneRaw);
  if (!phone && !phoneRaw.trim()) throw Error('Nomor telepon tidak valid');
  const perPage = 50;
  const match = phone || phoneRaw.trim();
  const [countRow] = await s<{n: string}[]>`select count(*)::text as n from bookings b join rooms r on r.id=b.room_id
    where (b.phone=${match} or b.phone=${phone ?? ''}) and (${branch}::int is null or r.branch_id=${branch})`;
  const total = Number(countRow?.n || 0);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  const bookings = await s`select b.id,b.customer,b.phone,b.starts,b.ends,b.status,b.total,r.name as room,
    coalesce((select sum(amount) from payments p where p.booking_id=b.id and p.status='paid'),0)::int as paid
    from bookings b join rooms r on r.id=b.room_id
    where (b.phone=${match} or b.phone=${phone ?? ''}) and (${branch}::int is null or r.branch_id=${branch})
    order by b.starts desc limit ${perPage} offset ${(current - 1) * perPage}`;
  return {phone: match, bookings, page: current, totalPages, total};
}

export async function GET(r: Request) {
  const u = await auth(r);
  if (!u) return new Response('Unauthorized', {status: 401});
  const s = db();
  const branch = u.role === 'superadmin' ? null : u.branch;
  const q = new URL(r.url).searchParams;
  const history = q.get('history');
  if (history) {
    if (!['superadmin', 'manager', 'receptionist', 'cashier'].includes(u.role)) {
      return new Response('Forbidden', {status: 403});
    }
    try {
      const page = Math.max(1, Number(q.get('page') || 1));
      const data = await loadCustomerHistory(s, branch, history, Number.isFinite(page) ? page : 1);
      return Response.json(data, {headers: {'Cache-Control': 'no-store'}});
    } catch (e) {
      return Response.json({error: e instanceof Error ? e.message : 'Gagal memuat riwayat'}, {status: 400});
    }
  }
  const privileged = ['superadmin', 'manager'].includes(u.role);
  const maySeePhone = ['superadmin', 'manager', 'receptionist', 'cashier'].includes(u.role);
  const customersPage = Math.max(1, Number(q.get('customers_page') || 1));
  const customerData = ['superadmin', 'manager', 'receptionist'].includes(u.role)
    ? await loadCustomersPage(s, branch, Number.isFinite(customersPage) ? customersPage : 1)
    : {customers: [], page: 1, totalPages: 1, total: 0};
  return Response.json({
    role: u.role,
    rooms: await s`select * from rooms where (${branch}::int is null or branch_id=${branch}) order by id`,
    branches: await s`select * from branches where (${branch}::int is null or id=${branch}) order by id`,
    customers: customerData.customers,
    customersPage: customerData.page,
    customersTotalPages: customerData.totalPages,
    customersTotal: customerData.total,
    bookings: await s`select b.id,b.room_id,case when ${u.role} in ('roomstaff','fnb') then 'Pelanggan' else b.customer end as customer,
      case when ${maySeePhone} then b.phone else '' end as phone,b.starts,b.ends,b.status,b.total,r.name as room,r.branch_id,
      coalesce((select sum(amount) from payments p where p.booking_id=b.id and p.status='paid'),0)::int as paid
      from bookings b join rooms r on r.id=b.room_id
      where (${branch}::int is null or r.branch_id=${branch}) order by starts desc limit 500`,
    menu: await s`select * from menu_items where (${branch}::int is null or branch_id=${branch}) order by id`,
    settings: privileged ? await s`select * from settings` : [],
    promos: privileged ? await s`select * from promos` : [],
    staff: u.role === 'superadmin' ? await s`select id,username,role,active,branch_id from staff` : [],
    expenses: privileged ? await s`select * from expenses where (${branch}::int is null or branch_id=${branch}) order by created desc limit 500` : [],
    payments: privileged ? await s`select p.*,rf.status as refund_status from payments p
      left join refunds rf on rf.payment_id=p.id join bookings b on b.id=p.booking_id join rooms r on r.id=b.room_id
      where (${branch}::int is null or r.branch_id=${branch}) order by p.updated_at desc limit 500` : [],
    incidents: privileged ? await s`select i.*,p.amount,p.status from payment_incidents i
      join payments p on p.id=i.payment_id join bookings b on b.id=p.booking_id join rooms r on r.id=b.room_id
      where (${branch}::int is null or r.branch_id=${branch}) order by i.created desc limit 200` : [],
    audit: privileged ? await s`select * from audit where (${branch}::int is null or branch_id=${branch}) order by id desc limit 100` : []
  }, {headers: {'Cache-Control': 'no-store'}});
}

export async function POST(r: Request) {
  if (!sameOrigin(r, process.env.APP_ORIGIN)) return Response.json({error: 'Origin tidak diizinkan'}, {status: 403});
  const u = await auth(r);
  if (!u) return new Response('Unauthorized', {status: 401});
  try {
    if (!(await hitRateLimit('admin:' + u.user, 120, 5))) {
      return Response.json({error: 'Terlalu banyak permintaan. Tunggu beberapa menit.'}, {status: 429});
    }
    const f = await r.formData();
    const p = Object.fromEntries(f);
    const a = String(p.action || 'room');
    const s = db();
    const manager = ['superadmin', 'manager'].includes(u.role);
    if (!canAdminAct(u.role, a)) return new Response('Forbidden', {status: 403});
    const branch = u.role === 'superadmin' ? null : u.branch;
    if (branch !== null) {
      if (['branch', 'staff', 'setting', 'promo', 'room', 'content_save', 'content_image_remove', 'banner', 'logo', 'promo_image', 'cafe_image', 'gallery_1', 'gallery_2', 'gallery_3', 'branch_hours'].includes(a)) {
        return new Response('Forbidden', {status: 403});
      }
      if (p.room) {
        const [v] = await s`select id from rooms where id=${positive.parse(p.room)} and branch_id=${branch}`;
        if (!v) return new Response('Forbidden', {status: 403});
      }
      if (p.booking) {
        const [v] = await s`select b.id from bookings b join rooms r on r.id=b.room_id where b.id=${uuid.parse(p.booking)} and r.branch_id=${branch}`;
        if (!v) return new Response('Forbidden', {status: 403});
      }
      if (p.item) {
        const [v] = await s`select id from menu_items where id=${positive.parse(p.item)} and branch_id=${branch}`;
        if (!v) return new Response('Forbidden', {status: 403});
      }
      if (a === 'room_active' && p.id) {
        const [v] = await s`select id from rooms where id=${positive.parse(p.id)} and branch_id=${branch}`;
        if (!v) return new Response('Forbidden', {status: 403});
      }
      if (a === 'staff_update' || a === 'staff_password') {
        return new Response('Forbidden', {status: 403});
      }
    }
    let result = {};
    let auditAction = u.user + ': ' + a;
    if (a === 'refund') {
      if (!manager) return new Response('Forbidden', {status: 403});
      await requestRefund(z.string().min(1).max(100).parse(p.payment), name.parse(p.reason), branch);
      auditAction = u.user + ': refund ' + String(p.payment);
      await s`insert into audit(branch_id,action) values(${branch},${auditAction})`;
      return Response.json({ok: true});
    }
    if (a === 'staff' && String(p.name).trim().toLowerCase() === 'root') throw Error('Username dicadangkan');
    if (a === 'setting' && p.key === 'dp_percent') z.coerce.number().int().min(1).max(100).parse(p.value);

    if (a === 'room') {
      const v = z.object({name, capacity: positive, rate: positive, branch: positive, weekend: positive.optional()}).parse(p);
      let image: string | null = null;
      const file = f.get('image');
      if (file instanceof File && file.size) {
        if (file.size > 2000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('Gambar tidak valid');
        image = await uploadImage(file, 'rooms');
      }
      if (p.id) {
        const [old] = await s`select image from rooms where id=${positive.parse(p.id)}`;
        if (!old) throw Error('Room tidak ditemukan');
        await s`update rooms set name=${v.name},capacity=${v.capacity},rate=${v.rate},weekend_rate=${v.weekend ?? v.rate},image=coalesce(${image},image) where id=${positive.parse(p.id)}`;
        if (image) await removeUnusedImage(old.image).catch(console.error);
      } else {
        await s`insert into rooms(name,capacity,rate,branch_id,weekend_rate,image) values(${v.name},${v.capacity},${v.rate},${v.branch},${v.weekend ?? v.rate},${image})`;
      }
    } else if (a === 'room_active') {
      const id = positive.parse(p.id);
      const active = z.enum(['true', 'false']).parse(p.active) === 'true';
      if (!active) {
        const [occupied] = await s`select id from bookings where room_id=${id} and status in ('confirmed','occupied')`;
        if (occupied) throw Error('Room masih memiliki reservasi aktif');
      }
      const [row] = await s`update rooms set active=${active} where id=${id} returning id`;
      if (!row) throw Error('Room tidak ditemukan');
    } else if (a === 'staff_update') {
      const v = z.object({id: positive, branch: positive, role: z.enum(['manager', 'receptionist', 'cashier', 'roomstaff', 'fnb']), active: z.enum(['true', 'false'])}).parse(p);
      await s.begin(async t => {
        const [staff] = await t`update staff set branch_id=${v.branch},role=${v.role},active=${v.active === 'true'} where id=${v.id} returning username`;
        if (!staff) throw Error('Karyawan tidak ditemukan');
        await t`delete from admin_sessions where username=${staff.username}`;
        auditAction = `${u.user}: staff_update ${staff.username} role=${v.role} active=${v.active} branch=${v.branch}`;
      });
    } else if (a === 'staff_password') {
      const v = z.object({id: positive, password: z.string().min(12).max(256)}).parse(p);
      await s.begin(async t => {
        const [staff] = await t`update staff set password_hash=${hashPassword(v.password)} where id=${v.id} returning username`;
        if (!staff) throw Error('Karyawan tidak ditemukan');
        await t`delete from admin_sessions where username=${staff.username}`;
        auditAction = `${u.user}: staff_password ${staff.username}`;
      });
    } else if (['banner', 'logo', 'promo_image', 'cafe_image', 'gallery_1', 'gallery_2', 'gallery_3'].includes(a)) {
      const file = f.get('image');
      if (!(file instanceof File) || !file.size || file.size > 2000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('Gambar tidak valid');
      const [old] = await s`select value from settings where key=${a}`;
      const folder = a === 'logo' ? 'logos' : a === 'promo_image' || a.startsWith('gallery') ? 'promos' : a === 'cafe_image' ? 'rooms' : 'banners';
      const image = await uploadImage(file, folder);
      await s`insert into settings(key,value) values(${a},${image}) on conflict(key) do update set value=excluded.value`;
      await removeUnusedImage(old?.value).catch(console.error);
    } else if (a === 'content_save') {
      const entries = validateContent(p);
      await s.begin(async t => {
        for (const entry of entries) await t`insert into settings(key,value) values(${entry.key},${entry.value}) on conflict(key) do update set value=excluded.value`;
      });
    } else if (a === 'content_image_remove') {
      const key = z.enum(imageFields).parse(p.key);
      const [old] = await s`delete from settings where key=${key} returning value`;
      await removeUnusedImage(old?.value).catch(console.error);
    } else if (a === 'branch_hours') {
      await s`update branches set opens_min=${minuteOfDay(String(p.opens))},closes_min=${minuteOfDay(String(p.closes))} where id=${positive.parse(p.branch)}`;
    } else if (a === 'branch') {
      await s`insert into branches(name,address) values(${name.parse(p.name)},${z.string().trim().max(1000).parse(p.address || '')})`;
    } else if (a === 'state') {
      const id = positive.parse(p.room);
      const state = z.enum(['available', 'cleaning', 'maintenance']).parse(p.state);
      await s.begin(async t => {
        await t`select id from rooms where id=${id} for update`;
        const [occupied] = await t`select id from bookings where room_id=${id} and status='occupied'`;
        if (occupied) throw Error('Room masih ditempati');
        await t`update rooms set state=${state} where id=${id}`;
      });
    } else if (a === 'menu') {
      await s`insert into menu_items(branch_id,name,price,stock) values(${branch ?? positive.parse(p.branch || 1)},${name.parse(p.name)},${positive.parse(p.price)},${z.coerce.number().int().nonnegative().parse(p.stock)})`;
    } else if (a === 'menu_update') {
      const v = z.object({id: positive, name, price: positive, stock: z.coerce.number().int().nonnegative()}).parse(p);
      const [row] = await s`update menu_items set name=${v.name},price=${v.price},stock=${v.stock} where id=${v.id} and (${branch}::int is null or branch_id=${branch}) returning id`;
      if (!row) throw Error('Menu tidak ditemukan');
    } else if (a === 'branch_update') {
      const v = z.object({id: positive, name, address: z.string().trim().max(1000)}).parse(p);
      const [row] = await s`update branches set name=${v.name},address=${v.address} where id=${v.id} returning id`;
      if (!row) throw Error('Cabang tidak ditemukan');
    } else if (a === 'promo_toggle') {
      const [row] = await s`update promos set active=${z.enum(['true', 'false']).parse(p.active) === 'true'} where code=${name.parse(p.code)} returning code`;
      if (!row) throw Error('Promo tidak ditemukan');
    } else if (a === 'promo') {
      await s`insert into promos(code,percent) values(${name.parse(p.code).toUpperCase()},${z.coerce.number().int().min(1).max(100).parse(p.percent)}) on conflict(code) do update set percent=excluded.percent`;
    } else if (a === 'setting') {
      await s`insert into settings(key,value) values(${z.enum(['title', 'subtitle', 'contact', 'faq', 'dp_percent', 'headline', 'cta', 'about', 'hours', 'terms', 'promo_title', 'promo_text', 'footer']).parse(p.key)},${z.string().max(3000).parse(p.value)}) on conflict(key) do update set value=excluded.value`;
    } else if (a === 'expense') {
      await s`insert into expenses(branch_id,description,amount) values(${branch ?? positive.parse(p.branch || 1)},${name.parse(p.name)},${positive.parse(p.amount)})`;
    } else if (a === 'staff') {
      await s`insert into staff(branch_id,username,password_hash,role) values(${positive.parse(p.branch || 1)},${username.parse(p.name)},${hashPassword(z.string().min(12).max(256).parse(p.password))},${z.enum(['manager', 'receptionist', 'cashier', 'roomstaff', 'fnb']).parse(p.role)})`;
      auditAction = `${u.user}: staff_create ${username.parse(p.name)}`;
    } else if (a === 'walkin') {
      const v = z.object({room: positive, name, phone: z.string().min(8).max(25), minutes: z.coerce.number().int().min(60).max(720).multipleOf(30)}).parse(p);
      const phone = normalizePhone(v.phone);
      if (!phone) throw Error('Nomor telepon tidak valid');
      await s.begin(async t => {
        const [room] = await t`select * from rooms where id=${v.room} and active and state='available' for update`;
        if (!room) throw Error('Room tidak tersedia');
        const [occupied] = await t`select id from bookings where room_id=${v.room} and status='occupied'`;
        if (occupied) throw Error('Room masih ditempati');
        const [h] = await t`select opens_min,closes_min from branches where id=${room.branch_id}`;
        const start = new Date(), end = new Date(+start + v.minutes * 60000);
        if (!h || !withinHours(start, end, h.opens_min, h.closes_min)) throw Error('Di luar jam operasional');
        await t`update bookings set status='expired' where room_id=${v.room} and status='pending' and expires<=now()`;
        await t`insert into bookings(id,room_id,customer,phone,starts,ends,total,status,expires)
          values(${crypto.randomUUID()},${v.room},${v.name},${phone},now(),now()+${v.minutes}*interval '1 minute',${roomPrice(start, v.minutes, room.rate, room.weekend_rate)},'confirmed',now())`;
      });
    } else if (a === 'balance') {
      if (!process.env.MIDTRANS_SERVER_KEY) throw Error('Pembayaran belum tersedia');
      const id = uuid.parse(p.booking);
      const pay = await s.begin(async t => {
        const [b] = await t`select * from bookings where id=${id} and status in ('confirmed','occupied') for update`;
        if (!b) throw Error('Booking tidak valid');
        const [pending] = await t`select * from payments where booking_id=${id} and status='pending'`;
        if (pending) throw Error('Masih ada pembayaran pending');
        const [v] = await t`select coalesce(sum(amount),0)::int as paid from payments where booking_id=${id} and status='paid'`;
        const amount = b.total - v.paid;
        if (amount <= 0) throw Error('Sudah lunas');
        const order = crypto.randomUUID();
        await t`insert into payments(id,booking_id,amount) values(${order},${id},${amount})`;
        return {order, amount};
      });
      let qr: string | null = null;
      try {
        qr = await charge(pay.order, pay.amount);
      } catch {
        // Preserve pending transaction for reconciliation.
      }
      result = {...pay, qr, warning: qr ? null : 'QR belum tersedia; periksa status pembayaran.'};
    } else if (['checkin', 'checkout', 'extend', 'item', 'cancel'].includes(a)) {
      const id = uuid.parse(p.booking);
      await s.begin(async t => {
        const [target] = await t`select room_id from bookings where id=${id}`;
        if (!target) throw Error('Booking tidak ditemukan');
        await t`select id from rooms where id=${target.room_id} for update`;
        const [b] = await t`select * from bookings where id=${id} for update`;
        if (!b) throw Error('Booking tidak ditemukan');
        const [pending] = await t`select id from payments where booking_id=${id} and status='pending'`;
        if (pending) throw Error('Selesaikan pembayaran pending dahulu');
        if (a === 'checkin' && b.status === 'confirmed') {
          const [room] = await t`select state,active from rooms where id=${b.room_id} for update`;
          if (!room?.active || room.state !== 'available' || Date.now() < +new Date(b.starts) || Date.now() >= +new Date(b.ends)) {
            throw Error('Room atau waktu check-in tidak tersedia');
          }
          const [occupied] = await t`select id from bookings where room_id=${b.room_id} and status='occupied' and id<>${id}`;
          if (occupied) throw Error('Room masih ditempati');
          await t`update bookings set status='occupied',checked_in=now() where id=${id}`;
        } else if (a === 'checkout' && b.status === 'occupied') {
          const [v] = await t`select coalesce(sum(amount),0)::int as paid from payments where booking_id=${id} and status='paid'`;
          if (v.paid < b.total) throw Error('Belum lunas');
          await t`update bookings set status='completed',checked_out=now() where id=${id}`;
          await t`update rooms set state='cleaning' where id=${b.room_id}`;
        } else if (a === 'extend' && ['confirmed', 'occupied'].includes(b.status)) {
          const m = z.coerce.number().int().min(30).max(360).multipleOf(30).parse(p.minutes);
          const [room] = await t`select r.rate,r.weekend_rate,br.opens_min,br.closes_min from rooms r join branches br on br.id=r.branch_id where r.id=${b.room_id}`;
          if (+new Date(b.ends) + m * 60000 - +new Date(b.starts) > 720 * 60000) throw Error('Durasi maksimal 12 jam');
          await t`update bookings set status='expired' where room_id=${b.room_id} and status='pending' and expires<=now()`;
          if (!withinHours(new Date(b.starts), new Date(+new Date(b.ends) + m * 60000), room.opens_min, room.closes_min)) {
            throw Error('Di luar jam operasional');
          }
          await t`update bookings set ends=ends+${m}*interval '1 minute',total=total+${roomPrice(new Date(b.ends), m, room.rate, room.weekend_rate)} where id=${id}`;
        } else if (a === 'item' && b.status === 'occupied') {
          const qty = positive.parse(p.qty);
          const [item] = await t`update menu_items set stock=stock-${qty} where id=${positive.parse(p.item)} and stock>=${qty} and branch_id=(select branch_id from rooms where id=${b.room_id}) returning *`;
          if (!item) throw Error('Stok kurang');
          await t`insert into booking_items(booking_id,item_id,name,qty,price) values(${id},${item.id},${item.name},${qty},${item.price})`;
          await t`update bookings set total=total+${qty * item.price} where id=${id}`;
        } else if (a === 'cancel' && b.status === 'confirmed') {
          const [v] = await t`select id from payments where booking_id=${id} and status='paid'`;
          if (v) throw Error('Pembayaran perlu refund manual sebelum pembatalan');
          await t`update bookings set status='cancelled' where id=${id}`;
        } else {
          throw Error('Status tidak sesuai');
        }
      });
    } else {
      throw Error('Aksi tidak dikenal');
    }
    await s`insert into audit(branch_id,action) values(${branch},${auditAction})`;
    return Response.json({ok: true, ...result});
  } catch (e) {
    console.error('Admin action failed', e instanceof Error ? e.name : 'Unknown');
    return Response.json({error: friendlyError(e)}, {status: 400});
  }
}
