/* Admin Sampaikan: data CONTOH. Ganti ORDERS dengan data asli dari backend-mu. */
(function () {
  'use strict';
  var ORDERS = [
    { inv:'INV-SMP-8821', client:'Raka untuk Nadira', slug:'sampaikan.id/nadira24', tpl:'Velvet Midnight Birthday', total:70000, status:'Diproses' },
    { inv:'INV-SMP-8820', client:'Dimas untuk Alya', slug:'sampaikan.id/alya-anniv', tpl:'Dear My Forever', total:55000, status:'Selesai' },
    { inv:'INV-SMP-8819', client:'Fajar untuk Clarissa', slug:'sampaikan.id/for-clarissa', tpl:'Will You Be Mine?', total:35000, status:'Menunggu bayar' },
    { inv:'INV-SMP-8818', client:'Nadia untuk Bima', slug:'sampaikan.id/bima-grad', tpl:'Golden Chapter Graduation', total:55000, status:'Selesai' },
    { inv:'INV-SMP-8817', client:'Kevin untuk Tasya', slug:'sampaikan.id/museum-kita', tpl:'Museum of Us', total:85000, status:'Diproses' }
  ];
  var STATUSES=['Menunggu bayar','Diproses','Selesai'];
  var STATUS_CLASS={'Selesai':'st-done','Diproses':'st-work','Menunggu bayar':'st-wait'};
  function $(s){return document.querySelector(s);}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function rupiah(n){return 'Rp '+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
  function count(s){return ORDERS.filter(function(o){return o.status===s;}).length;}
  function topTemplate(){var t={},best='';ORDERS.forEach(function(o){t[o.tpl]=(t[o.tpl]||0)+1;if(!best||t[o.tpl]>t[best])best=o.tpl;});return best;}
  function renderStats(){var sum=ORDERS.reduce(function(a,o){return a+o.total;},0),open=ORDERS.length-count('Selesai');var items=[['Jumlah pesanan',ORDERS.length],['Nilai seluruh pesanan',rupiah(sum)],['Belum selesai',open],['Template paling sering',topTemplate()]];$('#stats').innerHTML=items.map(function(i){return '<div><dt>'+esc(i[0])+'</dt><dd>'+esc(i[1])+'</dd></div>';}).join('');}
  function renderBars(){var max=ORDERS.length||1;$('#status-bars').innerHTML=STATUSES.map(function(s){var n=count(s);return '<li><span>'+esc(s)+'</span><span class="bar-track"><span class="bar-fill" style="width:'+Math.round(n/max*100)+'%"></span></span><span>'+n+'</span></li>';}).join('');}
  function renderRows(){var q=$('#search').value.toLowerCase(),st=$('#status').value;var list=ORDERS.filter(function(o){var hit=(o.inv+' '+o.client+' '+o.tpl).toLowerCase().indexOf(q)!==-1;return hit&&(st==='all'||o.status===st);});$('#rows').innerHTML=list.map(function(o){return '<tr><td class="inv-no">'+esc(o.inv)+'</td><td>'+esc(o.client)+'<span class="sub">'+esc(o.slug)+'</span></td><td>'+esc(o.tpl)+'</td><td>'+rupiah(o.total)+'</td><td><span class="status '+STATUS_CLASS[o.status]+'">'+esc(o.status)+'</span></td></tr>';}).join('');$('#empty').hidden=list.length>0;}
  $('#search').addEventListener('input',renderRows);$('#status').addEventListener('change',renderRows);renderStats();renderBars();renderRows();
})();