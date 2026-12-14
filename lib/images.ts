import {put,del} from '@vercel/blob';
import sharp from 'sharp';
export async function uploadImage(file:File,folder:string){
 if(!file.size||file.size>2000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Gambar tidak valid');
 const image=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:16000000});
 const meta=await image.metadata();if(!['jpeg','png','webp'].includes(meta.format||''))throw Error('Format gambar tidak valid');
 const buffer=await image.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:78}).toBuffer();
 return (await put(folder+'/'+crypto.randomUUID()+'.webp',buffer,{access:'public',contentType:'image/webp'})).url;
}
export async function removeUnusedImage(url:string|null){if(!url)return;const {db}=await import('./db');const [ref]=await db()`select 1 from rooms where image=${url} union all select 1 from settings where value=${url} limit 1`;if(!ref)await del(url);}
