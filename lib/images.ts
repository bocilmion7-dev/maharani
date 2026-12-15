import {put, del} from '@vercel/blob';
import sharp from 'sharp';
import {eq} from 'drizzle-orm';
import {orm} from './db';
import {rooms, settings} from '../db/schema';

export async function uploadImage(file: File, folder: string) {
  if (!file.size || file.size > 2000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('Gambar tidak valid');
  const image = sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels: 16000000});
  const meta = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format || '')) throw Error('Format gambar tidak valid');
  const buffer = await image.rotate().resize({width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true}).webp({quality: 78}).toBuffer();
  return (await put(folder + '/' + crypto.randomUUID() + '.webp', buffer, {access: 'public', contentType: 'image/webp'})).url;
}

export async function removeUnusedImage(url: string | null) {
  if (!url || url.startsWith('/')) return;
  const o = orm();
  const roomRef = await o.select({id: rooms.id}).from(rooms).where(eq(rooms.image, url)).limit(1);
  if (roomRef.length) return;
  const settingRef = await o.select({key: settings.key}).from(settings).where(eq(settings.value, url)).limit(1);
  if (settingRef.length) return;
  await del(url);
}

