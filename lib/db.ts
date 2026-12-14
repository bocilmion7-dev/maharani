import postgres from 'postgres';import {drizzle} from 'drizzle-orm/postgres-js';
let client:ReturnType<typeof postgres>;export function db(){if(!process.env.DATABASE_URL)throw Error('DATABASE_URL belum diatur');return client??=postgres(process.env.DATABASE_URL,{max:3,prepare:false});}export function orm(){return drizzle(db());}
