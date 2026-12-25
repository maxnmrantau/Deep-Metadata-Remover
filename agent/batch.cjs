'use strict';
const fs=require('node:fs'),p=require('node:path'),os=require('node:os');
const {parentPort,workerData}=require('node:worker_threads');
const {spawnSync}=require('node:child_process');
const {pipeline}=require('node:stream/promises');
const {processMedia,processImage,crc32}=require('./engine.cjs');
const {zipFiles,outputName}=require('../src/archive.js');
const {pathFor,dest,artInfo,guard}=require('./paths.cjs');
const {root,id,dir,config,stop}=workerData;
const cancelled=()=>!!Atomics.load(stop,0);
function check(){if(cancelled())throw Error('Dibatalkan.')}
function review(msg){throw Object.assign(Error(msg),{review:true})}
const started=Date.now(),used=new Set();
const prefix=dest+'/'+id+'/';
const files=config.files.map(x=>({id:x.id,input:x.input,original:x.file.name,state:'waiting'}));
const summary={total:files.length,done:0,scan:0,review:0,failed:0,cancelled:0};
let stage;
function decode(source,kind,asPNG=false){
  check();
  const args=['-nostdin','-v','error','-xerror','-protocol_whitelist','file','-threads','1','-i',source,
    '-map',kind==='audio'?'0:a:0':'0:v:0','-map_metadata','-1','-threads','1'];
  if(kind==='audio')args.push('-c:a','pcm_f32le');
  else args.push('-frames:v','1','-c:v',asPNG?'png':'rawvideo','-pix_fmt','rgba');
  const x=spawnSync('ffmpeg',[...args,...(asPNG?['-f','image2pipe']:['-f','hash','-hash','sha256']),'-'],
    {timeout:90000,maxBuffer:asPNG?5242880:65536,windowsHide:true});
  check();
  if(x.error?.code==='ENOENT')review('FFmpeg tidak ditemukan di PATH. Instal FFmpeg untuk verifikasi.');
  if(x.status!==0||!x.stdout?.length)review('Dekode FFmpeg gagal atau melebihi batas. Periksa format dan isi file.');
  if(asPNG)return x.stdout;
  const digest=x.stdout.toString().trim();
  if(!/^SHA256=[0-9a-f]{64}$/.test(digest)||digest.endsWith('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'))
    review('Dekode tidak menghasilkan data.');
  return digest;
}
function stageFile(name,data){
  const file=p.join(stage,name);
  fs.writeFileSync(file,data,{mode:0o600,flag:'wx'});return file;
}
let last;
function coverFor(rel){
  if(last?.rel===rel)return last.blob;
  const stat=artInfo(root,rel);
  const bytes=new Uint8Array(fs.readFileSync(pathFor(root,rel)));
  const img=processImage(bytes,true);
  guard(img.output&&['PNG','JPG'].includes(img.report.format)&&img.report.width*img.report.height<=16000000,'Sampul tidak valid.');
  if(img.report.notes.some(x=>x.includes('ICC')))review('Gunakan sampul sRGB tanpa profil ICC atau gunakan mode web untuk normalisasi.');
  const src=stageFile('cover.'+img.report.format.toLowerCase(),img.output);
  const converted=decode(src,'image',true);
  const blob=new File([img.report.orientation?converted:bytes],stat.name);
  last={rel,blob};return blob;
}
async function one(f,opt){
  const input=pathFor(root,f.input),s=fs.statSync(input);
  f.bytes=s.size;
  if(f.bytes>192*1048576)review('Ukuran file melebihi 192 MiB.');
  const raw=fs.readFileSync(input);
  guard(raw.length===s.size,'Ukuran input berubah.');
  const clean=config.mode==='clean',settings={tags:opt.tags};
  if(opt.cover)settings.cover=coverFor(opt.cover);
  check();
  const {report,output,checks}=await processMedia(new Uint8Array(raw.buffer,raw.byteOffset,raw.length),clean,settings);
  check();
  f.before=report;
  if(report.warnings.length)review(report.warnings.join(' · '));
  if(!clean){f.state='scan';return}
  if((opt.cover||Object.keys(opt.tags||{}).length)&&report.kind!=='audio')review('File yang akan diberi tag tidak berisi audio.');
  guard(output&&checks?.rescan,'Verifikasi struktur gagal.');
  if(['audio','image'].includes(report.kind)){
    const ext=report.format.toLowerCase();
    const src=stageFile('input.'+ext,raw),dst=stageFile('verified.'+ext,output);
    const a=decode(src,report.kind),b=decode(dst,report.kind);
    guard(a===b,'Isi hasil dekode berubah.');
    if(report.kind==='audio')checks.decodedPCM={identical:true,method:'FFmpeg PCM f32le SHA-256'};
    else checks.decodedImage=true;
  }
  check();
  const name=outputName(f.original,report.format,used,!!checks.written?.length);
  const crc=crc32(output);
  check();
  const target=p.join(dir,name);
  try{fs.writeFileSync(target,output,{flag:'wx',mode:0o600})}
  catch(e){if(e.code!=='EEXIST')fs.rmSync(target,{force:true});throw e}
  f.output={name,bytes:output.length,crc};f.verification=checks;f.state='done';
}
async function batch(){
  for(const [i,f] of files.entries()){
    const opt=config.files[i];
    if(!cancelled()){
      parentPort.postMessage({state:'running',jobId:id,completed:i,total:files.length,current:f.id,summary});
      stage=fs.mkdtempSync(p.join(os.tmpdir(),'dmr-'));
      try{await one(f,opt)}
      catch(e){f.state=cancelled()?'cancelled':e.review?'review':'failed';f.error=e.message}
      finally{fs.rmSync(stage,{force:true,recursive:true})}
    }else f.state='cancelled';
    if(['review','failed','cancelled'].includes(f.state)&&(opt.cover||Object.keys(opt.tags||{}).length))f.plan={tags:opt.tags,cover:opt.cover};
    summary[f.state]++;
  }
  const status={jobId:id,state:summary.cancelled?'cancelled':'complete',summary,report:prefix+'report.json'};
  if(config.zip&&summary.done){
    const target=p.join(dir,'hasil.zip');
    try{
      const rows=[];
      for(const {output:o} of files)if(o)rows.push({name:o.name,crc:o.crc,blob:await fs.openAsBlob(p.join(dir,o.name))});
      const zip=zipFiles(rows);
      await pipeline(zip.stream(),fs.createWriteStream(target,{flags:'wx',mode:0o600}));
      status.archive=prefix+'hasil.zip';
    }catch(e){if(e.code!=='EEXIST')fs.rmSync(target,{force:true});status.archiveError=e.message}
  }
  status.elapsedMs=Date.now()-started;
  fs.writeFileSync(p.join(dir,'report.json'),JSON.stringify({version:'3.0',mode:config.mode,zipRequested:config.zip,...status,files},null,2),{flag:'wx',mode:0o600});
  parentPort.postMessage(status);
}
batch().catch(e=>parentPort.postMessage({error:e.message}));
