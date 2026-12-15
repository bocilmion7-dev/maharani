import {validReportDate} from '../../../lib/admin-policy';
import {db} from '../../../lib/db';
import {auth} from '../../../lib/auth';

const TYPES = ['cashflow', 'revenue', 'bookings', 'payments', 'refunds', 'fnb', 'occupancy', 'stock'] as const;
type ReportType = (typeof TYPES)[number];

function wibRange(from: string, to: string) {
  const a = new Date(from + 'T00:00:00+07:00');
  const b = new Date(Date.parse(to + 'T00:00:00+07:00') + 86400000);
  return {a, b};
}

export async function GET(r: Request) {
  const u = await auth(r);
  if (!u || !['superadmin', 'manager'].includes(u.role)) return new Response('Forbidden', {status: 403});
  const q = new URL(r.url).searchParams;
  const from = q.get('from') || '', to = q.get('to') || '';
  const type = (q.get('type') || 'cashflow') as ReportType;
  if (!TYPES.includes(type)) return Response.json({error: 'Jenis laporan tidak valid'}, {status: 400});
  if (!validReportDate(from) || !validReportDate(to) || from > to) return Response.json({error: 'Tanggal tidak valid'}, {status: 400});
  const {a, b} = wibRange(from, to);
  if (+b - +a > 366 * 86400000) return Response.json({error: 'Maksimal 366 hari'}, {status: 400});
  const branch = u.role === 'superadmin' ? null : u.branch;
  const s = db();
  try {
    let rows: any[] = [];
    if (type === 'cashflow') {
      rows = await s`with entries as (
        select (p.updated_at at time zone 'Asia/Jakarta')::date as day, p.amount::bigint as income, 0::bigint as expense
        from payments p join bookings k on k.id=p.booking_id join rooms r on r.id=k.room_id
        where p.status in ('paid','refunded') and p.updated_at>=${a} and p.updated_at<${b} and (${branch}::int is null or r.branch_id=${branch})
        union all
        select (f.confirmed_at at time zone 'Asia/Jakarta')::date, 0::bigint, f.amount::bigint
        from refunds f join payments p on p.id=f.payment_id join bookings k on k.id=p.booking_id join rooms r on r.id=k.room_id
        where f.status='confirmed' and f.confirmed_at>=${a} and f.confirmed_at<${b} and (${branch}::int is null or r.branch_id=${branch})
        union all
        select (created at time zone 'Asia/Jakarta')::date, 0::bigint, amount::bigint
        from expenses where created>=${a} and created<${b} and (${branch}::int is null or branch_id=${branch})
      ) select day::text, sum(income)::text as income, sum(expense)::text as expense from entries group by day order by day`;
    } else if (type === 'revenue') {
      rows = await s`with paid as (
        select (p.updated_at at time zone 'Asia/Jakarta')::date as day, p.amount::bigint as gross, 0::bigint as refund
        from payments p join bookings k on k.id=p.booking_id join rooms r on r.id=k.room_id
        where p.status in ('paid','refunded') and p.updated_at>=${a} and p.updated_at<${b} and (${branch}::int is null or r.branch_id=${branch})
        union all
        select (f.confirmed_at at time zone 'Asia/Jakarta')::date, 0::bigint, f.amount::bigint
        from refunds f join payments p on p.id=f.payment_id join bookings k on k.id=p.booking_id join rooms r on r.id=k.room_id
        where f.status='confirmed' and f.confirmed_at>=${a} and f.confirmed_at<${b} and (${branch}::int is null or r.branch_id=${branch})
      ) select day::text, sum(gross)::text as gross, sum(refund)::text as refund, (sum(gross)-sum(refund))::text as net from paid group by day order by day`;
    } else if (type === 'bookings') {
      rows = await s`select (b.starts at time zone 'Asia/Jakarta')::date::text as day, r.branch_id::text,
        count(*)::text as total,
        count(*) filter (where b.status='pending')::text as pending,
        count(*) filter (where b.status='confirmed')::text as confirmed,
        count(*) filter (where b.status='occupied')::text as occupied,
        count(*) filter (where b.status='completed')::text as completed,
        count(*) filter (where b.status='cancelled')::text as cancelled,
        count(*) filter (where b.status='expired')::text as expired
        from bookings b join rooms r on r.id=b.room_id
        where b.starts>=${a} and b.starts<${b} and (${branch}::int is null or r.branch_id=${branch})
        group by day, r.branch_id order by day, r.branch_id`;
    } else if (type === 'payments') {
      rows = await s`select (p.updated_at at time zone 'Asia/Jakarta')::date::text as day,
        count(*) filter (where p.status='paid')::text as paid_count,
        coalesce(sum(p.amount) filter (where p.status='paid'),0)::text as paid_amount,
        count(*) filter (where p.status='paid' and p.amount < k.total)::text as dp_count,
        coalesce(sum(p.amount) filter (where p.status='paid' and p.amount < k.total),0)::text as dp_amount,
        count(*) filter (where p.status='paid' and p.amount >= k.total)::text as full_count,
        coalesce(sum(p.amount) filter (where p.status='paid' and p.amount >= k.total),0)::text as full_amount,
        count(*) filter (where p.status='expired')::text as expired_count
        from payments p join bookings k on k.id=p.booking_id join rooms r on r.id=k.room_id
        where p.updated_at>=${a} and p.updated_at<${b} and (${branch}::int is null or r.branch_id=${branch})
        group by day order by day`;
    } else if (type === 'refunds') {
      rows = await s`select (f.confirmed_at at time zone 'Asia/Jakarta')::date::text as day,
        count(*)::text as count, coalesce(sum(f.amount),0)::text as amount
        from refunds f join payments p on p.id=f.payment_id join bookings k on k.id=p.booking_id join rooms r on r.id=k.room_id
        where f.status='confirmed' and f.confirmed_at>=${a} and f.confirmed_at<${b} and (${branch}::int is null or r.branch_id=${branch})
        group by day order by day`;
    } else if (type === 'fnb') {
      rows = await s`select (i.created at time zone 'Asia/Jakarta')::date::text as day,
        count(*)::text as lines, coalesce(sum(i.qty),0)::text as qty, coalesce(sum(i.qty*i.price),0)::text as amount
        from booking_items i join bookings k on k.id=i.booking_id join rooms r on r.id=k.room_id
        where i.created>=${a} and i.created<${b} and (${branch}::int is null or r.branch_id=${branch})
        group by day order by day`;
    } else if (type === 'occupancy') {
      rows = await s`with days as (
        select generate_series(${a}::timestamptz, ${b}::timestamptz - interval '1 day', interval '1 day') as day
      ), room_days as (
        select d.day, r.id as room_id, r.branch_id
        from days d cross join rooms r
        where r.active and (${branch}::int is null or r.branch_id=${branch})
      ), booked as (
        select rd.day, rd.branch_id,
          coalesce(sum(
            case when b.id is not null then
              extract(epoch from (least(b.ends, rd.day + interval '1 day') - greatest(b.starts, rd.day)))
            end
          ),0)::bigint as booked_seconds
        from room_days rd
        left join bookings b on b.room_id=rd.room_id and b.status in ('confirmed','occupied','completed')
          and b.starts < rd.day + interval '1 day'
          and b.ends > rd.day
        group by rd.day, rd.branch_id
      ), caps as (
        select d.day, br.id as branch_id,
          (select count(*) from rooms r where r.branch_id=br.id and r.active) as room_count,
          case when br.opens_min=br.closes_min then 1440 else (br.closes_min - br.opens_min + 1440) % 1440 end as open_minutes
        from days d cross join branches br
        where (${branch}::int is null or br.id=${branch})
      )
      select (b.day at time zone 'Asia/Jakarta')::date::text as day, b.branch_id::text,
        (b.booked_seconds/60)::text as booked_minutes,
        (c.room_count * c.open_minutes)::text as capacity_minutes,
        case when c.room_count * c.open_minutes = 0 then '0'
          else round(100.0 * b.booked_seconds / 60 / (c.room_count * c.open_minutes), 1)::text end as occupancy_percent
      from booked b join caps c on c.day=b.day and c.branch_id=b.branch_id
      order by b.day, b.branch_id`;
    } else if (type === 'stock') {
      rows = await s`select id::text, name, price::text, stock::text, branch_id::text
        from menu_items where (${branch}::int is null or branch_id=${branch}) order by branch_id, name`;
    }
    return Response.json({type, from, to, rows}, {headers: {'Cache-Control': 'no-store'}});
  } catch {
    return Response.json({error: 'Gagal menyusun laporan'}, {status: 500});
  }
}
