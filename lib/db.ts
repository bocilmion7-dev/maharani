import postgres from 'postgres';
import {drizzle} from 'drizzle-orm/postgres-js';

let client: ReturnType<typeof postgres> | undefined;

export function db() {
  if (!process.env.DATABASE_URL) throw Error('DATABASE_URL belum diatur');
  if (!client) {
    client = postgres(process.env.DATABASE_URL, {
      max: 3,
      prepare: false,
      connect_timeout: 10,
      idle_timeout: 30,
      onclose: () => {
        client = undefined;
      }
    });
  }
  return client;
}

export function orm() {
  return drizzle(db());
}
