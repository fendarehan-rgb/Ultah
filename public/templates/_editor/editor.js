/* Mode editor untuk halaman contoh template (/c/<id>?editor=1).
   Dimuat Worker bersama window.__EDITOR (skema dari template.json). Dipakai halaman /pesan lewat iframe sama-origin.
   Tidak mengubah data pelanggan: hanya mengganti teks/gambar di tampilan pratinjau. */
(function () {
  'use strict';
  var S = window.__EDITOR;
  if (!S || !S.pages || !S.pages.length) return;
  var doc = document, cur = 0, added = [], hidden = [], focusKey = null, focusKind = null, focusLabel = '';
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

  function pick(kind, key) { try { if (window.parent && window.parent.__sampaikanPick) window.parent.__sampaikanPick(kind, key); } catch (e) {} }

  /* ---- penanda ---- */
  function mark() {
    Object.keys(S.fields || {}).forEach(function (key) {
      S.fields[key].forEach(function (f) { var el = q(f.sel); if (el) { el.setAttribute('data-ed-text', key); el.classList.toggle('ed-on', focusKind === 'text' && focusKey === key); } });
    });
    Object.keys(S.media || {}).forEach(function (slot) {
      var m = S.media[slot], el = q(m.sel, m.index); if (el) el.setAttribute('data-ed-media', slot);
    });
  }
  function visible(el) { return el && el.offsetParent !== null && el.getBoundingClientRect().width > 4; }
  function chips() {
    layer.textContent = '';
    $$('[data-ed-media]').forEach(function (el) {
      if (!visible(el)) return;
      var r = el.getBoundingClientRect(), n = (el.getAttribute('data-ed-media') || '').replace('foto', '');
      var c = doc.createElement('div'); c.className = 'ed-chip media'; c.textContent = 'Foto ' + n + ' · ketuk untuk ganti';
      c.style.left = Math.max(0, r.left) + 'px'; c.style.top = Math.max(0, r.top) + 'px'; layer.appendChild(c);
    });
    if (focusKind === 'text') {
      var el = $$('[data-ed-text="' + focusKey + '"]').filter(visible)[0];
      if (el) {
        var r = el.getBoundingClientRect(), c = doc.createElement('div'); c.className = 'ed-chip'; c.textContent = '✎ ' + (focusLabel || focusKey);
        c.style.left = Math.max(0, r.left) + 'px'; c.style.top = Math.max(18, r.top - 2) + 'px'; layer.appendChild(c);
      }
    }
  }
  function refresh() { mark(); chips(); }

  /* ---- halaman ---- */
  function goto(i) {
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
  function setText(key, v) {
    (S.fields[key] || []).forEach(function (f) {
      var el = q(f.sel); if (!el) return;
      el.textContent = v ? (f.tpl ? f.tpl.replace('{v}', function () { return v; }) : v) : '';
    });
    refresh();
  }
  function setMedia(slot, url) {
    var m = (S.media || {})[slot]; if (!m) return;
    var el = q(m.sel, m.index); if (el) { el.src = url; el.removeAttribute('srcset'); }
    refresh();
  }
  function focus(kind, key, label) {
    focusKind = kind; focusKey = key; focusLabel = label || '';
    var el = kind === 'text' ? $$('[data-ed-text="' + key + '"]').filter(visible)[0] : q('[data-ed-media="' + key + '"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    refresh(); setTimeout(refresh, 400);
  }
  function pageOf(kind, key) {
    var src = kind === 'text' ? (S.fields[key] || [])[0] : (S.media || {})[key];
    return src && typeof src.page === 'number' ? src.page : 0;
  }

  /* ---- interaksi: klik hanya memilih area, tidak menjalankan alur template ---- */
  function onTap(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ed-text],[data-ed-media]') : null;
    e.preventDefault(); e.stopPropagation();
    if (!t) return;
    if (t.hasAttribute('data-ed-media')) pick('media', t.getAttribute('data-ed-media'));
    else pick('text', t.getAttribute('data-ed-text'));
  }
  ['click', 'auxclick', 'dblclick', 'submit'].forEach(function (ev) { doc.addEventListener(ev, onTap, true); });
  ['pointerdown', 'touchstart', 'mousedown'].forEach(function (ev) {
    doc.addEventListener(ev, function (e) { if (e.target && e.target.closest && !e.target.closest('[data-ed-text],[data-ed-media]')) e.stopPropagation(); }, true);
  });
  addEventListener('resize', refresh);
  doc.addEventListener('scroll', refresh, true);
  setInterval(refresh, 700);

  window.__editor = {
    pages: S.pages.map(function (p) { return { label: p.label }; }),
    goto: goto, setText: setText, setMedia: setMedia, focus: focus, pageOf: pageOf,
    current: function () { return cur; }
  };
  var start = function () { goto(0); try { if (window.parent && window.parent.__sampaikanReady) window.parent.__sampaikanReady(window.__editor); } catch (e) {} };
  if (doc.readyState === 'complete') setTimeout(start, 300); else addEventListener('load', function () { setTimeout(start, 300); });
})();
