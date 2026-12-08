
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import { verify, json } from './_auth.mjs';

const tables = new Set([
  'products',
  'product_images',
  'categories',
  'orders',
  'reviews',
  'store_settings'
]);

export async function handler(event) {
  if (!verify(event)) {
    return json(401, { error: 'Please sign in again.' });
  }

  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(event.httpMethod)) {
    return json(405, { error: 'Method not allowed' });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return json(500, {
      error: 'Server Supabase environment variables are missing.'
    });
  }

  const db = createClient(url, key, {
    auth: { persistSession: false }
  });

  try {
    // IMAGE UPLOAD
    if (event.path.endsWith('/upload')) {
      if (event.httpMethod !== 'POST') {
        return json(405, { error: 'Method not allowed' });
      }

      const body = JSON.parse(event.body || '{}');
      const { filename, contentType, base64 } = body;

      if (
        !filename ||
        !/^image\/(jpeg|png|webp|avif)$/.test(contentType) ||
        !base64
      ) {
        return json(400, { error: 'Unsupported image.' });
      }

      const buffer = Buffer.from(base64, 'base64');

      if (buffer.length > 8 * 1024 * 1024) {
        return json(413, {
          error: 'Image must be 8MB or smaller.'
        });
      }

      const ext = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/avif': 'avif'
      }[contentType];

      // Generate a unique image filename
      const path = `admin/${Date.now()}-${crypto.randomUUID()}.${ext}`;

      const { error } = await db.storage
        .from('store-media')
        .upload(path, buffer, {
          contentType,
          upsert: false,
          cacheControl: '3600'
        });

      if (error) throw error;

      const { data } = db.storage
        .from('store-media')
        .getPublicUrl(path);

      return json(200, {
        url: data.publicUrl,
        path
      });
    }

    const body = event.body ? JSON.parse(event.body) : {};
    const table = body.table || event.queryStringParameters?.table;

    if (!tables.has(table)) {
      return json(400, { error: 'Unsupported table.' });
    }

    let q = db.from(table);

    // FETCH RECORDS
    if (event.httpMethod === 'GET') {
      q = q.select(
        table === 'products'
          ? '*,categories(name),product_images(*)'
          : '*'
      );

      if (table === 'products') {
        q = q.order('created_at', { ascending: false });
      } else if (table === 'store_settings') {
        q = q.order('updated_at', { ascending: false });
      } else {
        q = q.order('created_at', { ascending: false }).limit(300);
      }

      const { data, error } = await q;

      if (error) throw error;

      return json(200, { data });
    }

    // CREATE RECORD
    if (event.httpMethod === 'POST') {
      const write = table === 'store_settings'
        ? q.upsert(body.data, { onConflict: 'key' })
        : q.insert(body.data);

      const { data, error } = await write.select().single();

      if (error) throw error;

      return json(200, { data });
    }

    // UPDATE RECORD
    if (event.httpMethod === 'PATCH') {
      const { id, data } = body;

      if (!id) {
        return json(400, { error: 'Missing record id.' });
      }

      const { data: result, error } = await q
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      return json(200, { data: result });
    }

    // DELETE RECORD
    if (event.httpMethod === 'DELETE') {
      const { id } = body;

      if (!id) {
        return json(400, { error: 'Missing record id.' });
      }

      const { error } = await q.delete().eq('id', id);

      if (error) throw error;

      return json(200, { ok: true });
    }
  } catch (e) {
    console.error('Admin API error:', e);

    return json(400, {
      error: e.message || 'Request failed.'
    });
  }
}






// import {createClient} from '@supabase/supabase-js';
// import crypto from 'node:crypto';
// import {verify,json} from './_auth.mjs';
// const tables=new Set(['products','product_images','categories','orders','reviews','store_settings']);
// export async function handler(event){ if(!verify(event)) return json(401,{error:'Please sign in again.'}); if(!['GET','POST','PATCH','DELETE'].includes(event.httpMethod)) return json(405,{error:'Method not allowed'}); const url=process.env.SUPABASE_URL; const key=process.env.SUPABASE_SERVICE_ROLE_KEY; if(!url||!key) return json(500,{error:'Server Supabase environment variables are missing.'}); const db=createClient(url,key,{auth:{persistSession:false}}); try {
//  if(event.path.endsWith('/upload')) { if(event.httpMethod!=='POST') return json(405,{error:'Method not allowed'}); const body=JSON.parse(event.body||'{}'); const {filename,contentType,base64}=body; if(!filename||!/^image\/(jpeg|png|webp|avif)$/.test(contentType)||!base64) return json(400,{error:'Unsupported image.'}); const buffer=Buffer.from(base64,'base64'); if(buffer.length>8*1024*1024)return json(413,{error:'Image must be 8MB or smaller.'}); const ext=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'})[contentType]; const path=`admin/${Date.now()}-${cryptoRandom()}.${ext}`; const {error}=await db.storage.from('store-media').upload(path,buffer,{contentType,upsert:false,cacheControl:'3600'}); if(error)throw error; const {data}=db.storage.from('store-media').getPublicUrl(path); return json(200,{url:data.publicUrl,path}); }
//  const body=event.body?JSON.parse(event.body):{}; const table=body.table||event.queryStringParameters?.table; if(!tables.has(table))return json(400,{error:'Unsupported table.'}); let q=db.from(table);
//  if(event.httpMethod==='GET'){ q=q.select(table==='products'?'*,categories(name),product_images(*)':'*'); if(table==='products') q=q.order('created_at',{ascending:false});
//  else if(table==='store_settings') q=q.order('updated_at',{ascending:false});
//  else q=q.order('created_at',{ascending:false}).limit(300); const {data,error}=await q; if(error)throw error; return json(200,{data}); }
//  if(event.httpMethod==='POST'){
//    const write = table==='store_settings'
//      ? q.upsert(body.data,{onConflict:'key'})
//      : q.insert(body.data);
//    const {data,error}=await write.select().single();
//    if(error)throw error;
//    return json(200,{data});
//  }
//  if(event.httpMethod==='PATCH'){ const {id,data}=body; if(!id)return json(400,{error:'Missing record id.'}); const {data:result,error}=await q.update(data).eq('id',id).select().single(); if(error)throw error; return json(200,{data:result}); }
//  if(event.httpMethod==='DELETE'){ const {id}=body; if(!id)return json(400,{error:'Missing record id.'}); const {error}=await q.delete().eq('id',id); if(error)throw error; return json(200,{ok:true}); }
//  }catch(e){return json(400,{error:e.message||'Request failed.'});} }
