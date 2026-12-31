(function(){
'use strict';
var C=window.SAMPAIKAN;if(!C)return;
function $(s,r){return(r||document).querySelector(s)}function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function rupiah(n){return'Rp '+String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function find(a,id){for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return a[0]}
function bySlot(a,slot){for(var i=0;i<a.length;i++)if(a[i].slot===slot)return a[i];return null}
function phone(s){var d=String(s).replace(/\D/g,'');if(d.indexOf('0')===0)d='62'+d.slice(1);else if(d.indexOf('8')===0)d='62'+d;if(d.indexOf('62')!==0||d.length<10||d.length>15)return'';return d}
function pretty(p){var r=String(p).replace(/^62/,'');return'+62 '+r.replace(/(\d{3})(\d{4})(\d+)/,'$1-$2-$3')}
function slugify(s){return String(s).toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]+/g,'').replace(/-{2,}/g,'-').replace(/^-+|-+$/g,'').slice(0,30)}
function copy(t,l){if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(function(){toast(l+' disalin')},function(){fallback(t,l)});else fallback(t,l)}
function fallback(t,l){var x=document.createElement('textarea');x.value=t;x.style.position='fixed';x.style.opacity='0';document.body.appendChild(x);x.select();try{document.execCommand('copy');toast(l+' disalin')}catch(e){toast(t)}document.body.removeChild(x)}
var timer,state={category:'all',templateId:C.defaults.template,packageId:C.defaults.package,method:'',order:null,editor:{nama:'',dari:'',intro:'Ada kado kecil buat kamu.',ucapan:'Selamat ulang tahun! Semoga harimu menyenangkan.',teksVideo:'Ada yang mau ku tunjukkan.',kataHadiah:'Terima kasih sudah jadi bagian dari ceritaku. Semoga semua harapanmu terwujud.'},editorMedia:{}};
function toast(m){var e=$('#toast');if(!e)return;e.textContent=m;e.classList.add('is-on');clearTimeout(timer);timer=setTimeout(function(){e.classList.remove('is-on')},3000)}
function bind(){var m={domain:C.domain,instagram:C.instagram,hours:C.hours};$$('[data-bind]').forEach(function(e){var k=e.getAttribute('data-bind');if(m[k])e.textContent=m[k]});var w=$('#foot-wa');if(w&&C.whatsappAdmin){w.textContent=pretty(C.whatsappAdmin);w.href='https://wa.me/'+C.whatsappAdmin}if(C.demoMode){var b=document.createElement('div');b.className='demo-bar';b.textContent='Mode uji coba: pembayaran masih simulasi dan kontak admin masih contoh. Jangan transfer uang.';document.body.insertBefore(b,document.body.firstChild)}}
function category(id){for(var i=0;i<C.categories.length;i++)if(C.categories[i].id===id)return C.categories[i].label;return''}
function renderChips(){var a=[{id:'all',label:'Semua'}].concat(C.categories.filter(c=>C.templates.some(t=>t.category===c.id)));$('#chips').innerHTML=a.map(function(c){return'<button type="button" class="chip" data-action="filter" data-cat="'+esc(c.id)+'" aria-pressed="'+(state.category===c.id)+'">'+esc(c.label)+'</button>'}).join('')}
function renderTemplates(){var a=C.templates.filter(function(t){return state.category==='all'||t.category===state.category});$('#template-grid').innerHTML=a.map(function(t){var p=isOrderPage()&&t.id===state.templateId;return'<article class="tpl'+(p?' is-picked':'')+'"><div class="tpl-top" style="background:'+esc(t.tone)+'"><small>'+esc(category(t.category))+'</small><h3>'+esc(t.name)+'</h3></div><div class="tpl-body"><p>'+esc(t.description)+'</p><ul class="ticks">'+t.features.map(function(f){return'<li>'+esc(f)+'</li>'}).join('')+'</ul><div class="row"><a class="btn btn-line btn-sm" href="/c/'+encodeURIComponent(t.id)+'" target="_blank" rel="noopener">Coba demo</a><button type="button" class="btn btn-solid btn-sm" data-action="pick" data-id="'+esc(t.id)+'">Gunakan template ini</button></div></div></article>'}).join('')}
function renderPackages(){$('#package-grid').innerHTML=C.packages.map(function(p){return'<article class="pkg'+(p.recommended?' is-rec':'')+'">'+(p.recommended?'<p class="pkg-tag">Direkomendasikan</p>':'')+'<h3>'+esc(p.name)+'</h3><p class="pkg-price" data-ticker-value="'+esc(String(p.price))+'">'+rupiah(p.price)+'</p><p class="fine">Sekali bayar</p><ul class="ticks">'+p.features.map(function(f){return'<li>'+esc(f)+'</li>'}).join('')+'</ul><button type="button" class="btn '+(p.recommended?'btn-solid':'btn-line')+'" data-action="pick-package" data-id="'+esc(p.id)+'">Pilih '+esc(p.name)+'</button></article>'}).join('');animatePriceTickers()}

function animatePriceTickers(){var els=$$('.pkg-price[data-ticker-value]');els.forEach(function(el){var value=String(el.getAttribute('data-ticker-value')||'0');var formatted=rupiah(Number(value));el.innerHTML=formatted.split('').map(function(ch,i){return'<span class="ticker-in" style="animation-delay:'+Math.min(i*35,420)+'ms">'+(ch===' '? '&nbsp;':esc(ch))+'</span>'}).join('')})}
function revealSections(){if(!('IntersectionObserver' in window))return;$$('.section-head,.steps,.grid-pkg,.faq').forEach(function(el){el.classList.add('reveal-on-scroll')});var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target)}})},{threshold:.12});$$('.reveal-on-scroll').forEach(function(el){io.observe(el)})}
function updateSummary(){var t=find(C.templates,state.templateId),p=find(C.packages,state.packageId),a=checked();$('#summary-template').textContent=t.name;$('#summary-package').textContent=p.name+' ('+rupiah(p.price)+')';$('#summary-addons').textContent=a.length?a.map(function(x){return x.name+' (+'+rupiah(x.price)+')'}).join(', '):'Tidak ada';$$('.js-total').forEach(function(e){e.textContent=rupiah(total())})}
function rememberChoice(){if(!isOrderPage())return;var u=new URL(location.href),a=checked().map(function(x){return x.id});u.searchParams.set('template',state.templateId);u.searchParams.set('package',state.packageId);if(a.length)u.searchParams.set('addons',a.join(','));else u.searchParams.delete('addons');history.replaceState(null,'',u)}
function checked(){return $$('#addons input:checked').map(function(e){return find(C.addons,e.value)})}
function total(){return find(C.packages,state.packageId).price+checked().reduce(function(n,a){return n+a.price},0)}
function renderSelects(){var t=$('#f-template'),p=$('#f-package');t.innerHTML=C.templates.map(function(x){return'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>'}).join('');p.innerHTML=C.packages.map(function(x){return'<option value="'+esc(x.id)+'">'+esc(x.name)+', '+rupiah(x.price)+'</option>'}).join('');t.value=state.templateId;p.value=state.packageId;t.addEventListener('change',function(){state.templateId=t.value;refreshPreview();updateSummary();rememberChoice()});p.addEventListener('change',function(){state.packageId=p.value;updateSummary();rememberChoice()})}
function renderAddons(){$('#addons').innerHTML=C.addons.map(function(a){return'<label class="check"><input type="checkbox" value="'+esc(a.id)+'"><span class="check-text"><b>'+esc(a.name)+'</b><span class="price">+'+rupiah(a.price)+'</span><small>'+esc(a.desc)+'</small></span></label>'}).join('');$('#addons').addEventListener('change',function(){updateSummary();rememberChoice()})}
function methods(){var p=C.payment||{},a=[];if(p.qris&&p.qris.image)a.push({id:'qris',title:'QRIS',note:'Semua e-wallet dan m-banking',label:'QRIS'});if(p.banks&&p.banks.length)a.push({id:'bank',title:'Transfer bank',note:p.banks.map(function(x){return x.bank}).join(' dan '),label:'Transfer bank'});if(p.ewallet&&p.ewallet.number)a.push({id:'ewallet',title:'E-wallet',note:p.ewallet.label,label:'E-wallet ('+p.ewallet.label+')'});return a}
function renderPayment(){var a=methods();$('#methods').innerHTML=a.map(function(m){return'<button type="button" class="method" data-action="method" data-method="'+m.id+'" aria-pressed="false"><b>'+esc(m.title)+'</b><small>'+esc(m.note)+'</small></button>'}).join('');if(a.length)selectMethod(a[0].id)}
function selectMethod(id){state.method=id;$$('.method').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-method')===id))})}
function showTab(id){$$('.tab').forEach(function(t){t.setAttribute('aria-selected',String(t.getAttribute('data-tab')===id))});['candle','envelope','confess'].forEach(function(k){var p=$('#panel-'+k);if(p)p.hidden=k!==id})}
function candle(){var f=$('#flame'),s=$('#candle-secret'),b=$('#candle-btn'),st=$('#candle-status'),off=!f.hidden;f.hidden=off;s.hidden=!off;b.textContent=off?'Nyalakan lagi':'Tiup lilin';st.textContent=off?'Lilin padam. Pesan rahasianya terbuka.':'Ketuk kue atau tombol di bawah untuk meniup lilin.';if(off)toast('Selamat ulang tahun!')}
function envelope(){var e=$('#envelope'),b=$('#envelope-btn'),open=e.classList.toggle('is-open');b.textContent=open?'Tutup amplop':'Buka segel surat';$('#env-date').textContent=new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}
function confess(ok){var r=$('#confess-result');r.hidden=!ok;$('#confess-actions').hidden=ok;if(ok)toast('Demo jawaban berhasil')}
function step(n,initial){
  const titles=['Tulis ucapanmu','Lengkapi detail pesanan','Konfirmasi pesanan','Invoice pesanan'];
  const paid=n===3&&state.order?.status==='paid';
  const title=paid?'Kadomu sudah terbit!':titles[n];
  $('#stage-title').textContent=title;
  document.title=title+' · Sampaikan';
  $('#stage-label').textContent=paid?'Selesai':'Langkah '+(n+1)+' dari 4';
  $$('#progress li').forEach((item,i)=>{
    item.classList.toggle('done',i<n||paid);
    if(i===n)item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
    $('#order-step-'+i).hidden=i!==n;
  });
  $('.order-grid').hidden=n===0;
  $('.summary').hidden=n===3;
  $('.order-grid').classList.toggle('receipt',n===3);
  $('#order-alert').textContent='';
  if(n===2){
    $('#upload-error').textContent='';
    $('[data-action=make-invoice]').textContent='Buat invoice';
    $('#media-status').textContent='';
    const rows=[['Penerima',state.editor.nama],['Pengirim',state.editor.dari],['WhatsApp',pretty(phone($('#f-whatsapp').value))],['Link pilihan','/u/'+(slugify($('#f-slug').value)||slugify(state.editor.nama)||'untuk-kamu')],['Media',Object.keys(state.editorMedia).length+' file'],['Total',rupiah(total())]];
    $('#review').innerHTML=rows.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('');
  }
  if(!initial){
    $('#stage-title').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
}
var EDITOR_FIELDS=[
{key:'nama',label:'Nama penerima',type:'text',max:40,location:'judul / kartu penerima'},
{key:'dari',label:'Nama pengirim',type:'text',max:40,location:'tanda tangan / pengirim'},
{key:'intro',label:'Kalimat pembuka',type:'text',max:80,location:'halaman pembuka'},
{key:'ucapan',label:'Ucapan utama',type:'textarea',max:200,location:'surat / kartu ucapan'},
{key:'teksVideo',label:'Kalimat sebelum video',type:'text',max:100,location:'tepat sebelum video'},
{key:'kataHadiah',label:'Pesan di akhir',type:'textarea',max:600,location:'halaman foto / penutup'}
];
var IMG_ACCEPT='image/jpeg,image/png,image/webp',AUD_ACCEPT='audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,audio/ogg,audio/wav,audio/x-wav',VID_ACCEPT='video/mp4,video/webm,video/quicktime',MB=1024*1024;
var EDITOR_MEDIA=[
{slot:'foto1',kind:'image',label:'Foto 1',location:'foto utama / polaroid pertama',accept:IMG_ACCEPT,max:6*MB},
{slot:'foto2',kind:'image',label:'Foto 2',location:'polaroid kedua',accept:IMG_ACCEPT,max:6*MB},
{slot:'foto3',kind:'image',label:'Foto 3',location:'polaroid ketiga',accept:IMG_ACCEPT,max:6*MB},
{slot:'lagu1',kind:'audio',label:'Lagu pembuka',location:'diputar dari awal sampai video',accept:AUD_ACCEPT,max:12*MB},
{slot:'video',kind:'video',label:'Video',location:'halaman video',accept:VID_ACCEPT,max:40*MB},
{slot:'lagu2',kind:'audio',label:'Lagu penutup',location:'diputar saat foto dan pesan akhir',accept:AUD_ACCEPT,max:12*MB}
];
function edApi(){var f=$('#template-editor-frame');try{return f&&f.contentWindow&&f.contentWindow.__editor||null}catch(e){return null}}
function fieldSpec(key){for(var i=0;i<EDITOR_FIELDS.length;i++)if(EDITOR_FIELDS[i].key===key)return EDITOR_FIELDS[i];return null}
function markPage(i){$$('#editor-pages button').forEach(function(b,k){b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',k===i?'true':'false')})}
function showPage(api,i){api.goto(i);markPage(i)}
function focusField(key){var api=edApi(),f=fieldSpec(key);if(!api||!f)return;showPage(api,api.pageOf('text',key));api.focus('text',key,f.label+' · '+f.location)}
function focusMedia(slot){var api=edApi(),m=bySlot(EDITOR_MEDIA,slot);if(!api||!m||m.kind!=='image')return;showPage(api,api.pageOf('media',slot));api.focus('media',slot)}
function renderEditorFields(){
var root=$('#editor-fields');if(!root)return;
root.innerHTML='<div class="editor-fields">'+EDITOR_FIELDS.map(function(f){var v=state.editor[f.key]||'',tag=f.type==='textarea'?'textarea':'input',extra=f.type==='textarea'?' rows="4"':' type="text"';return '<label class="field editor-field"><span class="lbl"><span>'+esc(f.label)+'</span><span class="editor-loc">'+esc(f.location)+'</span></span><'+tag+' class="input" id="editor-'+esc(f.key)+'" data-editor-field="'+esc(f.key)+'" maxlength="'+f.max+'"'+extra+'>'+((tag==='textarea')?esc(v):'')+'</'+tag+'></label>'}).join('')+'</div>';
$$('[data-editor-field]').forEach(function(input){var k=input.getAttribute('data-editor-field');input.value=state.editor[k]||'';if(k==='nama'||k==='dari'){input.required=true;input.placeholder=k==='nama'?'Contoh: Nadira':'Contoh: Raka'}input.addEventListener('focus',function(){focusField(k)});input.addEventListener('input',function(){state.editor[k]=input.value;var api=edApi();if(api){api.setText(k,input.value);api.focus('text',k,fieldSpec(k).label+' · '+fieldSpec(k).location)}})});
}
const mediaUrls={};
function mediaThumb(m,file){var t=$('[data-media-thumb="'+m.slot+'"]');if(!t)return;t.textContent='';t.classList.toggle('ico',m.kind!=='image');if(m.kind==='image'){var img=document.createElement('img');img.alt=m.label;img.src=mediaUrls[m.slot];t.appendChild(img)}else{t.textContent=m.kind==='audio'?'♪':'▶'}}
function renderEditorMedia(){
var root=$('#editor-media');if(!root)return;
root.innerHTML=EDITOR_MEDIA.map(function(m){var ph=m.kind==='image'?'Foto<br>'+m.slot.replace('foto',''):(m.kind==='audio'?'♪':'▶');return '<div class="editor-media-card" data-media-card="'+m.slot+'"><div class="editor-media-thumb'+(m.kind==='image'?'':' ico')+'" data-media-thumb="'+m.slot+'">'+ph+'</div><div class="editor-media-info"><strong>'+esc(m.label)+'</strong><small>'+esc(m.location)+' · maks '+formatBytes(m.max)+(m.kind==='audio'?' · opsional (kalau kosong dipakai lagu contoh)':' · wajib')+'</small><input type="file" class="editor-media-file" data-editor-media="'+m.slot+'" accept="'+esc(m.accept)+'"><span class="editor-media-name" data-media-name="'+m.slot+'"></span></div></div>'}).join('');
$$('[data-editor-media]').forEach(function(input){
input.addEventListener('focus',function(){focusMedia(input.getAttribute('data-editor-media'))});
const media=bySlot(EDITOR_MEDIA,input.dataset.editorMedia);
input.id='file-'+media.slot;
input.required=media.kind!=='audio';
input.setAttribute('aria-label',media.label);
input.addEventListener('change',function(){
  const slot=input.dataset.editorMedia,file=input.files[0],spec=bySlot(EDITOR_MEDIA,slot);
  const problem=validateMediaFile(file,spec);
  const card=input.closest('.editor-media-card');
  pendingUpload=null;
  if(mediaUrls[slot]){
    URL.revokeObjectURL(mediaUrls[slot]);
    delete mediaUrls[slot];
  }
  if(problem||!file){
    input.value='';
    delete state.editorMedia[slot];
    card.classList.remove('is-filled');
    $('[data-media-name="'+slot+'"]').textContent='';
    $('[data-media-thumb="'+slot+'"]').textContent=spec.label;
    if(spec.kind==='image')bindEditorPreview();
    if(problem)error(problem,input.id);
  }else{
    state.editorMedia[slot]=file;
    if(spec.kind==='image')mediaUrls[slot]=URL.createObjectURL(file);
    mediaThumb(spec,file);
    $('[data-media-name="'+slot+'"]').textContent=file.name;
    card.classList.add('is-filled');
    const api=edApi();
    if(api&&spec.kind==='image'){api.setMedia(slot,mediaUrls[slot]);focusMedia(slot)}
  }
  updateMediaCount();
});
});
updateMediaCount();
}
function updateMediaCount(){
  const required=EDITOR_MEDIA.filter(m=>m.kind!=='audio');
  $('#media-count').textContent=required.filter(m=>state.editorMedia[m.slot]).length+' dari '+required.length+' file wajib dipilih';
}
window.__sampaikanPick=function(kind,key){
if(kind==='media'){var inp=$('[data-editor-media="'+key+'"]');if(inp){var card=inp.closest('.editor-media-card');if(card)card.scrollIntoView({behavior:'smooth',block:'center'});inp.click()}}
else{var f=$('[data-editor-field="'+key+'"]');if(f){f.scrollIntoView({behavior:'smooth',block:'center'});f.focus()}}
};
function renderPageTabs(api){var root=$('#editor-pages');if(!root)return;root.hidden=!api;if(!api)return;root.innerHTML=api.pages.map(function(p,i){return '<button type="button" data-page="'+i+'">'+esc(p.label)+'</button>'}).join('');$$('#editor-pages button').forEach(function(b){b.addEventListener('click',function(){var api=edApi();if(api)showPage(api,+b.getAttribute('data-page'))})});markPage(0)}
function bindEditorPreview(){
var frame=$('#template-editor-frame');if(!frame)return;
window.__sampaikanReady=function(api){renderPageTabs(api);EDITOR_FIELDS.forEach(function(f){api.setText(f.key,state.editor[f.key]||'')});Object.keys(state.editorMedia).forEach(function(slot){var m=bySlot(EDITOR_MEDIA,slot);if(m&&m.kind==='image')api.setMedia(slot,mediaUrls[slot])});markPage(0)};
renderPageTabs(null);
frame.src='/c/'+encodeURIComponent(state.templateId)+'?editor=1';
}
function refreshPreview(){
  const t=find(C.templates,state.templateId);
  $('#editor-template-name').textContent=t.name;
  $('#editor-template-note').textContent='Ketuk teks atau foto untuk mengubahnya';
  bindEditorPreview();
}
function renderEditor(){renderEditorFields();renderEditorMedia();refreshPreview()}
function validateEditor(){
  for(const key of ['nama','dari']){
    if(!state.editor[key].trim())return error(key==='nama'?'Isi nama penerima.':'Isi nama pengirim.','editor-'+key);
  }
  for(const m of EDITOR_MEDIA){
    if(m.kind!=='audio'&&!state.editorMedia[m.slot])return error('Pilih '+m.label.toLowerCase()+' untuk melanjutkan.','file-'+m.slot);
  }
  return true;
}
function validate(){
  if(!phone($('#f-whatsapp').value))return error('Masukkan nomor WhatsApp aktif, misalnya 081234567890.','f-whatsapp');
  return true;
}
function error(message,id){
  if(!id){$('#order-alert').textContent=message;return false}
  const input=document.getElementById(id);
  const hint=document.createElement('small');
  hint.id=id+'-error';
  hint.className='field-error';
  hint.role='alert';
  hint.textContent=message;
  document.getElementById(hint.id)?.remove();
  input.after(hint);
  input.setAttribute('aria-invalid','true');
  input.setAttribute('aria-describedby',hint.id);
  input.addEventListener('input',()=>{
    hint.remove();
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  },{once:true});
  input.focus({preventScroll:true});
  input.scrollIntoView({block:'center'});
  return false;
}
function formatBytes(n){return n>=1024*1024?(n/1024/1024).toFixed(0)+' MB':Math.round(n/1024)+' KB'}
function validateMediaFile(file,spec){
if(!file)return'';if(!file.size)return spec.label+' kosong. Pilih file lain.';
if(file.size>spec.max)return spec.label+' terlalu besar. Maksimal '+formatBytes(spec.max)+'.';
var types=spec.accept.split(',');
if(types.indexOf(file.type)<0)return spec.label+' memiliki format yang tidak didukung.';
return'';
}
// Hanya selama tab terbuka. Mengganti file membatalkan percobaan sebelumnya.
let pendingUpload=null;
async function uploadMedia(attempt){
  const {id,manageToken}=attempt.data;
  const files=EDITOR_MEDIA.filter(m=>state.editorMedia[m.slot]);
  const status=$('#media-status');
  while(attempt.next<files.length){
    const spec=files[attempt.next];
    const file=state.editorMedia[spec.slot];
    status.textContent='Mengunggah '+spec.label+' ('+(attempt.next+1)+'/'+files.length+')…';
    const res=await fetch('/api/orders/'+encodeURIComponent(id)+'/media/'+spec.slot,{
      method:'PUT',headers:{'Content-Type':file.type,'X-Manage-Token':manageToken},body:file
    });
    if(!res.ok){
      if([403,404,409,410].includes(res.status))pendingUpload=null;
      const data=await res.json().catch(()=>({}));
      throw new Error(data.error||'Gagal mengunggah '+spec.label+'.');
    }
    attempt.next++;
  }
}
async function invoice(){
if(!validateEditor()){step(0);return}
if(!validate()){step(1);return}
$('#upload-error').textContent='';
$$('#order-step-2 button').forEach(b=>b.disabled=true);
var a=methods(),chosen=find(a,state.method),t=find(C.templates,state.templateId),p=find(C.packages,state.packageId),adds=checked().map(function(x){return x.name}),recipient=(state.editor.nama||'').trim(),sender=(state.editor.dari||'').trim(),message=(state.editor.ucapan||'').trim();
var o={method:state.method,invoiceNo:'',sender:sender,recipient:recipient,whatsapp:phone($('#f-whatsapp').value),slug:slugify($('#f-slug').value)||slugify(recipient)||'untuk-kamu',momentDate:$('#f-date').value||'Fleksibel',song:$('#f-song').value||'Pilihan admin',message:message,templateName:t.name,packageName:p.name,addons:adds.length?adds.join(', '):'Tidak ada',paymentLabel:chosen?chosen.label:'-',total:total()};
var btn=$('[data-action="make-invoice"]');if(btn){btn.disabled=true;btn.textContent='Menyimpan pesanan…'}
try{
var payload={template:t.backendId||t.id,fields:{nama:recipient,dari:sender,intro:state.editor.intro||'Ada kado kecil buat kamu.',ucapan:message||'Selamat ulang tahun! Semoga harimu menyenangkan.',teksVideo:state.editor.teksVideo||'Ada yang mau ku tunjukkan.',kataHadiah:state.editor.kataHadiah||'Terima kasih sudah jadi bagian dari ceritaku. Semoga semua harapanmu terwujud.',whatsapp:o.whatsapp,slug:o.slug,momentDate:o.momentDate,song:o.song,packageId:p.id,addons:checked().map(function(x){return x.id}),total:o.total}};
const body=JSON.stringify(payload);
if(!pendingUpload||pendingUpload.body!==body){
  const res=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body});
  const result=await res.json().catch(()=>({}));
  if(!res.ok||!result.id||!result.manageToken)throw new Error(result.error||'Gagal membuat pesanan.');
  pendingUpload={body,data:result,next:0};
}
const data=pendingUpload.data;
o.invoiceNo=data.invoice||data.id;o.orderId=data.id;o.token=data.manageToken;o.status=data.status;o.total=data.harga;o.templateId=t.id;o.packageId=p.id;o.addonIds=payload.fields.addons;o.editor=state.editor;
await uploadMedia(pendingUpload);
pendingUpload=null;
state.order=o;saveOrder(o);
showOrder(o);
}catch(e){$('#media-status').textContent='';$('#upload-error').textContent=e instanceof TypeError?'Koneksi terputus. Periksa internet lalu coba lagi.':e.message}
finally{$$('#order-step-2 button').forEach(b=>b.disabled=false);if(btn){btn.disabled=false;btn.textContent=pendingUpload?'Lanjutkan unggahan':'Buat invoice'}}
}
function fillInvoice(o){$('#inv-number').textContent=o.invoiceNo;$('#inv-customer').textContent=o.sender+'\n'+pretty(o.whatsapp);$('#inv-recipient').textContent=o.recipient+(o.url?'':'\n/u/'+o.slug);$('#inv-item').textContent=o.templateName+', '+o.packageName+(o.addons!=='Tidak ada'?' + '+o.addons:'');$('#inv-method').textContent=o.paymentLabel;$('#inv-total').textContent=rupiah(o.total);var msg='Halo admin Sampaikan, saya sudah memesan website ucapan.\n\n*No. invoice:* '+o.invoiceNo+'\n*Pengirim:* '+o.sender+'\n*Penerima:* '+o.recipient+'\n*Link diminta:* '+C.domain+'/'+o.slug+'\n*Template:* '+o.templateName+'\n*Paket:* '+o.packageName+'\n*Tambahan:* '+o.addons+'\n*Metode bayar:* '+o.paymentLabel+'\n*Total:* '+rupiah(o.total)+'\n\n*Isi ucapan:*\n'+o.message+(o.url?'\n\n*Website:* '+o.url:'');$('#wa-link').href='https://wa.me/'+C.whatsappAdmin+'?text='+encodeURIComponent(msg)}
/* ===== Status pesanan: disimpan di browser supaya refresh tidak menghilangkannya. Sumber kebenaran tetap server. ===== */
var ORDER_KEY='sampaikan:order';
function saveOrder(o){try{localStorage.setItem(ORDER_KEY,JSON.stringify(o))}catch(e){}}
function clearOrder(){state.order=null;try{localStorage.removeItem(ORDER_KEY)}catch(e){}}
function savedOrder(){if(!isOrderPage())return null;try{var o=JSON.parse(localStorage.getItem(ORDER_KEY)),p=new URLSearchParams(location.search),q=p.get('template'),k=p.get('package');return o&&o.orderId&&o.token&&(!q||q===o.templateId)&&(!k||k===o.packageId)?o:null}catch(e){return null}}
function payError(m){$('#pay-error').textContent=m||''}
function showOrder(o){
var paid=o.status==='paid';fillInvoice(o);payError('');
var s=$('#inv-status');s.textContent=paid?'Lunas':'Menunggu pembayaran';s.className='status '+(paid?'st-done':'st-wait');
$('#site-box').hidden=$('#site-open').hidden=$('#new-order').hidden=!paid;
$('#pay-btn').hidden=$('#edit-order').hidden=$('#pay-note').hidden=paid;
$('#inv-recipient').previousElementSibling.textContent=paid?'Penerima':'Penerima dan link pilihan';
if(paid){$('#site-url').textContent=o.url;$('#site-open').href=o.url;$('#site-copy').setAttribute('data-text',o.url)}
step(3);
}
function dropOrder(m){clearOrder();step(0);error(m)}
function markPaid(o,url){o.status='paid';o.url=url;saveOrder(o);showOrder(o)}
async function syncOrder(o){
try{var res=await fetch('/api/orders/'+encodeURIComponent(o.orderId),{cache:'no-store'});
if(res.status===404)return dropOrder('Pesanan sudah tidak berlaku. Silakan buat pesanan baru.');
var d=await res.json();if(res.ok&&d.harga!=null)o.total=d.harga;if(res.ok&&d.url)markPaid(o,d.url);
}catch(e){}
}
async function pay(){
var o=state.order,btn=$('#pay-btn');if(!o||btn.disabled)return;
$('#edit-order').disabled=true;btn.disabled=true;btn.textContent='Memproses pembayaran…';payError('');
try{
var res=await fetch('/api/orders/'+encodeURIComponent(o.orderId)+'/pay',{method:'POST',headers:{'Content-Type':'application/json','X-Manage-Token':o.token},body:JSON.stringify({method:state.method||'simulasi'})});
var d={};try{d=await res.json()}catch(e){}
if(res.status===404||res.status===410)return dropOrder(d.error||'Pesanan sudah tidak berlaku.');
if(!res.ok||d.status!=='paid')throw new Error(d.error||'Pembayaran belum berhasil. Coba lagi.');
if(d.harga!=null)o.total=d.harga;markPaid(o,d.url);
}catch(e){payError(e.message||'Pembayaran gagal. Coba lagi.');await syncOrder(o)}
finally{$('#edit-order').disabled=false;btn.disabled=false;btn.textContent='Terbitkan (simulasi)'}
}
function isOrderPage(){return location.pathname==='/pesan'}
function applyPageMode(){
var order=isOrderPage();
$$('main > section').forEach(function(s){if(s.id==='pesan')s.hidden=!order;else s.hidden=order});
if(order){

document.body.classList.add('ordering');
$('.site-header .btn').textContent='← Katalog';
$('.site-header .btn').href='/#katalog';
$('#f-template')&&($('#f-template').value=state.templateId);
}
}
function init(){applyPageMode();var saved=savedOrder();if(saved){state.templateId=saved.templateId;if(saved.packageId)state.packageId=saved.packageId;if(saved.editor)state.editor=saved.editor}bind();renderChips();renderTemplates();renderPackages();revealSections();renderSelects();renderAddons();var pilih=saved?saved.addonIds||[]:(new URLSearchParams(location.search).get('addons')||'').split(',');$$('#addons input').forEach(function(i){i.checked=pilih.indexOf(i.value)>=0});if(!isOrderPage())return;
renderEditor();renderPayment();updateSummary();
if(saved){
$('#f-whatsapp').value=saved.whatsapp;
$('#f-slug').value=saved.slug;
$('#f-date').value=saved.momentDate==='Fleksibel'?'':saved.momentDate;
$('#f-song').value=saved.song==='Pilihan admin'?'':saved.song;
if(saved.method)selectMethod(saved.method);state.order=saved;showOrder(saved);if(saved.status!=='paid')syncOrder(saved)}else step(0,true)}
document.addEventListener('click',function(e){var el=e.target.closest?e.target.closest('[data-action]'):null;if(!el)return;var a=el.getAttribute('data-action'),id=el.getAttribute('data-id');if(a==='filter'){state.category=el.getAttribute('data-cat');renderChips();renderTemplates()}else if(a==='pick'){state.templateId=id;location.href='/pesan?template='+encodeURIComponent(id)}else if(a==='pick-package'&&!isOrderPage()){location.href='/pesan?package='+encodeURIComponent(id)}
else if(a==='pick-package'){state.packageId=id;$('#f-package').value=id;updateSummary();toast(find(C.packages,id).name+' dipilih');document.getElementById('pesan').scrollIntoView({behavior:'smooth'})}else if(a==='demo'){showTab(find(C.templates,id).demo);document.getElementById('demo').scrollIntoView({behavior:'smooth'})}else if(a==='tab')showTab(el.getAttribute('data-tab'));else if(a==='candle')candle();else if(a==='envelope')envelope();else if(a==='confess-yes')confess(true);else if(a==='confess-reset')confess(false);else if(a==='method')selectMethod(el.getAttribute('data-method'));else if(a==='copy')copy(el.getAttribute('data-text'),el.getAttribute('data-label'));else if(a==='resume')$('.editor-panel').scrollIntoView({block:'start'});
else if(a==='preview')$('.editor-preview').scrollIntoView({block:'start'});
else if(a==='details'){if(validateEditor())step(1)}
else if(a==='to-editor')step(0);
else if(a==='to-1'){
  if(el.id==='edit-order'&&!state.editorMedia.foto1){
    step(0);error('Pilih ulang media untuk mengubah pesanan setelah halaman dimuat ulang.');
  }else step(1)
}else if(a==='to-2'){if(validate())step(2)}else if(a==='make-invoice')invoice();else if(a==='pay')pay();else if(a==='new-order'){clearOrder();location.href='/#katalog'}});
$('#order-form').addEventListener('submit',function(e){e.preventDefault()});$('#f-slug').addEventListener('blur',function(){this.value=slugify(this.value)});
// Daftar template dibaca dari folder public/templates (index.json dibuat otomatis saat deploy).
function getJson(url,fallback){return fetch(url,{cache:'no-cache'}).then(function(r){return r.ok?r.json():fallback}).catch(function(){return fallback})}
function loadTemplates(){return Promise.all([getJson('/templates/index.json',{templates:[]}),getJson('/pricing.json',{})]).then(function(res){var j=res[0],h=res[1];
C.packages=h.packages&&h.packages.length?h.packages:[{id:'',name:'Harga belum termuat',price:0,duration:'-',desc:'Muat ulang halaman ini.',features:[]}];C.addons=h.addons||[];
var a=(j.templates||[]).map(function(t){return{id:t.id,backendId:t.id,name:t.nama,category:t.kategori,tone:t.warna||'#161311',description:t.deskripsi||'',features:t.fitur||[],editor:t.editor||null}});
if(!a.length)a=[{id:'',backendId:'',name:'Template belum termuat',category:'ulang-tahun',tone:'#161311',description:'Muat ulang halaman ini.',features:[]}];
C.templates=a;state.templateId=a[0].id;C.defaults.template=a[0].id;
var q;try{q=new URLSearchParams(location.search).get('template')}catch(e){}
for(var i=0;i<a.length;i++)if(a[i].id&&a[i].id===q)state.templateId=q;
var pk;try{pk=new URLSearchParams(location.search).get('package')}catch(e){}
for(var j=0;j<C.packages.length;j++)if(C.packages[j].id===pk)state.packageId=pk})}
if(isOrderPage()){
  $$('main > section').forEach(section=>section.hidden=true);
}
loadTemplates().then(init);
})();