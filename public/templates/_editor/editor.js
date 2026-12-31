/* Mode editor untuk halaman contoh template (/c/<id>?editor=1).
   Dimuat Worker bersama window.__EDITOR (skema dari template.json). Dipakai halaman /pesan lewat iframe sama-origin.
   Tidak mengubah data pelanggan: hanya mengganti teks/gambar di tampilan pratinjau. */
(function () {
  'use strict';
  var S = window.__EDITOR;
  if (!S?.pages?.length || !S.media?.video || parent===window) return;
  var doc = document, cur = 0, added = [], hidden = [];
  var $$ = function (sel) { try { return Array.prototype.slice.call(doc.querySelectorAll(sel)); } catch (e) { return []; } };
  var q = function (sel, i) { return $$(sel)[i || 0] || null; };

  var css = '' +
    '[data-ed-text]{outline:2px dashed rgba(224,168,74,.95)!important;outline-offset:3px;border-radius:4px;cursor:text!important}' +
    '[data-ed-text].ed-on{outline:3px solid #e0a84a!important;background:rgba(224,168,74,.22)!important}' +
    '[data-ed-media]{outline:3px dashed rgba(224,168,74,.95)!important;outline-offset:-3px;cursor:pointer!important}' +
    '#ed-layer{position:fixed;inset:0;pointer-events:none;z-index:2147483000}' +
    '.ed-chip{position:fixed;transform:translateY(-100%);background:#e0a84a;color:#2a1c05;font:700 12px/1 system-ui,sans-serif;padding:5px 8px;border-radius:6px 6px 6px 0;white-space:nowrap;max-width:90vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 8px rgba(0,0,0,.3)}' +
    '.ed-chip.media{transform:none;border-radius:0 0 6px 0;padding:6px 9px;font-size:13px}';
  var st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st);
  var layer = doc.createElement('div'); layer.id = 'ed-layer'; doc.body.appendChild(layer);

  const fields = new Map();
  let active = null;
  const video=q(S.media.video.sel);
  if(video){
    video.controls=false;
    video.muted=true;
    video.preload='metadata';
  }
  const heading=q('#h1t');
  if(heading && !S.fields.nama[0].tpl){
    const prefix=heading.textContent.replace(/Nama Penerima$/, '');
    if(prefix!==heading.textContent)S.fields.nama[0].tpl=prefix+'{v}';
  }
  st.textContent+=`
    [data-ed-text],[data-ed-media]{pointer-events:auto!important;overflow-wrap:anywhere;touch-action:manipulation;cursor:pointer!important}
    [data-ed-text]{min-height:28px;min-width:4ch;max-width:100%;border-radius:4px}
    [data-ed-text]:focus-visible,[data-ed-media]:focus-visible,.ed-target{outline:4px solid #ffad27!important}
    [data-ed-text]:has(.ed-input){width:100%;position:relative;z-index:20}
    .ed-input{display:block;width:100%;box-sizing:border-box;resize:none;margin:0;padding:4px;border:0;outline:none;font:inherit;text-align:inherit;color:inherit;letter-spacing:inherit;background:rgba(205,165,95,.13);min-height:36px;max-height:60vh;user-select:text!important;-webkit-user-select:text!important}
    .hal.aktif,.pg.on{overflow-y:auto!important;overflow-x:hidden!important}
    #h0.aktif{justify-content:safe flex-end}
    #introT{opacity:1!important;animation:none!important;transform:none!important}
    #h1 .txt{opacity:1;animation:none;min-width:0;width:100%;box-sizing:border-box}
    .env.open .letter{z-index:5;transform:translateY(-45%);height:auto;min-height:95%;gap:8px;max-height:70vh;overflow:auto;justify-content:safe center}
    .env.open .seal{pointer-events:none}
    .scratch{height:auto;min-height:170px}
    #vid{min-height:120px;background:#211921}
    .ed-chip.media{font:600 12px system-ui;padding:5px 9px;border-radius:20px;background:#fff6df;color:#492437;box-shadow:0 1px 5px #0003}
    .pg .btn,#h0 .btn,#hint,#introSub,#harapanBox,.card:has(#harapan),.nx,#gosokHint,#envHint{display:none!important}
    .pg.on{animation:none}
    .pg.on>.fotos,.pg.on>.card,.pg.on>.env{margin-block:auto}
    #introT:has(.ed-input){max-width:100%}
    .hal .f,.pg .f{opacity:1!important;animation:none!important;transform:rotate(var(--r,0deg))!important}
  `;
  function targets(i=cur){
    const result=[];
    for(const [key,list] of Object.entries(S.fields)){
      if(list.some(f=>f.page===i))result.push({kind:'text',key});
    }
    for(const [key,m] of Object.entries(S.media)){
      if(m.page===i)result.push({kind:'media',key});
    }
    return result;
  }
  function node(kind,key){
    const spec=kind==='text'?S.fields[key].find(f=>f.page===cur):S.media[key];
    return spec && q(spec.sel,spec.index);
  }
  function mark(el,kind,key,label){
    el.setAttribute('data-ed-'+kind,key);
    el.tabIndex=0;
    el.setAttribute('role','button');
    el.setAttribute('aria-label','Ubah '+label);
  }
  for(const [key,m] of Object.entries(S.media)){
    const el=q(m.sel,m.index);
    if(el)mark(el,'media',key,key.replace('foto','foto '));
  }
  function refresh(){
    layer.replaceChildren();
    for(const el of $$('[data-ed-media]')){
      const r=el.getBoundingClientRect();
      if(!r.width||r.bottom<0||r.top>innerHeight)continue;
      const key=el.dataset.edMedia;
      const chip=doc.createElement('div');
      chip.className='ed-chip media';
      chip.textContent=(el.dataset.chosen?'✓ ':'＋ ')+(key==='video'?'Video':key.replace('foto','Foto '));
      chip.style.left=Math.max(4,Math.min(innerWidth-88,r.left+10))+'px';
      chip.style.top=(r.top+10)+'px';
      layer.append(chip);
    }
  }
  /* ---- halaman ---- */
  function goto(i) {
    finish();
    var p = S.pages[i]; if (!p) return;
    added.forEach(function (a) { a.el.classList.remove(a.cls); }); added = [];
    hidden.forEach(function (e) { e.style.display = ''; }); hidden = [];
    $$(S.group).forEach(function (e) { e.classList.remove(S.active, 'out'); });
    var el = q(p.sel); if (el) el.classList.add(S.active);
    (p.add || []).forEach(function (a) { var t = q(a.sel); if (t) { t.classList.add(a.cls); added.push({ el: t, cls: a.cls }); } });
    (p.hide || []).forEach(function (s) { $$(s).forEach(function (e) { e.style.display = 'none'; hidden.push(e); }); });
    if (el) el.scrollTop = 0;
    cur = i; refresh(); setTimeout(refresh, 250); setTimeout(refresh, 800);
  }

  /* ---- isi ---- */
  function configure(field,value,placeholder){
    fields.set(field.key,{...field,value,placeholder});
    for(const f of S.fields[field.key]){
      const el=q(f.sel);
      if(el)mark(el,'text',field.key,field.label);
    }
    render(field.key);
  }
  function render(key){
    const field=fields.get(key);
    for(const f of S.fields[key]){
      const el=q(f.sel);
      if(!el)continue;
      const text=field.value||field.placeholder||field.label;
      el.textContent=f.tpl?f.tpl.replace('{v}',()=>text):text;
    }
  }
  function finish(cancel=false){
    if(!active)return;
    const {input,field,el}=active;
    active=null;
    if(!cancel)field.value=parent.__sampaikanText(field.key,input.value);
    el.tabIndex=0;
    el.setAttribute('role','button');
    render(field.key);
  }
  function highlight(kind,key,el=node(kind,key)){
    if(!el)return;
    el.scrollIntoView({block:'center'});
    el.classList.add('ed-target');
    setTimeout(()=>el.classList.remove('ed-target'),1800);
  }
  function edit(kind,key,el=node(kind,key)){
    if(!el||active?.el===el)return;
    finish();
    if(kind==='media'){
      highlight(kind,key,el);
      parent.__sampaikanPick(kind,key);
      return;
    }
    const field=fields.get(key);
    const input=doc.createElement('textarea');
    active={field,input,el};
    input.className='ed-input';
    input.rows=1;
    input.maxLength=field.max;
    input.setAttribute('aria-label',field.label);
    input.placeholder=field.placeholder||field.label;
    input.value=field.value;
    el.tabIndex=-1;
    el.removeAttribute('role');
    el.replaceChildren(input);
    function resize(){input.style.height='auto';input.style.height=input.scrollHeight+'px'}
    input.oninput=resize;
    input.onblur=()=>finish();
    input.onkeydown=e=>{
      e.stopPropagation();
      if(e.isComposing)return;
      if(e.key==='Escape'||(e.key==='Enter'&&field.type!=='textarea')){
        e.preventDefault();
        finish(e.key==='Escape');
        el.focus();
      }
    };
    resize();
    input.focus();
    input.select();
    input.scrollIntoView({block:'center'});
  }
  function setMedia(slot,url){
    const el=node('media',slot);
    if(!el)return;
    el.src=url;
    el.removeAttribute('srcset');
    el.dataset.chosen='true';
    el.closest('figure')?.classList.remove('kosong');
    if(slot==='video')el.preload='auto';
    refresh();
  }
  function activate(e){
    if(e.target.closest('.ed-input'))return;
    const el=e.target.closest('[data-ed-text],[data-ed-media]');
    e.preventDefault();
    e.stopPropagation();
    if(!el){finish();return}
    if(el.dataset.edMedia)edit('media',el.dataset.edMedia,el);
    else edit('text',el.dataset.edText,el);
  }
  doc.addEventListener('click',activate,true);
  doc.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-ed-text],[data-ed-media]'))activate(e);
  },true);
  addEventListener('resize',refresh);
  doc.addEventListener('scroll',refresh,true);
  window.__editor={
    pages:S.pages, goto, current:()=>cur, configure, targets, edit, finish, highlight, setMedia,
    pageOf:(kind,key)=>kind==='media'?S.media[key].page:S.fields[key][0].page
  };
  goto(0);
  parent.__sampaikanReady?.(window.__editor);
})();
