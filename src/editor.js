'use strict';
let defaults=null,coverFile=null,coverURL=null,editMode='manual',csvPlan=[],parseVersion=0;
function isAudio(r){return r.report?r.report.kind==='audio':audioExt.test(r.file.name)}
function settingsFor(r){return isAudio(r)?(r.plan??defaults??{}):{}}
function planned(r){
  const p=settingsFor(r);return Object.keys(p.tags||{}).length+Number(!!p.cover);
}
function invalidate(r){
  if(r.blob){r.status=r.report?'scan':'ready';r.blob=null;r.checks=undefined;r.name=undefined;r.crc=undefined}
}
function configure(r,plan){invalidate(r);r.plan=plan}
function clearPlans(){
  for(const r of rows)if(isAudio(r)){if(planned(r))invalidate(r);delete r.plan}
  defaults=null;
}
function updateSettings(){
  const n=rows.filter(planned).length;
  const on=!!(n||defaults);
  $('editAll').disabled=$('resetAll').disabled=!!job;
  $('editAll').classList.toggle('configured',on);
  $('resetAll').hidden=!on;
  $('editSummary').textContent=n?'Tag baru untuk '+n+' audio':defaults?'Berlaku untuk audio berikutnya':'Opsional · Manual atau CSV';
}
function editorError(error=''){
  $('tagError').textContent=error;$('tagError').hidden=!error;
  if(error)$('tagError').scrollIntoView({block:'nearest'});
}
function changeCover(file){
  if(coverURL)URL.revokeObjectURL(coverURL);coverFile=file;coverURL=null;
  $('coverName').textContent=file?file.name+' · '+pretty(file.size):'JPG atau PNG hingga 5 MiB';
  $('dropCover').hidden=!file;
  if(file){
    const img=new Image();img.alt='Pratinjau sampul';coverURL=URL.createObjectURL(file);img.src=coverURL;
    $('coverPreview').replaceChildren(img);
  }else $('coverPreview').innerHTML=ic('picture');
}
function fillManual(plan={}){
  for(const k of Object.keys(FIELDS))$('tag_'+k).value=plan?.tags?.[k]||'';
  changeCover(plan?.cover||null);editorError();
}
function loadScope(){
  const sel=rows.find(r=>r.id===+$('scope').value);
  fillManual(sel?settingsFor(sel):defaults);
  $('policy').textContent=(sel?'Hanya file ini yang diatur. ':'Mengganti setelan semua audio di antrean dan audio berikutnya. ')+
  'Tag lama dibuang. Kolom kosong tidak ditulis. Sampul dibersihkan sebelum disisipkan.';
}
function toggleEdit(tab){
  editMode=tab;const csv=tab==='csv';
  $('manualTab').setAttribute('aria-pressed',String(!csv));$('csvTab').setAttribute('aria-pressed',String(csv));
  $('manualBody').hidden=csv;$('csvBody').hidden=!csv;
  $('applyEdit').textContent=csv?'Terapkan CSV':'Terapkan tag';
  editorError();if(csv)previewCsv();
}
function openEditor(r){
  if(job)return;
  const sel=$('scope');sel.replaceChildren(new Option('Semua file audio','all'));
  for(const item of rows.filter(isAudio))sel.add(new Option('#'+item.id+' · '+item.file.name,String(item.id)));
  sel.value=r?String(r.id):'all';loadScope();toggleEdit('manual');
  $('editor').showModal();$('manualBody').parentNode.scrollTop=0;
}
async function previewCsv(){
  const id=++parseVersion;csvPlan=[];$('csvPreview').replaceChildren();editorError();
  const file=$('csvFile').files[0];if(!file)return;
  try{
    if(file.size>2000000)throw Error('File CSV maksimal 2 MB.');
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if(id!==parseVersion||editMode!=='csv')return;
    csvPlan=sheetMatch(text,rows.filter(isAudio),$('csvArt').files);
    if(new Set(csvPlan.map(x=>x.r.id)).size!==csvPlan.length){csvPlan=[];throw Error('Nama audio ambigu. Gunakan pengaturan per file.')}
    $('csvPreview').innerHTML='<p>'+csvPlan.length+' baris cocok · hingga 30 baris ditampilkan</p>'+csvPlan.slice(0,30).map(({r,tags,cover})=>'<div><b>'+esc(r.file.name)+'</b><span>'+esc([...Object.values(tags),cover?.name].filter(Boolean).join(' · ')||'Bersihkan saja')+'</span></div>').join('');
  }catch(e){if(id===parseVersion&&editMode==='csv')editorError(e.message)}
}
function saveTemplate(){
  const audio=rows.filter(isAudio);
  const rowsCsv=[['filename',...Object.keys(FIELDS),'cover']];
  for(const r of audio.length?audio:[{file:{name:'Contoh.mp3'}}]){
    const name=r.file.name;
    rowsCsv.push([/^[=+@-]/.test(name)?"'"+name:name,...Object.keys(FIELDS).map(()=>''),'']);
  }
  const body=rowsCsv.map(row=>row.map(s=>'"'+s.replace(/"/g,'""')+'"').join(',')).join('\r\n');
  save(new Blob(['\ufeff',body,'\r\n'],{type:'text/csv;charset=utf-8'}),'Templat-tag-audio.csv');
}
function initEditor(){
  $('tagFields').innerHTML=Object.entries(FIELDS).map(([key,label])=>'<label class="group">'+label+'<input id="tag_'+key+'" maxlength="240" autocomplete="off" '+(['track','year'].includes(key)?'inputmode="numeric"':'')+'></label>').join('');
  $('manualTab').onclick=()=>toggleEdit('manual');$('csvTab').onclick=()=>toggleEdit('csv');
  $('scope').onchange=loadScope;
  $('editAll').onclick=()=>openEditor();
  $('resetAll').onclick=()=>{clearPlans();draw();notice('Tag baru dibatalkan. Proses ulang audio yang terdampak.')};
  $('closeEdit').onclick=()=>$('editor').close();
  $('editor').onclose=()=>{
    parseVersion++;csvPlan=[];changeCover(null);$('csvArt').value='';$('csvFile').value='';$('csvPreview').replaceChildren();fillManual();
  };
  $('template').onclick=saveTemplate;
  $('csvFile').onchange=$('csvArt').onchange=previewCsv;
  $('chooseCover').onclick=()=>$('coverPick').click();
  $('coverPick').onchange=()=>{
    const f=$('coverPick').files[0];$('coverPick').value='';if(!f)return;
    try{validateCover(f);changeCover(f);editorError()}catch(e){editorError(e.message)}
  };
  $('dropCover').onclick=()=>changeCover(null);
  $('clearEdit').onclick=()=>{
    if(editMode==='manual')fillManual();
    else{$('csvArt').value='';$('csvFile').value='';previewCsv()}
  };
  $('applyEdit').onclick=()=>{
    try{
      if(editMode==='csv'){
        if(!csvPlan.length)throw Error('Pilih CSV yang cocok dengan antrean terlebih dahulu.');
        for(const {r,tags,cover} of csvPlan)configure(r,{tags,cover});
      }else{
        const tags=normalizeTags(Object.fromEntries(Object.keys(FIELDS).map(k=>[k,$('tag_'+k).value])));
        const plan={tags,cover:coverFile};
        if($('scope').value==='all'){
          for(const r of rows.filter(isAudio))configure(r,undefined);
          defaults=Object.keys(tags).length||coverFile?plan:null;
        }else configure(rows.find(r=>r.id===+$('scope').value),plan);
      }
      $('editor').close();pickMode(true);clearFilter();draw();notice('Pengaturan tersimpan untuk sesi ini. Jalankan Deep Clean untuk membuat salinan.');
    }catch(e){editorError(e.message)}
  };
}
