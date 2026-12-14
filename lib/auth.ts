import {timingSafeEqual,scryptSync,randomBytes} from 'node:crypto';
import {db} from './db';
export function hashPassword(p:string){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex')}
export function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
export function verifyPassword(p:string,h:string){const [s,v]=h.split(':');return /^[a-f0-9]{32}$/.test(s??'')&&/^[a-f0-9]{128}$/.test(v??'')&&equal(scryptSync(p,s,64).toString('hex'),v)}
export async function auth(_r:Request){try{const {authSession}=await import('../auth');const session=await authSession();const username=session?.user?.name;if(!username)return null;if(username==='root'&&!process.env.ADMIN_PASSWORD)return null;if(username==='root')return {user:username,role:'superadmin',branch:null};const [staff]=await db()`select role,branch_id from staff where username=${username} and active`;return staff?.branch_id?{user:username,role:staff.role,branch:staff.branch_id}:null}catch{return null}}
