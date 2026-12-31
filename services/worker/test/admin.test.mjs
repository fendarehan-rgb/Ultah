import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const env = {
  SUPABASE_URL:'https://db.test', SUPABASE_PUBLISHABLE_KEY:'public-test',
  SUPABASE_SERVICE_KEY:'private-test', SUPABASE_MEDIA_BUCKET:'test-media', ADMIN_USER_ID:'allowed'
};
const id='a'.repeat(32);
const record={
  id, invoice_code:'SP-20261201-12345678', fields:{nama:'Nadia',dari:'Dina',order:{harga:7000,whatsapp:'08123'}},
  status:'pending',slug:'nadia',created_at:'2020-01-01T00:00:00Z',manage_token:'hidden-test'
};
function call(path,token='admin',bindings=env,method='GET'){
  const headers=token?{Authorization:'Bearer '+token}:{};
  return worker.fetch(new Request('https://store.test/api/admin/'+path,{headers,method}),bindings);
}
function backend(t,rows=[record]){
  const calls=[];
  t.mock.method(globalThis,'fetch',async (input,options)=>{
    const url=new URL(input),headers=new Headers(options.headers);
    if (url.pathname !== '/rest/v1/orders') assert.equal(options.redirect,'manual','Workers mendukung manual tanpa flag fetch_redirect_error');
    if(url.pathname==='/auth/v1/user'){
      assert.equal(headers.get('apikey'),'public-test');
      const auth=headers.get('authorization');
      if(auth==='Bearer expired')return Response.json({},{status:401});
      return Response.json({id:auth==='Bearer admin'?'allowed':'other'});
    }
    assert.equal(headers.get('Authorization'),'Bearer private-test');
    calls.push(url);
    if(url.pathname==='/rest/v1/orders')return Response.json(rows);
    assert.equal(url.pathname,'/storage/v1/object/test-media/o/'+id+'/foto1');
    return new Response('file',{headers:{'Content-Type':'image/jpeg'}});
  });
  return calls;
}
test('admin terkunci tanpa konfigurasi, sesi valid dan ID yang sesuai',async t=>{
  const calls=backend(t);
  assert.equal((await call('orders','admin',{...env,ADMIN_USER_ID:''})).status,503);
  assert.equal((await call('orders','admin',{...env,SUPABASE_SERVICE_KEY:''})).status,503);
  assert.deepEqual(await (await call('config',null)).json(),{url:env.SUPABASE_URL,key:'public-test'});
  assert.equal((await call('orders',null)).status,401);
  assert.equal((await call('orders','expired')).status,401);
  assert.equal((await call('orders/'+id,'user')).status,403);
  assert.equal((await call('orders/'+id+'/media/foto1','user')).status,403);
  assert.equal((await call('orders','admin',env,'POST')).status,405);
  assert.equal(calls.length,0);
});
test('pencarian dan filter dikerjakan di Supabase, daftar dibatasi tanpa token dan kontak',async t=>{
  const calls=backend(t,Array(21).fill(record));
  const res=await call('orders?invoice=SP-2026&page=2&status=expired');
  const data=await res.json();
  assert.equal(data.more,true);
  assert.equal(data.orders.length,20);
  assert.equal(data.orders[0].status,'expired');
  assert.doesNotMatch(JSON.stringify(data),/hidden-test|08123|nadia\/|manage_token/);
  const q=calls[0].searchParams;
  assert.equal(q.get('invoice_code'),'ilike.*SP-2026*');
  assert.equal(q.get('offset'),'20');
  assert.equal(q.get('status'),'eq.pending');
  assert.match(q.get('created_at'),/^lt\./);
  assert.equal((await call('orders?invoice=*')).status,400);
  assert.equal((await call('orders?status=invalid')).status,400);
  assert.equal((await call('orders?page=-2')).status,400);
});
test('detail hanya menampilkan link terbit untuk pesanan lunas',async t=>{
  const rows=[record];
  const calls=backend(t,rows);
  const detail=await (await call('orders/'+id)).json();
  assert.equal(calls[0].searchParams.get('id'),'eq.'+id);
  assert.equal(detail.site,null);
  assert.equal(detail.whatsapp,'08123');
  assert.doesNotMatch(JSON.stringify(detail),/hidden-test|private-test/);
  rows[0]={...record,status:'paid'};
  assert.equal((await (await call('orders/'+id)).json()).site,'/u/nadia');
  rows.pop();
  assert.equal((await call('orders/'+id)).status,404);
});
test('akses media pending oleh admin terbatas ke slot valid tanpa cache publik',async t=>{
  backend(t);
  const res=await call('orders/'+id+'/media/foto1');
  assert.equal(await res.text(),'file');
  assert.match(res.headers.get('Cache-Control'),/no-store/);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),null);
  assert.equal((await call('orders/'+id+'/media/other')).status,404);
});

test('konfigurasi admin menyebut nama variabel yang hilang tanpa nilainya',async t=>{
  const calls=backend(t);
  for(const name of ['ADMIN_USER_ID','SUPABASE_SERVICE_KEY','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY']){
    const res=await call('config',null,{...env,[name]:'   '});
    assert.equal(res.status,503);
    const {error}=await res.json();
    assert.ok(error.includes(name));
    assert.doesNotMatch(error,/private-test|public-test|allowed|db\.test/);
  }
  const res=await call('config',null,{...env,ADMIN_USER_ID:undefined,SUPABASE_SERVICE_KEY:undefined});
  assert.match((await res.json()).error,/ADMIN_USER_ID, SUPABASE_SERVICE_KEY/);
  assert.equal(calls.length,0);
});

test('kunci sb_secret hanya dikirim sebagai apikey, sesi pengguna tetap Bearer',async t=>{
  const key='sb_secret_mock';
  const received=[];
  t.mock.method(globalThis,'fetch',async (input,options)=>{
    const path=new URL(input).pathname;
    const headers=new Headers(options.headers);
    received.push([path,headers.get('apikey'),headers.get('authorization')]);
    if(path==='/auth/v1/user')return Response.json({id:env.ADMIN_USER_ID});
    if(path==='/rest/v1/orders')return Response.json([{...record,fields:null}]);
    return new Response('file',{headers:{'Content-Type':'image/jpeg'}});
  });
  const res=await call('orders/'+id+'/media/foto1','admin',{...env,SUPABASE_SERVICE_KEY:' '+key+' '});
  assert.equal(res.status,200);
  assert.deepEqual(received,[
    ['/auth/v1/user','public-test','Bearer admin'],
    ['/rest/v1/orders',key,null],
    ['/storage/v1/object/test-media/o/'+id+'/foto1',key,null]
  ]);
});

test('masalah sesi dibedakan dari kegagalan membaca pesanan, tanpa membocorkan respons Supabase',async t=>{
  let auth=true, failure;
  t.mock.method(globalThis,'fetch',async input=>{
    if(new URL(input).pathname==='/auth/v1/user'){
      if(!auth)throw new Error('private-test');
      return Response.json({id:env.ADMIN_USER_ID});
    }
    return failure();
  });
  for(const [status,code,pattern] of [
    [401,'PGRST301',/SUPABASE_SERVICE_KEY/],
    [403,'42501',/service_role/],
    [400,'42703',/skema/],
    [503,'',/Sesi admin valid/]
  ]){
    failure=()=>Response.json({message:'private-test',code},{status});
    const res=await call('orders');
    assert.equal(res.status,502);
    const {error}=await res.json();
    assert.match(error,pattern);
    assert.doesNotMatch(error,/private-test/);
  }
  auth=false;
  const res=await call('orders');
  assert.equal(res.status,502);
  assert.match((await res.json()).error,/Supabase Auth/);
});
