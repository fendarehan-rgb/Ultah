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
function bind(){var m={domain:C.domain,instagram:C.instagram,hours:C.hours};$$('[data-bind]').forEach(function(e){var k=e.getAttribute('data-bind');if(m[k])e.textContent=m[k]});var w=$('#foot-wa');if(w&&C.whatsappAdmin){w.textContent=pretty(C.whatsappAdmin);w.href='https://wa.me/'+C.whatsappAdmin}if(C.demoMode){var b=document.createElement('div');b.className='demo-bar';b.textContent='Mode contoh: data kontak, pembayaran, harga, dan template masih contoh. Ubah di js/config.js lalu set demoMode ke false.';document.body.insertBefore(b,document.body.firstChild)}}
function category(id){for(var i=0;i<C.categories.length;i++)if(C.categories[i].id===id)return C.categories[i].label;return''}
function renderChips(){var a=[{id:'all',label:'Semua'}].concat(C.categories);$('#chips').innerHTML=a.map(function(c){return'<button type="button" class="chip" data-action="filter" data-cat="'+esc(c.id)+'" aria-pressed="'+(state.category===c.id)+'">'+esc(c.label)+'</button>'}).join('')}
function renderTemplates(){var a=C.templates.filter(function(t){return state.category==='all'||t.category===state.category});$('#template-grid').innerHTML=a.map(function(t){var p=t.id===state.templateId;return'<article class="tpl'+(p?' is-picked':'')+'"><div class="tpl-top" style="background:'+esc(t.tone)+'"><small>'+esc(category(t.category))+'</small><h3>'+esc(t.name)+'</h3></div><div class="tpl-body"><p>'+esc(t.description)+'</p><ul class="ticks">'+t.features.map(function(f){return'<li>'+esc(f)+'</li>'}).join('')+'</ul><div class="row"><a class="btn btn-line btn-sm" href="/c/'+encodeURIComponent(t.id)+'" target="_blank" rel="noopener">Coba demo</a><button type="button" class="btn btn-solid btn-sm" data-action="pick" data-id="'+esc(t.id)+'">Gunakan template ini</button></div></div></article>'}).join('')}
function renderPackages(){$('#package-grid').innerHTML=C.packages.map(function(p){return'<article class="pkg'+(p.recommended?' is-rec':'')+'">'+(p.recommended?'<p class="pkg-tag">Direkomendasikan</p>':'')+'<h3>'+esc(p.name)+'</h3><p class="pkg-price" data-ticker-value="'+esc(String(p.price))+'">'+rupiah(p.price)+'</p><p class="fine">'+esc(p.duration)+', sekali bayar</p><ul class="ticks">'+p.features.map(function(f){return'<li>'+esc(f)+'</li>'}).join('')+'</ul><button type="button" class="btn '+(p.recommended?'btn-solid':'btn-line')+'" data-action="pick-package" data-id="'+esc(p.id)+'">Pilih '+esc(p.name)+'</button></article>'}).join('');animatePriceTickers()}

function animatePriceTickers(){var els=$$('.pkg-price[data-ticker-value]');els.forEach(function(el){var value=String(el.getAttribute('data-ticker-value')||'0');var formatted=rupiah(Number(value));el.innerHTML=formatted.split('').map(function(ch,i){return'<span class="ticker-in" style="animation-delay:'+Math.min(i*35,420)+'ms">'+(ch===' '? '&nbsp;':esc(ch))+'</span>'}).join('')})}
function revealSections(){if(!('IntersectionObserver' in window))return;$$('.section-head,.steps,.grid-pkg,.faq').forEach(function(el){el.classList.add('reveal-on-scroll')});var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target)}})},{threshold:.12});$$('.reveal-on-scroll').forEach(function(el){io.observe(el)})}
function updateSummary(){var t=find(C.templates,state.templateId),p=find(C.packages,state.packageId),a=checked();$('#summary-template').textContent=t.name;$('#summary-package').textContent=p.name+' ('+rupiah(p.price)+')';$('#summary-addons').textContent=a.length?a.map(function(x){return x.name+' (+'+rupiah(x.price)+')'}).join(', '):'Tidak ada';$$('.js-total').forEach(function(e){e.textContent=rupiah(total())})}
function rememberChoice(){if(!isOrderPage())return;var u=new URL(location.href),a=checked().map(function(x){return x.id});u.searchParams.set('package',state.packageId);if(a.length)u.searchParams.set('addons',a.join(','));else u.searchParams.delete('addons');history.replaceState(null,'',u)}
function checked(){return $$('#addons input:checked').map(function(e){return find(C.addons,e.value)})}
function total(){return find(C.packages,state.packageId).price+checked().reduce(function(n,a){return n+a.price},0)}
function renderSelects(){var t=$('#f-template'),p=$('#f-package');t.innerHTML=C.templates.map(function(x){return'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>'}).join('');p.innerHTML=C.packages.map(function(x){return'<option value="'+esc(x.id)+'">'+esc(x.name)+', '+rupiah(x.price)+' ('+esc(x.duration)+')</option>'}).join('');t.value=state.templateId;p.value=state.packageId;t.addEventListener('change',function(){state.templateId=t.value;renderTemplates();renderEditor();updateSummary()});p.addEventListener('change',function(){state.packageId=p.value;updateSummary();rememberChoice()})}
function renderAddons(){$('#addons').innerHTML=C.addons.map(function(a){return'<label class="check"><input type="checkbox" value="'+esc(a.id)+'"><span class="check-text"><b>'+esc(a.name)+'</b><span class="price">+'+rupiah(a.price)+'</span><small>'+esc(a.desc)+'</small></span></label>'}).join('');$('#addons').addEventListener('change',function(){updateSummary();rememberChoice()})}
function methods(){var p=C.payment||{},a=[];if(p.qris&&p.qris.image)a.push({id:'qris',title:'QRIS',note:'Semua e-wallet dan m-banking',label:'QRIS'});if(p.banks&&p.banks.length)a.push({id:'bank',title:'Transfer bank',note:p.banks.map(function(x){return x.bank}).join(' dan '),label:'Transfer bank'});if(p.ewallet&&p.ewallet.number)a.push({id:'ewallet',title:'E-wallet',note:p.ewallet.label,label:'E-wallet ('+p.ewallet.label+')'});return a}
function renderPayment(){var a=methods();$('#methods').innerHTML=a.map(function(m){return'<button type="button" class="method" data-action="method" data-method="'+m.id+'" aria-pressed="false"><b>'+esc(m.title)+'</b><small>'+esc(m.note)+'</small></button>'}).join('');$('#pay-panels').innerHTML=a.map(function(m){var h='';if(m.id==='qris')h='<div class="qris"><img src="'+esc(C.payment.qris.image)+'" alt="QRIS"><p>'+esc(C.payment.qris.merchantName||'')+'</p></div>';else if(m.id==='bank')h=C.payment.banks.map(function(b){return'<div class="acct"><div><small>'+esc(b.bank)+', a.n. '+esc(b.holder)+'</small><b>'+esc(b.number)+'</b></div><button type="button" class="btn btn-solid btn-sm" data-action="copy" data-text="'+esc(b.number)+'" data-label="Nomor rekening">Salin nomor</button></div>'}).join('');else h='<div class="acct"><div><small>'+esc(C.payment.ewallet.label)+', a.n. '+esc(C.payment.ewallet.holder)+'</small><b>'+esc(C.payment.ewallet.number)+'</b></div><button type="button" class="btn btn-solid btn-sm" data-action="copy" data-text="'+esc(C.payment.ewallet.number)+'" data-label="Nomor e-wallet">Salin nomor</button></div>';return'<div class="pay" id="pay-'+m.id+'" hidden>'+h+'</div>'}).join('');if(a.length)selectMethod(a[0].id)}
function selectMethod(id){state.method=id;$$('.method').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-method')===id))});$$('.pay').forEach(function(p){p.hidden=p.id!=='pay-'+id})}
function showTab(id){$$('.tab').forEach(function(t){t.setAttribute('aria-selected',String(t.getAttribute('data-tab')===id))});['candle','envelope','confess'].forEach(function(k){var p=$('#panel-'+k);if(p)p.hidden=k!==id})}
function candle(){var f=$('#flame'),s=$('#candle-secret'),b=$('#candle-btn'),st=$('#candle-status'),off=!f.hidden;f.hidden=off;s.hidden=!off;b.textContent=off?'Nyalakan lagi':'Tiup lilin';st.textContent=off?'Lilin padam. Pesan rahasianya terbuka.':'Ketuk kue atau tombol di bawah untuk meniup lilin.';if(off)toast('Selamat ulang tahun!')}
function envelope(){var e=$('#envelope'),b=$('#envelope-btn'),open=e.classList.toggle('is-open');b.textContent=open?'Tutup amplop':'Buka segel surat';$('#env-date').textContent=new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}
function confess(ok){var r=$('#confess-result');r.hidden=!ok;$('#confess-actions').hidden=ok;if(ok)toast('Demo jawaban berhasil')}
function step(n){[1,2,3].forEach(function(i){$('#order-step-'+i).hidden=i!==n})}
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
function editorDefaults(){if(!state.editor.nama)state.editor.nama='Nama Penerima';if(!state.editor.dari)state.editor.dari='Pengirim'}
/* ===== Live editor: pratinjau template di iframe (/c/<id>?editor=1). Posisi teks/foto dibaca dari skema template.json ===== */
function edApi(){var f=$('#template-editor-frame');try{return f&&f.contentWindow&&f.contentWindow.__editor||null}catch(e){return null}}
function fieldSpec(key){for(var i=0;i<EDITOR_FIELDS.length;i++)if(EDITOR_FIELDS[i].key===key)return EDITOR_FIELDS[i];return null}
function markPage(i){$$('#editor-pages button').forEach(function(b,k){b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',k===i?'true':'false')})}
function showPage(api,i){api.goto(i);markPage(i)}
function focusField(key){var api=edApi(),f=fieldSpec(key);if(!api||!f)return;showPage(api,api.pageOf('text',key));api.focus('text',key,f.label+' · '+f.location)}
function focusMedia(slot){var api=edApi(),m=bySlot(EDITOR_MEDIA,slot);if(!api||!m||m.kind!=='image')return;showPage(api,api.pageOf('media',slot));api.focus('media',slot)}
function renderEditorFields(){
var root=$('#editor-fields');if(!root)return;
root.innerHTML='<div class="editor-fields">'+EDITOR_FIELDS.map(function(f){var v=state.editor[f.key]||'',tag=f.type==='textarea'?'textarea':'input',extra=f.type==='textarea'?' rows="4"':' type="text"';return '<label class="field editor-field"><span class="lbl"><span>'+esc(f.label)+'</span><span class="editor-loc">'+esc(f.location)+'</span></span><'+tag+' class="input" id="editor-'+esc(f.key)+'" data-editor-field="'+esc(f.key)+'" maxlength="'+f.max+'"'+extra+'>'+((tag==='textarea')?esc(v):'')+'</'+tag+'></label>'}).join('')+'</div>';
$$('[data-editor-field]').forEach(function(input){var k=input.getAttribute('data-editor-field');input.value=state.editor[k]||'';input.addEventListener('focus',function(){focusField(k)});input.addEventListener('input',function(){state.editor[k]=input.value;var api=edApi();if(api){api.setText(k,input.value);api.focus('text',k,fieldSpec(k).label+' · '+fieldSpec(k).location)}})});
}
function mediaThumb(m,file){var t=$('[data-media-thumb="'+m.slot+'"]');if(!t)return;t.textContent='';t.classList.toggle('ico',m.kind!=='image');if(m.kind==='image'){var img=document.createElement('img');img.alt=m.label;img.src=URL.createObjectURL(file);t.appendChild(img)}else{t.textContent=m.kind==='audio'?'♪':'▶'}}
function renderEditorMedia(){
var root=$('#editor-media');if(!root)return;
root.innerHTML=EDITOR_MEDIA.map(function(m){var ph=m.kind==='image'?'Foto<br>'+m.slot.replace('foto',''):(m.kind==='audio'?'♪':'▶');return '<div class="editor-media-card" data-media-card="'+m.slot+'"><div class="editor-media-thumb'+(m.kind==='image'?'':' ico')+'" data-media-thumb="'+m.slot+'">'+ph+'</div><div class="editor-media-info"><strong>'+esc(m.label)+'</strong><small>'+esc(m.location)+' · maks '+formatBytes(m.max)+(m.kind==='audio'?' · opsional (kalau kosong dipakai lagu contoh)':' · wajib')+'</small><input type="file" class="editor-media-file" data-editor-media="'+m.slot+'" accept="'+esc(m.accept)+'"><span class="editor-media-name" data-media-name="'+m.slot+'"></span></div></div>'}).join('');
$$('[data-editor-media]').forEach(function(input){
input.addEventListener('focus',function(){focusMedia(input.getAttribute('data-editor-media'))});
input.addEventListener('change',function(){var slot=input.getAttribute('data-editor-media'),file=input.files&&input.files[0],spec=bySlot(EDITOR_MEDIA,slot);if(!file)return;var problem=validateMediaFile(file,spec);if(problem){input.value='';toast(problem);return}state.editorMedia[slot]=file;mediaThumb(spec,file);var nm=$('[data-media-name="'+slot+'"]');if(nm)nm.textContent=file.name;var card=$('[data-media-card="'+slot+'"]');if(card)card.classList.add('is-filled');var api=edApi();if(api&&spec.kind==='image'){api.setMedia(slot,URL.createObjectURL(file));focusMedia(slot)}})});
}
/* dipanggil dari dalam iframe saat pelanggan mengetuk area teks/foto di pratinjau */
window.__sampaikanPick=function(kind,key){
if(kind==='media'){var inp=$('[data-editor-media="'+key+'"]');if(inp){var card=inp.closest('.editor-media-card');if(card)card.scrollIntoView({behavior:'smooth',block:'center'});inp.click()}}
else{var f=$('[data-editor-field="'+key+'"]');if(f){f.scrollIntoView({behavior:'smooth',block:'center'});f.focus()}}
};
function renderPageTabs(api){var root=$('#editor-pages');if(!root)return;root.hidden=!api;if(!api)return;root.innerHTML=api.pages.map(function(p,i){return '<button type="button" data-page="'+i+'">'+esc(p.label)+'</button>'}).join('');$$('#editor-pages button').forEach(function(b){b.addEventListener('click',function(){var api=edApi();if(api)showPage(api,+b.getAttribute('data-page'))})});markPage(0)}
function bindEditorPreview(){
var frame=$('#template-editor-frame');if(!frame)return;
window.__sampaikanReady=function(api){renderPageTabs(api);EDITOR_FIELDS.forEach(function(f){api.setText(f.key,state.editor[f.key]||'')});Object.keys(state.editorMedia).forEach(function(slot){var m=bySlot(EDITOR_MEDIA,slot);if(m&&m.kind==='image')api.setMedia(slot,URL.createObjectURL(state.editorMedia[slot]))});markPage(0)};
renderPageTabs(null);
frame.src='/c/'+encodeURIComponent(state.templateId)+'?editor=1';
}
function renderEditor(){var t=find(C.templates,state.templateId);if(!t)return;editorDefaults();state.editorMedia={};$('#editor-template-name').textContent=t.name;$('#chosen-name')&&($('#chosen-name').textContent=t.name);$('#editor-template-note').textContent='Pratinjau '+t.name+' · ketuk teks atau foto untuk mengubahnya';renderEditorFields();renderEditorMedia();bindEditorPreview()}

function validate(){var w=phone($('#f-whatsapp').value),sender=(state.editor.dari||'').trim(),recipient=(state.editor.nama||'').trim();if(!sender||sender==='Pengirim'){error('Nama pengirim belum diisi.','editor-dari');return false}if(!recipient||recipient==='Nama Penerima'){error('Nama penerima belum diisi.','editor-nama');return false}if(!w){error('Nomor WhatsApp tidak valid.','f-whatsapp');return false}var lack=EDITOR_MEDIA.filter(function(m){if(m.kind==='audio')return false;var i=$('[data-editor-media="'+m.slot+'"]');return!(i&&i.files&&i.files[0])})[0];if(lack){error(lack.label+' belum dipilih.');var li=$('[data-editor-media="'+lack.slot+'"]');if(li)li.scrollIntoView({block:'center'});return false}error('');return true}
function error(m,id){$('#form-error').textContent=m;$$('.input').forEach(function(e){e.removeAttribute('aria-invalid')});if(id){$('#'+id).setAttribute('aria-invalid','true');$('#'+id).focus()}}
const MEDIA_SPECS=[
{slot:'foto1',kind:'image',label:'Foto 1',accept:'image/jpeg,image/png,image/webp',max:6*1024*1024},
{slot:'foto2',kind:'image',label:'Foto 2',accept:'image/jpeg,image/png,image/webp',max:6*1024*1024},
{slot:'foto3',kind:'image',label:'Foto 3',accept:'image/jpeg,image/png,image/webp',max:6*1024*1024},
{slot:'lagu1',kind:'audio',label:'Lagu pembuka',accept:'audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,audio/ogg,audio/wav,audio/x-wav',max:12*1024*1024},
{slot:'video',kind:'video',label:'Video',accept:'video/mp4,video/webm,video/quicktime',max:40*1024*1024},
{slot:'lagu2',kind:'audio',label:'Lagu penutup',accept:'audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,audio/ogg,audio/wav,audio/x-wav',max:12*1024*1024}
];
function formatBytes(n){return n>=1024*1024?(n/1024/1024).toFixed(0)+' MB':Math.round(n/1024)+' KB'}
function renderMediaFields(){
var root=$('#media-fields');if(!root)return;
root.innerHTML=MEDIA_SPECS.map(function(m){
return '<label class="field"><span class="lbl">'+esc(m.label)+'</span><input class="input media-file" data-slot="'+m.slot+'" type="file" accept="'+esc(m.accept)+'"><small>Maks. '+formatBytes(m.max)+'</small></label>'
}).join('');
}
function validateMediaFile(file,spec){
if(!file)return'';
if(file.size>spec.max)return spec.label+' terlalu besar. Maksimal '+formatBytes(spec.max)+'.';
var types=spec.accept.split(',');
if(file.type&&types.indexOf(file.type)<0)return spec.label+' memiliki format yang tidak didukung.';
return'';
}
async function uploadMedia(orderId,token){
var files=$$('[data-editor-media]').map(function(input){return {input:input,spec:bySlot(EDITOR_MEDIA,input.getAttribute('data-editor-media')),file:input.files&&input.files[0]}}).filter(function(x){return!!x.file});
if(!files.length)return;
var status=$('#media-status'),uploaded=0;
if(status)status.textContent='Mengunggah media…';
for(var i=0;i<files.length;i++){
var item=files[i],problem=validateMediaFile(item.file,item.spec);
if(problem)throw new Error(problem);
var res=await fetch('/api/orders/'+encodeURIComponent(orderId)+'/media/'+encodeURIComponent(item.spec.slot),{method:'PUT',headers:{'Content-Type':item.file.type||'application/octet-stream','X-Manage-Token':token},body:item.file});
var data={};try{data=await res.json()}catch(e){}
if(!res.ok)throw new Error(data.error||'Gagal mengunggah '+item.spec.label+'.');
uploaded++;
if(status)status.textContent='Media terunggah '+uploaded+'/'+files.length+'.';
}
if(status)status.textContent='Media terunggah '+uploaded+'/'+files.length+'.';
}
async function invoice(){
if(!validate())return;
var a=methods(),chosen=find(a,state.method),t=find(C.templates,state.templateId),p=find(C.packages,state.packageId),adds=checked().map(function(x){return x.name}),recipient=(state.editor.nama||'').trim(),sender=(state.editor.dari||'').trim(),message=(state.editor.ucapan||'').trim();
var o={invoiceNo:'',sender:sender,recipient:recipient,whatsapp:phone($('#f-whatsapp').value),slug:slugify($('#f-slug').value)||slugify(recipient)||'untuk-kamu',momentDate:$('#f-date').value||'Fleksibel',song:$('#f-song').value||'Pilihan admin',message:message,templateName:t.name,packageName:p.name,addons:adds.length?adds.join(', '):'Tidak ada',paymentLabel:chosen?chosen.label:'-',total:total()};
var btn=$('[data-action="make-invoice"]');if(btn){btn.disabled=true;btn.dataset.oldText=btn.textContent;btn.textContent='Menyimpan pesanan…'}
try{
var payload={template:t.backendId||t.id,fields:{nama:recipient,dari:sender,intro:state.editor.intro||'Ada kado kecil buat kamu.',ucapan:message||'Selamat ulang tahun! Semoga harimu menyenangkan.',teksVideo:state.editor.teksVideo||'Ada yang mau ku tunjukkan.',kataHadiah:state.editor.kataHadiah||'Terima kasih sudah jadi bagian dari ceritaku. Semoga semua harapanmu terwujud.',whatsapp:o.whatsapp,slug:o.slug,momentDate:o.momentDate,song:o.song,packageId:p.id,addons:checked().map(function(x){return x.id}),total:o.total}};
var res=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
var data={};try{data=await res.json()}catch(e){}
if(!res.ok)throw new Error(data.error||'Gagal membuat pesanan.');
o.invoiceNo=data.invoice||data.id;o.orderId=data.id;o.token=data.manageToken;o.status=data.status;o.total=data.harga;o.templateId=t.id;o.packageId=p.id;o.addonIds=payload.fields.addons;o.editor=state.editor;
await uploadMedia(o.orderId,data.manageToken);
state.order=o;saveOrder(o);
showOrder(o);toast('Pesanan '+o.invoiceNo+' tersimpan');
}catch(e){toast(e.message||'Gagal membuat pesanan');error(e.message||'Gagal membuat pesanan.')}
finally{if(btn){btn.disabled=false;btn.textContent=btn.dataset.oldText||'Buat invoice'}}
}
function fillInvoice(o){$('#inv-number').textContent=o.invoiceNo;$('#inv-customer').textContent=o.sender+'\n'+pretty(o.whatsapp);$('#inv-recipient').textContent=o.recipient+'\n'+(o.url||'Link dibuat setelah pembayaran');$('#inv-item').textContent=o.templateName+', '+o.packageName+(o.addons!=='Tidak ada'?' + '+o.addons:'');$('#inv-method').textContent=o.paymentLabel;$('#inv-total').textContent=rupiah(o.total);var msg='Halo admin Sampaikan, saya sudah memesan website ucapan.\n\n*No. invoice:* '+o.invoiceNo+'\n*Pengirim:* '+o.sender+'\n*Penerima:* '+o.recipient+'\n*Link diminta:* '+C.domain+'/'+o.slug+'\n*Template:* '+o.templateName+'\n*Paket:* '+o.packageName+'\n*Tambahan:* '+o.addons+'\n*Metode bayar:* '+o.paymentLabel+'\n*Total:* '+rupiah(o.total)+'\n\n*Isi ucapan:*\n'+o.message+(o.url?'\n\n*Website:* '+o.url:'');$('#wa-link').href='https://wa.me/'+C.whatsappAdmin+'?text='+encodeURIComponent(msg)}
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
if(paid){$('#site-url').textContent=o.url;$('#site-open').href=o.url;$('#site-copy').setAttribute('data-text',o.url)}
step(3);
}
function dropOrder(m){clearOrder();step(1);error(m)}
function markPaid(o,url){o.status='paid';o.url=url;saveOrder(o);showOrder(o)}
async function syncOrder(o){
try{var res=await fetch('/api/orders/'+encodeURIComponent(o.orderId),{cache:'no-store'});
if(res.status===404)return dropOrder('Pesanan sudah tidak berlaku. Silakan buat pesanan baru.');
var d=await res.json();if(res.ok&&d.harga!=null)o.total=d.harga;if(res.ok&&d.url)markPaid(o,d.url);
}catch(e){}
}
async function pay(){
var o=state.order,btn=$('#pay-btn');if(!o||btn.disabled)return;
btn.disabled=true;btn.textContent='Memproses pembayaran…';payError('');
try{
var res=await fetch('/api/orders/'+encodeURIComponent(o.orderId)+'/pay',{method:'POST',headers:{'Content-Type':'application/json','X-Manage-Token':o.token},body:JSON.stringify({method:state.method||'simulasi'})});
var d={};try{d=await res.json()}catch(e){}
if(res.status===404||res.status===410)return dropOrder(d.error||'Pesanan sudah tidak berlaku.');
if(!res.ok||d.status!=='paid')throw new Error(d.error||'Pembayaran belum berhasil. Coba lagi.');
if(d.harga!=null)o.total=d.harga;markPaid(o,d.url);toast('Website ucapanmu sudah terbit');
}catch(e){payError(e.message||'Pembayaran gagal. Coba lagi.');await syncOrder(o)}
finally{btn.disabled=false;btn.textContent='Bayar sekarang (simulasi)'}
}
function isOrderPage(){return location.pathname==='/pesan'}
function applyPageMode(){
var order=isOrderPage();
$$('main > section').forEach(function(s){if(s.id==='pesan')s.hidden=!order;else s.hidden=order});
if(order){
var q=new URLSearchParams(location.search),tid=q.get('template');
if(tid&&find(C.templates,tid))state.templateId=tid;
$('#f-template')&&($('#f-template').value=state.templateId);
}
}
function init(){applyPageMode();var saved=savedOrder();if(saved){state.templateId=saved.templateId;if(saved.packageId)state.packageId=saved.packageId;if(saved.editor)state.editor=saved.editor}bind();renderChips();renderTemplates();renderPackages();revealSections();renderSelects();renderAddons();var pilih=saved?saved.addonIds||[]:(new URLSearchParams(location.search).get('addons')||'').split(',');$$('#addons input').forEach(function(i){i.checked=pilih.indexOf(i.value)>=0});renderMediaFields();renderEditor();renderPayment();updateSummary();if(saved){state.order=saved;showOrder(saved);if(saved.status!=='paid')syncOrder(saved)}}
document.addEventListener('click',function(e){var el=e.target.closest?e.target.closest('[data-action]'):null;if(!el)return;var a=el.getAttribute('data-action'),id=el.getAttribute('data-id');if(a==='filter'){state.category=el.getAttribute('data-cat');renderChips();renderTemplates()}else if(a==='pick'){state.templateId=id;location.href='/pesan?template='+encodeURIComponent(id)}else if(a==='pick-package'&&!isOrderPage()){location.href='/pesan?package='+encodeURIComponent(id)}
else if(a==='pick-package'){state.packageId=id;$('#f-package').value=id;updateSummary();toast(find(C.packages,id).name+' dipilih');document.getElementById('pesan').scrollIntoView({behavior:'smooth'})}else if(a==='demo'){showTab(find(C.templates,id).demo);document.getElementById('demo').scrollIntoView({behavior:'smooth'})}else if(a==='tab')showTab(el.getAttribute('data-tab'));else if(a==='candle')candle();else if(a==='envelope')envelope();else if(a==='confess-yes')confess(true);else if(a==='confess-reset')confess(false);else if(a==='method')selectMethod(el.getAttribute('data-method'));else if(a==='copy')copy(el.getAttribute('data-text'),el.getAttribute('data-label'));else if(a==='to-1')step(1);else if(a==='to-2'){if(validate())step(2)}else if(a==='make-invoice')invoice();else if(a==='pay')pay();else if(a==='new-order'){clearOrder();location.href='/#katalog'}});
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
loadTemplates().then(init);
})();