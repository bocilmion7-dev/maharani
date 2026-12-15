import {validBookingStart} from '../../../lib/booking-time';
import {withinHours} from '../../../lib/hours';
import {buildQuote} from '../../../lib/quote';
import {db} from '../../../lib/db';

async function loadSettings(s: ReturnType<typeof db>) {
  const settings = await s`select key,value from settings where key in ('title','subtitle','contact','faq','banner','dp_percent','headline','cta','about','hours','terms','logo','promo_title','promo_text','promo_image','footer','cafe_image','gallery_1','gallery_2','gallery_3','gallery_caption')`;
  return Object.fromEntries(settings.map(x => [x.key, x.value]));
}

export async function GET(r: Request) {
  try {
    const q = new URL(r.url).searchParams;
    const s = db();

    if (q.get('quote') === '1') {
      const roomId = Number(q.get('room'));
      const startRaw = q.get('start');
      const minutes = Number(q.get('minutes') || 60);
      const promoRaw = (q.get('promo') || '').trim();
      if (!Number.isInteger(roomId) || roomId < 1 || !startRaw) return Response.json({error: 'Parameter tidak valid'}, {status: 400});
      const start = new Date(startRaw);
      if (!validBookingStart(start) || !Number.isInteger(minutes) || minutes < 60 || minutes > 720 || minutes % 30 !== 0) {
        return Response.json({error: 'Jadwal tidak valid'}, {status: 400});
      }
      const end = new Date(+start + minutes * 60000);
      const [room] = await s`select r.id,r.rate,r.weekend_rate,r.branch_id,r.active,r.state,br.opens_min,br.closes_min from rooms r left join branches br on br.id=r.branch_id where r.id=${roomId}`;
      if (!room || !room.active || room.state === 'maintenance') return Response.json({error: 'Room tidak tersedia'}, {status: 404});
      if (room.opens_min == null || room.closes_min == null || !withinHours(start, end, room.opens_min, room.closes_min)) {
        return Response.json({error: 'Di luar jam operasional'}, {status: 400});
      }
      const conflict = await s`select 1 from bookings where room_id=${roomId} and (status in ('confirmed','occupied') or (status='pending' and expires>now())) and starts<${end} and ends>${start} limit 1`;
      if (conflict.length) return Response.json({error: 'Room sudah terisi pada jadwal tersebut'}, {status: 409});
      let promoPercent: number | null = null;
      if (promoRaw) {
        const [promo] = await s`select percent from promos where code=${promoRaw.toUpperCase()} and active`;
        if (!promo) return Response.json({error: 'Promo tidak valid'}, {status: 400});
        promoPercent = promo.percent;
      }
      const [setting] = await s`select value from settings where key='dp_percent'`;
      const dpPercent = Math.min(100, Math.max(1, Number(setting?.value) || 50));
      try {
        const quote = buildQuote(start, minutes, room.rate, room.weekend_rate, dpPercent, promoPercent);
        return Response.json(quote, {headers: {'Cache-Control': 'no-store'}});
      } catch {
        return Response.json({error: 'Tarif tidak valid'}, {status: 400});
      }
    }

    const settings = await loadSettings(s);
    const branches = await s`select id,name,address,opens_min,closes_min from branches order by id`;
    const start = q.get('start');
    const minutes = Number(q.get('minutes') || 60);
    let rooms;
    if (start) {
      const a = new Date(start), b = new Date(+a + minutes * 60000);
      if (!validBookingStart(a) || !Number.isInteger(minutes) || minutes < 60 || minutes > 720 || minutes % 30 !== 0 || +a < Date.now()) {
        return Response.json({error: 'Jadwal tidak valid'}, {status: 400});
      }
      rooms = await s`select r.id,r.name,r.capacity,r.rate,r.weekend_rate,r.image,r.branch_id from rooms r
        where active and state<>'maintenance' and not exists(select 1 from bookings b where b.room_id=r.id and (b.status in ('confirmed','occupied') or (b.status='pending' and b.expires>now())) and b.starts<${b} and b.ends>${a}) order by id`;
      rooms = rooms.filter(room => {
        const h = branches.find(x => x.id === room.branch_id);
        return h && withinHours(a, b, h.opens_min, h.closes_min);
      });
    } else {
      rooms = await s`select id,name,capacity,rate,weekend_rate,image,branch_id from rooms where active and state<>'maintenance' order by id`;
    }
    return Response.json({settings, branches, rooms, bot: process.env.TELEGRAM_BOT_USERNAME || null}, {headers: {'Cache-Control': 'no-store'}});
  } catch {
    return Response.json({error: 'Database belum siap'}, {status: 503});
  }
}
