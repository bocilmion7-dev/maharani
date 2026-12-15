import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import {db} from './lib/db';
import {equal, verifyPassword} from './lib/auth';
import {hitRateLimit, clientIp} from './lib/rate-limit';
import {z} from 'zod';
import {randomBytes} from 'node:crypto';

const isProd = process.env.NODE_ENV === 'production';

export const {handlers, auth: authSession} = NextAuth({
  callbacks: {
    jwt: async ({token, user}) => {
      if (user) {
        const name = typeof user.name === 'string' ? user.name : null;
        if (name) {
          const sid = randomBytes(32).toString('hex');
          await db()`insert into admin_sessions(id,username,expires) values(${sid},${name},now()+interval '8 hours')`;
          token.sid = sid;
          token.name = name;
        }
      }
      const sid = token.sid;
      const name = token.name;
      if (typeof sid !== 'string' || typeof name !== 'string') return null;
      const [active] = await db()`select id from admin_sessions where id=${sid} and username=${name} and expires>now() and (username='root' or exists(select 1 from staff where staff.username=admin_sessions.username and staff.active))`;
      return active ? token : null;
    }
  },
  events: {
    signOut: async message => {
      if ('token' in message && typeof message.token?.sid === 'string') {
        await db()`delete from admin_sessions where id=${message.token.sid}`;
      }
    }
  },
  secret: process.env.AUTH_SECRET,
  trustHost: process.env.AUTH_TRUST_HOST === 'true' || !!process.env.VERCEL,
  session: {strategy: 'jwt', maxAge: 28800},
  jwt: {maxAge: 28800},
  cookies: {
    sessionToken: {
      options: {httpOnly: true, sameSite: 'strict', secure: isProd, path: '/', maxAge: 28800}
    },
    csrfToken: {
      options: {httpOnly: true, sameSite: 'strict', secure: isProd, path: '/'}
    },
    callbackUrl: {
      options: {httpOnly: true, sameSite: 'strict', secure: isProd, path: '/'}
    }
  },
  providers: [Credentials({
    credentials: {username: {}, password: {}},
    authorize: async (credentials, request) => {
      const parsed = z.object({
        username: z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_.-]+$/),
        password: z.string().min(1).max(256)
      }).safeParse(credentials);
      if (!parsed.success) return null;
      const {username, password} = parsed.data;
      try {
        if (request instanceof Request) {
          const ipOk = await hitRateLimit('login-ip:' + clientIp(request), 30, 15);
          if (!ipOk) return null;
        }
      } catch {
        // Rate-limit table unavailable: fall back to username limiter below.
      }
      const s = db();
      const [limit] = await s`insert into login_attempts(username,attempts,window_start) values(${username},1,now())
        on conflict(username) do update set
          attempts=case when login_attempts.window_start<now()-interval '15 minutes' then 1 else login_attempts.attempts+1 end,
          window_start=case when login_attempts.window_start<now()-interval '15 minutes' then now() else login_attempts.window_start end
        returning attempts`;
      if (limit.attempts > 10) return null;
      let role: string | undefined;
      if (username === 'root') {
        if (process.env.ADMIN_PASSWORD && equal(password, process.env.ADMIN_PASSWORD)) role = 'superadmin';
      } else {
        const [u] = await s`select role,password_hash from staff where username=${username} and active`;
        if (u && verifyPassword(password, u.password_hash)) role = u.role;
      }
      if (!role) return null;
      await s`delete from login_attempts where username=${username}`;
      return {id: username, name: username};
    }
  })],
  pages: {signIn: '/admin'}
});
