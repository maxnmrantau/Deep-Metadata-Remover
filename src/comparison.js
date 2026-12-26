'use strict';
function comparison(r,expand=false){
  if(!r.report||r.status==='running')return '';
  const before=r.report.entries,after=r.status==='done'?r.checks?.after?.entries:undefined;
  const label=after?'Bandingkan metadata · '+before.length+' awal · '+after.length+' akhir':'Lihat metadata · '+before.length+' temuan';
  const values=(entries,empty)=>{
    if(!entries)return '<p class="emptyMeta">'+(r.status==='scan'?'Belum dibersihkan. Jalankan Deep Clean.':'Belum ada salinan terverifikasi.')+'</p>';
    if(!entries.length)return '<p class="emptyMeta">'+empty+'</p>';
    return '<dl>'+entries.slice(0,150).map(e=>'<div><dt>'+esc(e.key)+' <small>'+esc(e.source)+'</small></dt><dd>'+esc(e.value||'Tidak ada nilai teks')+'</dd></div>').join('')+'</dl>'+(entries.length>150?'<p>150 temuan pertama. Lihat laporan JSON untuk daftar lengkap.</p>':'');
  };
  return '<details class="compare"'+(expand?' open':'')+'><summary>'+label+'</summary><div class="pair"><section><h4>Sebelum · '+before.length+'</h4>'+
    values(before,'Tidak ada tag yang dikenali pada file asli.')+'</section><section><h4>Sesudah'+(after?' · '+after.length:'')+'</h4>'+
    values(after,'Tidak ada tag yang terdeteksi saat salinan dipindai ulang.')+'</section></div><p class="scope">'+
    (after?'Kolom sesudah dibaca dari salinan akhir, termasuk tag baru. ':'')+'Jumlah mencakup blok dan tag yang dikenali. Informasi teknis yang diperlukan tetap ada.</p></details>';
}
