'use strict';
const byId = id => document.getElementById(id);
const labels = {pending:'Menunggu',paid:'Lunas',completed:'Lunas · Selesai',processing:'Lunas · Diproses',expired:'Kedaluwarsa',cancelled:'Dibatalkan'};
const date = value => value ? new Date(value).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'}) : '—';
const price = n => n == null ? '—' : 'Rp '+Number(n).toLocaleString('id-ID');
const el = (tag,text) => {
  const node=document.createElement(tag);
  node.textContent=text || '—';
  return node;
};
let config, token, page=1, filter={}, listRequest, detailRequest, expiry;
const urls=[];
const dialog=byId('detail');

function clearDetail(){
  detailRequest?.abort();
  urls.splice(0).forEach(url=>URL.revokeObjectURL(url));
  byId('content').replaceChildren();
  byId('title').textContent='Detail pesanan';
}
function logout(message=''){
  clearTimeout(expiry);
  listRequest?.abort();
  clearDetail();
  dialog.close();
  token=null;
  byId('orders').hidden=byId('exit').hidden=true;
  byId('login').hidden=false;
  byId('login').reset();
  byId('filters').reset();
  byId('list').replaceChildren();
  byId('login-error').textContent=message;
}
async function request(path,signal,media=false){
  const res=await fetch('/api/admin/'+path,{
    signal,cache:'no-store',headers:token?{Authorization:'Bearer '+token}:{}
  });
  if(!res.ok){
    const data=await res.json().catch(()=>({}));
    const message=data.error||'Permintaan gagal. Coba lagi.';
    if(res.status===401||res.status===403) logout(message);
    throw new Error(message);
  }
  return media?res.blob():res.json();
}
byId('login').onsubmit=async event=>{
  event.preventDefault();
  const submit=event.target.querySelector('button');
  submit.disabled=true;
  byId('login-error').textContent='Memeriksa akun…';
  try{
    config=await request('config');
    const auth=await fetch(config.url+'/auth/v1/token?grant_type=password',{
      method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},
      body:JSON.stringify({email:byId('email').value.trim(),password:byId('password').value})
    });
    if(!auth.ok) throw new Error('Gagal masuk. Periksa email dan kata sandi.');
    const session=await auth.json();
    token=session.access_token;
    expiry=setTimeout(()=>logout('Sesi berakhir. Masuk kembali.'),session.expires_in*1000);
    filter={};
    await load(1);
  }catch(e){logout(e.message)}
  finally{submit.disabled=false;byId('password').value=''}
};
byId('exit').onclick=()=>{
  fetch(config.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+token}}).catch(()=>{});
  logout();
};
window.addEventListener('pagehide',()=>logout());

async function load(n){
  listRequest?.abort();
  listRequest=new AbortController();
  const {signal}=listRequest;
  const list=byId('list');
  list.replaceChildren();
  byId('prev').disabled=byId('next').disabled=true;
  byId('result').textContent='Memuat pesanan…';
  try{
    const data=await request('orders?'+new URLSearchParams({...filter,page:n}),signal);
    if(signal.aborted)return;
    byId('login').hidden=true;
    byId('orders').hidden=byId('exit').hidden=false;
    byId('result').textContent=data.orders.length?'Terbaru dahulu · '+data.orders.length+' pesanan pada halaman ini':'Tidak ada pesanan yang cocok.';
    for(const o of data.orders){
      const row=document.createElement('button');
      row.className='order';
      const status=el('span',labels[o.status]);
      status.className='badge '+o.status;
      row.append(el('strong',o.invoice),el('span',o.sender+' → '+o.recipient),el('strong',price(o.amount)),status,el('small',date(o.created)));
      row.onclick=()=>openDetail(o.id);
      list.append(row);
    }
    page=n;
    byId('page').textContent='Halaman '+page;
    byId('prev').disabled=page===1;
    byId('next').disabled=!data.more;
  }catch(e){
    if(signal.aborted)return;
    if(!byId('login').hidden)throw e;
    byId('result').textContent=e.message;
  }
}
byId('filters').onsubmit=e=>{
  e.preventDefault();
  filter={invoice:byId('invoice').value.trim(),status:byId('status').value};
  load(1);
};
byId('status').onchange=()=>byId('filters').requestSubmit();
byId('refresh').onclick=()=>load(page);
byId('prev').onclick=()=>load(page-1);
byId('next').onclick=()=>load(page+1);
byId('close').onclick=()=>dialog.close();
dialog.onclose=clearDetail;

async function openDetail(id){
  clearDetail();
  detailRequest=new AbortController();
  const {signal}=detailRequest;
  const box=byId('content');
  box.textContent='Memuat…';
  dialog.showModal();
  try{
    const o=await request('orders/'+id,signal);
    if(signal.aborted)return;
    byId('title').textContent=o.invoice;
    const dl=document.createElement('dl');
    box.replaceChildren(dl);
    for(const [label,value] of [
      ['Status',labels[o.status]],['Total',price(o.amount)],['Dibuat',date(o.created)],
      ['Dibayar',date(o.paidAt)],['Pembayaran',[o.provider,o.method].filter(Boolean).join(' · ')],
      ['Pengirim',o.sender],['WhatsApp',o.whatsapp],['Penerima',o.recipient],
      ['Template',o.template],['Paket',o.package],['Tambahan',o.addons?.join(', ')],
      ['Tanggal momen',o.date],['Link pilihan',o.requested],['Catatan lagu',o.song],
      ['Pembuka',o.intro],['Ucapan',o.message],['Sebelum video',o.videoText],['Penutup',o.ending]
    ])dl.append(el('dt',label),el('dd',value));
    if(o.site){
      const link=el('a','Buka ucapan ↗');
      link.href=o.site;
      link.target='_blank';
      link.rel='noopener noreferrer';
      box.prepend(link);
    }
    box.append(el('h3','Media pelanggan'));
    const viewer=document.createElement('div');
    let selected;
    for(const m of o.media){
      const btn=el('button',m.label);
      btn.onclick=async()=>{
        selected?.abort();
        selected=new AbortController();
        const current=AbortSignal.any([signal,selected.signal]);
        viewer.textContent='Memuat '+m.label+'…';
        urls.splice(0).forEach(url=>URL.revokeObjectURL(url));
        try{
          const file=await request('orders/'+id+'/media/'+m.slot,current,true);
          if(current.aborted)return;
          const media=document.createElement(m.kind==='image'?'img':m.kind);
          const url=URL.createObjectURL(file);
          urls.push(url);
          media.src=url;
          media.controls=true;
          media.alt=m.label;
          media.onerror=()=>{if(!current.aborted)viewer.textContent='Format tidak didukung perangkat ini.'};
          viewer.replaceChildren(media);
        }catch(e){if(!current.aborted)viewer.textContent=e.message}
      };
      box.append(btn);
    }
    box.append(viewer);
  }catch(e){if(!signal.aborted)box.textContent=e.message}
}
