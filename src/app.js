'use strict';
const $=id=>document.getElementById(id);
const paths={
compare:'M3 5h18v14H3z M12 5v14 M6 9h3 M6 13h3 M15 9h3 M15 13h2',
terminal:'M3 4h18v16H3z M7 9l3 3-3 3m6 0h4',retry:'M3 11a9 9 0 1 1 2 7 M3 5v6h6',
tag:'M3 3h9l9 9-9 9-9-9z M9 8a1 1 0 1 0-2 0 1 1 0 1 0 2 0',
edit:'M4 16L16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
picture:'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 6 M10 9a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0',
video:'M3 5h13v14H3z M16 10l5-3v10l-5-3z',
shield:'M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6z M8.5 12l2.5 2.5 4.5-5',
book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
moon:'M21 14A9 9 0 1 1 10 3 7 7 0 0 0 21 14Z',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4',
add:'M12 5v14M5 12h14',x:'M6 6l12 12M6 18 18 6',
audio:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
list:'M8 6h13M8 12h13M8 18h13M3 6h.4M3 12h.4M3 18h.4',
trash:'M3 6h18M5 6l1 14h12l1-14M9 6V3h6v3M10 10v6m4-6v6',
folder:'M2 8V5a1 1 0 0 1 1-1h6l2 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8ZM2 10h20',
file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6',
zip:'M5 3h9l5 5v13H5zM14 3v6h5M10 3v2m0 3v1m0 3v1m-1 3h2v2H9z',
download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M15 15l6 6',
spark:'M9 3c1.3 6.3 2.7 7.7 8 9-5.3 1.2-6.7 2.7-8 9-1.2-6.3-2.7-7.8-8-9 5.3-1.3 6.8-2.7 8-9ZM19 2v6m-3-3h6m-2 11v4m-2-2h4',
scan:'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M3 12h18',
lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
device:'M3 4h18v13H3zM8 21h8m-4-4v4',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.3',
upload:'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',stop:'M5 5h14v14H5z',
right:'M9 6l6 6-6 6'
};
const ic=name=>'<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg></i>';
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=ic(el.dataset.i));
const esc=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
function theme(dark){
  document.documentElement.classList.toggle('night',dark);
  $('theme').innerHTML=ic(dark?'sun':'moon');$('theme').title=dark?'Tema terang':'Tema gelap';
  try{localStorage.setItem('dmr-theme',dark?'night':'day')}catch{}
}
try{theme(localStorage.getItem('dmr-theme')==='night')}catch{theme(false)}
$('theme').onclick=()=>theme(!document.documentElement.classList.contains('night'));
function artwork(){
  const canvas=$('art'),w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
  if(!w||!h)return;
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  const ctx=canvas.getContext('2d');ctx.scale(d,d);
  const width=w>740?w*.56:Math.min(470,w*.7),left=w-width;
  ctx.translate(left,0);ctx.scale(width/630,h/265);
  const glow=ctx.createRadialGradient(445,139,18,445,139,270);
  glow.addColorStop(0,'#00a88b50');glow.addColorStop(1,'#04a58f00');ctx.fillStyle=glow;ctx.fillRect(0,0,630,265);
  for(let y=10;y<265;y+=18)for(let x=20;x<630;x+=18){
    ctx.globalAlpha=x/630*.28;ctx.fillStyle='#91e9db';ctx.fillRect(x,y,1.15,1.15);
  }
  // Three superimposed ribbons. Layer spacing varies along the horizontal axis.
  const g=(x,c,s)=>Math.exp(-(((x-c)/s)**2));
  const wave=(x,t,l)=>136+
    (l===0?24*g(x,153,66)-72*g(x,265+t*53,71)+75*g(x,373+t*66,65)-58*g(x,526,68)+30*g(x,654,80)+t*28:
    l===1?-20*g(x,172,55)+58*g(x,281+31*t,73)-100*g(x,420+62*t,66)+68*g(x,530+46*t,75)-31*g(x,672,61)+t*18:
    -34*g(x,183+t*60,69)+50*g(x,325,75)-30*g(x,452,70)+19*g(x,551+t*39,66)+t*32);
  for(const layer of [2,0,1]){
    let grad=ctx.createLinearGradient(10,0,630,0);
    const col=layer===0?'#40e5ee':layer===1?'#7fffce':'#26c6d0';
    grad.addColorStop(0,col+'00');grad.addColorStop(.3,col+'72');grad.addColorStop(.67,col);grad.addColorStop(1,col+'a3');
    ctx.strokeStyle=grad;
    for(let j=0;j<42;j++){
      const t=j/41;
      ctx.globalAlpha=(layer===2?.21:.55)*(1-t*.86);ctx.lineWidth=j===0?1.7:.78;
      ctx.beginPath();for(let x=0;x<640;x+=2)ctx.lineTo(x,wave(x,t,layer));ctx.stroke();
    }
  }
  for(let x=64;x<630;x+=5){
    const amp=(.16+.84*Math.abs(Math.sin(x*32.44))**2)*(12+g(x,414,89)*42+g(x,247,33)*20);
    ctx.strokeStyle='#b2ffea';ctx.globalAlpha=.24*Math.min(1,(x-64)/220);ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(x,135-amp*.5);ctx.lineTo(x,135+amp*.5);ctx.stroke();
  }
  for(const [x,l] of [[206,1],[300,0],[415,1],[549,0]]){
    const y=wave(x,0,l);ctx.fillStyle='#d3fff1';ctx.globalAlpha=.94;
    ctx.beginPath();ctx.arc(x,y,2.7,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();
  }
  if(w<900){
    const grad=ctx.createLinearGradient(0,0,630,0);grad.addColorStop(0,'#072e34');grad.addColorStop(.55,'#072e34bd');grad.addColorStop(1,'#072e3433');
    ctx.globalAlpha=1;ctx.fillStyle=grad;ctx.fillRect(0,0,630,265);
  }
}
artwork();new ResizeObserver(artwork).observe($('hero'));
const pretty=n=>n<1024?n+' B':(n<1048576?(n/1024).toFixed(1)+' KiB':(n/1048576).toFixed(2)+' MiB').replace('.',',');
const labels={ready:'Menunggu',scan:'Dianalisis',done:'Terverifikasi',review:'Perlu diperiksa',failed:'Gagal',running:'Memproses'};
let sequence=0,rows=[],job=null,timer,playerURL;
const clean=()=>document.querySelector('input[name=mode]:checked').value==='clean';
const ready=()=>rows.filter(r=>r.status==='done'&&r.blob);
function notice(text){
  clearTimeout(timer);$('toast').textContent=text;$('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,4800);
}
function pickMode(isClean){
  document.querySelector('input[value="'+(isClean?'clean':'scan')+'"][name=mode]').checked=true;
  changeAction();
}
function changeAction(){
  const start=$('start');start.classList.toggle('stop',!!job);
  start.disabled=!job&&!rows.length;
  start.innerHTML=job?ic('stop')+'Hentikan proses':clean()?ic('spark')+'Bersihkan file':ic('scan')+'Mulai analisis';
  if(!job&&clean()&&rows.some(planned))start.innerHTML=ic('tag')+'Bersihkan & tulis tag';
  if(!job&&clean()&&rows.length&&rows.every(r=>r.status==='done'))start.innerHTML=ic('zip')+'Unduh semua ('+rows.length+')';
  if(job&&job.stop){start.disabled=true;start.textContent='Menghentikan…'}
}
function renderRow(r){
    const info=r.report, findings=info?info.entries.length+' temuan':'',st=r.status;
    const final=st==='done'?r.checks.after.entries.length:null;
    const meta=[pretty(r.file.size),info?.format,st==='failed'?'Buka detail untuk melihat alasan':st==='done'&&r.checks.written?.length?r.checks.written.length+' tag baru':''].filter(Boolean).join(' · ');
    const caption=final===null?'Lihat metadata · '+findings:'Bandingkan metadata · '+info.entries.length+' awal · '+final+' akhir';
    const compareButton=info&&st!=='running'?'<button class="peek" data-action="detail" aria-label="'+esc(caption+' · '+r.file.name)+'" title="'+esc(caption)+'">'+ic('compare')+'<span>'+info.entries.length+(final===null?'':' → '+final)+'</span></button>':'';
    const icon=info?.kind==='image'?'picture':info?.kind==='video'?'video':info?.kind==='pdf'?'file':isAudio(r)?'audio':'file';
    const pending=planned(r)&&st!=='done'?'<span class="pending">'+planned(r)+' tag baru disiapkan</span>':'';
    return '<div class="queueItem" data-row="'+r.id+'"><div class="row"><button class="openFile" data-action="detail" title="Lihat detail" '+(st==='running'?'disabled':'')+'><span class="fileIcon">'+ic(icon)+'</span><span><b class="filename">'+esc(r.file.name)+'</b><span class="meta">'+esc(meta)+'</span>'+pending+'</span><span class="status '+st+'">'+labels[st]+'</span></button>'+
      compareButton+(isAudio(r)?'<button class="plain" data-action="edit" title="Atur tag file ini" aria-label="Atur tag file ini" '+(job?'disabled':'')+'>'+ic('edit')+'</button>':'')+
      (st==='done'?'<button class="plain" data-action="save" title="Unduh salinan" aria-label="Unduh salinan">'+ic('download')+'</button>':'')+
      '<button class="plain" data-action="remove" title="Keluarkan file" aria-label="Keluarkan file" '+(job?'disabled':'')+'>'+ic('x')+'</button></div></div>';

}
function updateRow(r){
  if($('filter').value!=='all'){draw();return}
  const item=$('rows').querySelector('[data-row="'+r.id+'"]');
  if(item)item.outerHTML=renderRow(r);
  else draw();
}
function draw(){
  const n=rows.length,good=ready().length;
  $('count').textContent=n;$('empty').hidden=!!n;$('items').hidden=!n;
  $('removeAll').hidden=!n;
  for(const id of ['pick','sample','removeAll','pickFolder','modes','filter'])$(id).disabled=!!job;
  $('running').hidden=!job;updateSettings();
  changeAction();
  $('exports').hidden=!rows.some(r=>r.status!=='ready'&&r.status!=='running');
  const held=rows.filter(needsRetry).length;
  $('retry').hidden=!held;$('retry').disabled=!!job;$('retry').innerHTML=ic('retry')+'Ulangi tertahan ('+held+')';
  $('report').disabled=!!job;$('zip').hidden=!good;$('zip').disabled=!!job;
  $('zip').innerHTML=ic('zip')+'Unduh ZIP ('+good+')';
  $('summary').textContent=pretty(rows.reduce((s,r)=>s+r.file.size,0))+' · '+good+' lolos';
  const shown=rows.filter(r=>$('filter').value==='all'||r.status===$('filter').value);
  const f=$('filter').value;
  $('rows').innerHTML=shown.map(renderRow).join('')||(f==='all'?'':'<p class="meta">Tidak ada file dengan status ini.</p>');
}
$('filter').onchange=draw;
$('modes').onchange=changeAction;
function clearFilter(){$('filter').value='all'}
function add(list){
  if(job){notice('Tunggu hingga proses saat ini selesai.');return}
  if(!list.length)return;
  if(rows.length+list.length>5000){notice('Maksimal 5.000 file per antrean.');return}
  const added=[];
  for(const file of list){
    const row={file,status:'ready',id:++sequence};
    added.push(row);rows.push(row);
  }
  clearFilter();draw();return added;
}
$('pick').onclick=$('emptyPick').onclick=()=>$('files').click();
$('pickFolder').onclick=()=>$('folder').click();
if(!('webkitdirectory' in $('folder')))$('pickFolder').hidden=true;
for(const id of ['folder','files'])$(id).onchange=e=>{
  let files=[...e.target.files];e.target.value='';
  if(id==='folder'){
    let all=files.length;
    files=files.filter(f=>supportedExt.test(f.name));
    if(files.length!==all)notice((all-files.length)+' file dengan ekstensi lain dilewati.');
  }
  add(files);
};
let dragCount=0;
function dragStop(){dragCount=0;$('drag').hidden=true}
window.addEventListener('dragenter',e=>{if(e.dataTransfer.types.includes('Files')&&!$('dialog').open&&!$('editor').open){dragCount++;$('drag').hidden=false}});
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('dragleave',()=>{if(--dragCount<=0)dragStop()});
window.addEventListener('drop',e=>{e.preventDefault();dragStop();if(!$('dialog').open&&!$('editor').open)add(e.dataTransfer.files)});
window.addEventListener('blur',dragStop);
$('removeAll').onclick=()=>{
  if(rows.some(x=>x.blob)){
    show('Kosongkan antrean?','<p>Salinan dan laporan dalam sesi ini akan dilepas. File asli dan unduhan Anda tetap tersimpan.</p>','<button class="outline" id="no">Batal</button><button class="primary" id="yes">Kosongkan</button>');
    $('no').onclick=closeDialog;$('yes').onclick=()=>{closeDialog();rows=[];defaults=null;pickMode(false);draw()};
  }else {rows=[];defaults=null;pickMode(false);draw()}
};
function save(blob,name){
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
$('rows').onclick=e=>{
  const btn=e.target.closest('button[data-action]');if(!btn)return;
  const id=Number(btn.closest('[data-row]').dataset.row),r=rows.find(row=>row.id===id);
  if(!r)return;
  switch(btn.dataset.action){
    case 'edit':openEditor(r);break;
    case 'remove':if(!job){rows=rows.filter(x=>x!==r);if(!rows.length){defaults=null;pickMode(false)}draw()}break;
    case 'save':save(r.blob,r.name);break;
    case 'detail':detail(r);break;
  }
};
$('zip').onclick=()=>{try{save(zipFiles(ready()),'Hasil-metadata.zip')}catch(e){notice(e.message)}};
function sessionReport(){
  const files=rows.map(({id,file,report,name,status,checks,error,blob})=>({id,original:file.name,bytes:file.size,state:status,status:labels[status],error,before:report,after:checks?.after,verification:checks?{...checks,after:undefined}:undefined,output:blob?{name,bytes:blob.size}:undefined}));
  const summary={total:rows.length};
  for(const s of Object.keys(labels))summary[s]=rows.filter(r=>r.status===s).length;
  return {version:'3.0.2',summary,files};
}
$('report').onclick=()=>{
  save(new Blob([JSON.stringify(sessionReport(),null,2)],{type:'application/json'}),'Laporan-metadata.json');
  notice('Laporan memuat nama file dan nilai tag asli. Simpan secara privat.');
};
const workerURL=URL.createObjectURL(new Blob([$('workerText').textContent],{type:'text/javascript'}));
let pdfWorkerURL;
async function readFile(r,doClean,task){
  const pdf=await r.file.slice(0,5).text()==='%PDF-';checkStop(task);
  if(pdf&&!pdfWorkerURL)pdfWorkerURL=URL.createObjectURL(new Blob([$('pdfText').textContent,'\n',$('workerText').textContent],{type:'text/javascript'}));
  return new Promise((resolve,reject)=>{
    const handle=pdf?(task.pdf??=new Worker(pdfWorkerURL)):(task.worker??=new Worker(workerURL));
    const timer=setTimeout(()=>finish(null,'Waktu pemrosesan terlampaui.'),120000);
    function finish(data,error){
      clearTimeout(timer);handle.onmessage=handle.onerror=handle.onmessageerror=null;task.abort=null;
      if(error){
        handle.terminate();if(pdf)task.pdf=null;else task.worker=null;
        reject(new Error(error));
      }else resolve(data);
    }
    task.abort=()=>finish(null,'Dibatalkan');
    handle.onmessageerror=()=>finish(null,'Hasil pemrosesan tidak dapat dibaca.');
    handle.onerror=e=>{e.preventDefault();finish(null,'Pekerja lokal gagal dimuat. Buka HTML di Chrome atau Edge terbaru.')};
    handle.onmessage=e=>finish(e.data,e.data.error);
    try{handle.postMessage({file:r.file,clean:doClean,settings:doClean?settingsFor(r):{}})}catch(e){finish(null,e.message)}
  });
}
function review(message){let err=Error(message);err.review=true;throw err}
function checkStop(task){if(task.stop)throw Error('Dibatalkan')}
async function pcmCheck(file,other,report,task){
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!Offline)review('Browser ini tidak menyediakan dekoder audio lokal.');
  // Compare at the native sample rate in two separate decode operations.
  if(report.rate<8000||report.rate>96000||report.channels>8||report.channels*report.seconds*report.rate>48000000)
    review('Melebihi batas verifikasi PCM untuk sesi browser ini.');
  let ctx,a,b;
  try{
    ctx=new Offline(1,1,report.rate);
    a=await ctx.decodeAudioData(await file.arrayBuffer());checkStop(task);
    b=await ctx.decodeAudioData(await other.arrayBuffer());checkStop(task);
  }catch{review('Browser tidak dapat mendekode kedua file. Coba browser dengan codec yang sesuai atau periksa file asli.')}
  insistPcm(a.length>0&&a.length===b.length&&a.numberOfChannels===b.numberOfChannels&&a.sampleRate===b.sampleRate);
  if(report.format==='FLAC'||report.format==='WAV'){
    insistPcm(a.length===Math.round(report.rate*report.seconds)&&a.numberOfChannels===report.channels);
  }
  for(let i=0;i<a.numberOfChannels;i++){
    const x=a.getChannelData(i),y=b.getChannelData(i);
    for(let j=0;j<x.length;j++){if(x[j]!==y[j])insistPcm(false)}
    await new Promise(ok=>setTimeout(ok,0));checkStop(task);
  }
  return {identical:true,sampleRate:a.sampleRate,channels:a.numberOfChannels,samplesPerChannel:a.length};
}
function insistPcm(test){if(!test)throw Error('Sampel audio tidak identik atau durasi hasil dekode tidak sesuai.')}
const needsRetry=r=>r.status==='failed'||r.status==='review';
let lastAction='scan';
$('retry').onclick=()=>run(rows.filter(needsRetry),clean());
async function run(list,doClean){
  if(job||!list.length)return;
  lastAction=doClean?'clean':'scan';
  const task=job={stop:false,mode:lastAction,total:list.length,completed:0},used=new Set(ready().map(r=>r.name.toLowerCase()));
  clearFilter();$('progress').max=list.length;$('progress').value=0;
  let n=0;draw();
  for(const r of list){
    if(task.stop)break;
    const prior={...r};task.current=r.id;
    r.status='running';$('step').textContent=doClean?'Memindai dan membersihkan…':'Memindai struktur…';
    $('num').textContent=(n+1)+' / '+list.length;updateRow(r);
    try{
      if(r.file.size>192*1048576)review('File melebihi batas V3 sebesar 192 MiB per file.');
      const requestTags=doClean&&planned(r);
      const data=await readFile(r,doClean,task);checkStop(task);
      if(doClean&&data.report.kind==='audio'&&!isAudio(r)&&defaults){r.report=data.report;review('Audio terdeteksi dengan ekstensi lain. Periksa rencana tag dan ulangi.')}
      if(requestTags&&data.report.kind!=='audio')review('Tag audio tidak dapat diterapkan pada format ini. Periksa nama file.');
      r.report=data.report;r.error=undefined;
      if(r.report.warnings.length){
        r.status='review';r.error=r.report.warnings.join(' · ');r.blob=null;r.checks=undefined;
      }else if(doClean){
        if(r.report.kind==='audio'){
          $('step').textContent='Membandingkan audio…';
          data.checks.decodedPCM=await pcmCheck(r.file,data.blob,r.report,task);
        }else if(r.report.kind==='image'){
          $('step').textContent='Memeriksa gambar…';
          await verifyImage(r.file,data.blob);data.checks.decodedImage=true;
        }
        checkStop(task);
        r.blob=data.blob;r.crc=data.crc;r.checks=data.checks;r.status='done';r.name=outputName(r.file.name,r.report.format,used,!!data.checks.written?.length);
      }else r.status=r.blob?'done':'scan';
    }catch(err){
      if(task.stop){Object.assign(r,prior);r.report=prior.report;r.error=prior.error;break}
      r.error=err.message;r.status=err.review?'review':'failed';r.blob=null;r.checks=undefined;
    }
    task.completed=++n;$('progress').value=n;updateRow(r);
  }
  task.worker?.terminate();task.pdf?.terminate();job=null;
  if(!doClean&&!task.stop&&list.some(r=>r.status==='scan'))pickMode(true);
  draw();
  const bad=list.filter(r=>['failed','review'].includes(r.status)).length;
  const result=doClean
    ?'Total antrean · '+ready().length+' terverifikasi · '+rows.filter(r=>r.status==='review').length+' perlu diperiksa · '+rows.filter(r=>r.status==='failed').length+' gagal'
    :(n-bad)+' selesai dianalisis'+(bad?' · '+bad+' file tertahan':'');
  notice(task.stop?'Proses dihentikan. Hasil yang sudah selesai tetap tersedia.':result+'. Pilih baris untuk melihat detail.');
}
$('start').onclick=()=>{
  if(job){job.stop=true;job.abort?.();changeAction();return}
  const doClean=clean(),list=doClean?rows.filter(r=>r.status!=='done'):rows.slice();
  if(!list.length){$('zip').click();return}
  run(list,doClean);
};
function show(title,body,actions=''){
  $('dt').textContent=title;$('content').innerHTML=body;$('actions').innerHTML=actions;$('actions').hidden=!actions;
  $('dialog').showModal();$('content').scrollTop=0;
}
function closeDialog(){$('dialog').close()}
$('close').onclick=closeDialog;
$('dialog').onclose=()=>{if(playerURL)URL.revokeObjectURL(playerURL);playerURL=null;$('content').replaceChildren()};
$('dialog').onclick=e=>{if(e.target===$('dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog()}};
function detail(r){
  const info=r.report,done=r.status==='done',canRun=!job&&!done;
  let body='<p><span class="status '+r.status+'">'+labels[r.status]+'</span>'+pretty(r.file.size)+'</p>';
  if(r.error)body+='<div class="note '+r.status+'">'+esc(r.error)+'</div>';
  if(info){
    const desc=[info.format,info.codec,info.width&&info.height?info.width+' × '+info.height:'',info.rate?info.rate/1000+' kHz':'',info.seconds?info.seconds.toFixed(2)+' detik':'',info.pageCount?info.pageCount+' halaman':''];
    body+='<p>'+esc(desc.filter(Boolean).join(' · '))+'</p>';
    body+=comparison(r,true);
    if(done){
      const written=r.checks.written||[];
      const verification=info.kind==='audio'?'Byte audio dan '+r.checks.decodedPCM.samplesPerChannel.toLocaleString('id-ID')+' sampel per kanal identik.':info.kind==='image'?'Data gambar identik. Salinan dapat didekode.':info.kind==='video'?'Byte media dan tabel sampel diperiksa tanpa enkode ulang.':'Jumlah halaman dan byte aliran konten cocok.';
      body+='<div class="note done"><strong>'+info.entries.length+' temuan awal · '+r.checks.after.entries.length+' temuan pada salinan</strong><br>'+verification+'<br>Salinan · '+esc(r.name)+' ('+pretty(r.blob.size)+')</div>';
      if(written.length)body+='<h3>Tag baru terverifikasi ('+written.length+')</h3>'+written.map(e=>'<div class="entry"><b>'+esc(e.key)+'</b><span>'+esc(e.value)+'</span></div>').join('');
    }else if(r.status==='scan')body+='<div class="note scan">Pemindaian selesai. Jalankan Deep Clean untuk membuat salinan.</div>';
    if(!done&&planned(r)){
      const s=settingsFor(r);
      body+='<h3>Tag baru yang akan ditulis</h3><p>'+esc([...Object.entries(s.tags||{}).map(([k,value])=>FIELDS[k]+' · '+value),s.cover?.name].filter(Boolean).join(' / '))+'</p>';
    }
    if(info.kind==='audio')body+='<h3>'+ (done?'Dengarkan salinan':'Dengarkan file asli')+'</h3><audio controls preload="none"></audio>';
    if(info.kind==='image'&&info.width*info.height<=48000000)body+='<img alt="Pratinjau gambar" class="previewMedia">';
    if(info.kind==='video')body+='<video class="previewMedia" preload="none" controls></video>';
    if(info.notes.length)body+='<h3>Informasi teknis</h3><ul>'+info.notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>';
    const counts=k=>info.entries.filter(x=>x.kind===k).length;
    body+='<h3>Temuan pada file asli ('+info.entries.length+')</h3><p>'+counts('tag')+' umum · '+counts('hidden')+' tersembunyi · '+counts('cover')+' sampul · '+counts('review')+' blok bermasalah</p>';
    if(info.entries.length){
      body+='<div style="margin:12px 0"><select id="kind" aria-label="Jenis temuan"><option value="all">Semua temuan</option><option value="tag">Tag umum</option><option value="hidden">Tersembunyi</option><option value="cover">Sampul</option><option value="review">Perlu diperiksa</option></select></div><div id="findings"></div>';
    }else body+='<p>Tidak ditemukan tag dalam cakupan pemindaian V3.</p>';
  }else if(r.status==='ready')body+='<p>Jalankan analisis untuk melihat struktur dan metadata file ini.</p>';
  show(r.file.name,body,done?'<button class="primary" id="single">'+ic('download')+'Unduh salinan</button>':canRun?'<button id="once" class="outline">'+ic('scan')+'Analisis</button><button id="single" class="primary">'+ic('spark')+'Deep Clean</button>':'');
  function preview(e){
    if(!e.binaryPreview)return '';
    const z=e.binaryPreview;
    return '<small>Awal blok (hex) · '+esc(z.hex)+'</small>'+
      (z.prefix?'<small>Cuplikan · '+esc(z.prefix)+'</small>':'')+
      (z.markers.length?'<small>Penanda dalam '+pretty(z.inspectedBytes)+' pertama · '+esc(z.markers.join(', '))+'</small>':'');
  }
  if($('kind')){
    const drawTags=()=>{
      const kind=$('kind').value,entries=info.entries.filter(x=>kind==='all'||x.kind===kind);
      $('findings').innerHTML=entries.slice(0,150).map(e=>'<div class="entry"><span><strong>'+esc(e.key)+'</strong><small>'+esc(e.source)+'</small></span><span>'+esc(e.value)+preview(e)+'<small>'+[e.pos!=null?'Offset '+e.pos:'',e.size!=null?pretty(e.size):''].filter(Boolean).join(' · ')+'</small></span></div>').join('')||(entries.length?'':'<p>Tidak ada temuan jenis ini.</p>');
      if(entries.length>150)$('findings').insertAdjacentHTML('beforeend','<p>150 temuan pertama ditampilkan. Seluruh daftar tersedia di laporan JSON.</p>');
    };
    $('kind').onchange=drawTags;drawTags();
  }
  const player=$('content').querySelector('audio,.previewMedia');
  if(player){playerURL=URL.createObjectURL(done?r.blob:r.file);player.src=playerURL}
  if(isAudio(r)&&!job){
    $('actions').insertAdjacentHTML('afterbegin','<button class="flat" id="perFile">'+ic('edit')+'Atur tag</button>');
    $('perFile').onclick=()=>{closeDialog();openEditor(r)};
  }
  if(done)$('single').onclick=()=>save(r.blob,r.name);
  else if(canRun){
    $('once').onclick=()=>{closeDialog();run([r],false)};
    $('single').onclick=()=>{closeDialog();run([r],true)};
  }
}
async function verifyImage(original,cleaned){
  let src,dst;
  try{
    src=await createImageBitmap(original);dst=await createImageBitmap(cleaned);
    if(src.width!==dst.width||src.height!==dst.height)review('Dimensi atau orientasi gambar berubah.');
  }catch{review('Gambar tidak dapat diverifikasi oleh browser.')}
  finally{src?.close();dst?.close()}
}
const bounds='<h3>Format dan batas V3.0</h3><ul><li>Audio MP3, WAV PCM atau float, FLAC, M4A satu trek AAC atau ALAC, OGG Vorbis, dan Opus dalam Ogg. Dukungan dekode bergantung pada browser. Informasi teknis pemutaran seperti Xing dipertahankan.</li><li>Gambar JPG, PNG dan WebP statis. Profil warna ICC serta orientasi yang diperlukan tetap ada. Sampul audio memakai JPG atau PNG hingga 5 MiB dan 16 MP.</li><li>MP4 dan MOV tanpa fragmentasi dengan satu mdat. Metadata kontainer ditangani tanpa mengubah data dalam bitstream. Ukuran hasil bisa tetap sama.</li><li>PDF hingga 48 MiB. Info, XMP dan ID dibersihkan. PDF terenkripsi atau bertanda tangan dilewati. Isi halaman, formulir, anotasi dan lampiran tidak disunting.</li></ul>'+
  '<h3>Verifikasi</h3><p>Batas 192 MiB per file, maksimal 5.000 temuan, gambar 48 MP, audio 48 juta sampel gabungan dan 8–96 kHz. File yang melampaui kemampuan verifikasi atau memiliki struktur asing dikeluarkan dari ZIP.</p><p>Nama dasar file dipertahankan. Watermark dalam sinyal, steganografi, data sistem operasi dan format yang tidak dikenali berada di luar cakupan. Nilai tag yang terbaca dipotong hingga 320 karakter. Penanda gambar sampul dipindai pada 1 MiB pertama.</p>';
$('limits').onclick=()=>show('Batas pemeriksaan',bounds);
$('help').onclick=()=>show('Panduan penggunaan','<h3>1. Pilih file dan periksa</h3><p>Gunakan Deep Analyze untuk membaca file tanpa mengubahnya. Klik nama file untuk melihat temuan. Setelah analisis, mode beralih ke Deep Clean. Anda yang memulai pembersihan.</p><h3>2. Tulis tag audio jika perlu</h3><p>Pilih Atur tag audio untuk mengisi data bersama, atau klik pensil di samping file untuk mengatur satu audio. Tersedia impor CSV dengan templat sesuai antrean. Pengaturan hanya aktif untuk sesi ini. Tag baru ditulis setelah tag lama dibersihkan. File selain audio hanya dibersihkan.</p><h3>3. Verifikasi dan simpan</h3><p>Hanya hasil terverifikasi yang dapat diunduh. Proses utama dan ZIP mencakup seluruh antrean meskipun filter aktif. Ulangi tertahan hanya menjalankan mode terpilih untuk file gagal atau yang perlu diperiksa. Laporan JSON terpisah berisi tag asli dan tag baru, jadi simpan secara privat. Unduh hasil sebelum menutup tab.</p>'+bounds);
function example(){
  // Three seconds of synthetic rain noise with genuine RIFF tags, no imported media.
  const enc=new TextEncoder(),str=s=>enc.encode(s),word=n=>Uint8Array.of(n,n>>8),num=n=>Uint8Array.of(n,n>>8,n>>16,n>>24);
  const chunk=(id,b)=>new Blob([str(id),num(b.size),b,new Uint8Array(b.size%2)]);
  const info=new Blob([str('INFO'),...Object.entries({INAM:'Hujan pagi',IART:'Studio Contoh',ICMT:'Rekaman untuk pengujian',ISFT:'Editor Audio 1.0'}).map(([k,v])=>chunk(k,new Blob([str(v),word(0)])))]);
  const raw=new Int16Array(44100*3);let state=57,noise=0;
  for(let i=0;i<raw.length;i++){state=Math.imul(1664525,state)+1013904223|0;noise=.9*noise+.1*state/2147483648;raw[i]=noise*5000*Math.sin(Math.PI*i/raw.length)}
  const fmt=new Blob([word(1),word(1),num(44100),num(88200),word(2),word(16)]);
  const riff=new Blob([str('WAVE'),chunk('fmt ',fmt),chunk('LIST',info),chunk('iXML',new Blob([str('<BWFXML><PROJECT>Demo Hujan</PROJECT><SCENE>Teras</SCENE></BWFXML>')])),chunk('data',new Blob([raw]))]);
  return new File([str('RIFF'),num(riff.size),riff],'Hujan pagi.wav',{type:'audio/wav'});
}
$('sample').onclick=()=>{const list=add([example()]);if(list)run(list,false)};
initEditor();
draw();
