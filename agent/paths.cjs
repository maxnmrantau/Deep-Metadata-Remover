'use strict';
const fs=require('node:fs'),p=require('node:path');
const {supportedExt,audioExt,sheetMatch,normalizeTags,FIELDS}=require('./engine.cjs');
const dest='DMR-results';
const guard=(x,m='Parameter tidak sesuai.')=>{if(!x)throw Error(m)};
function keys(o,list){
  guard(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>list.includes(k)),'Ada parameter yang tidak dikenal.');
}
function pathFor(root,relative,output=false){
  guard(typeof relative==='string'&&relative.length<=4096&&relative&&!p.isAbsolute(relative)&&!/[\0:]/.test(relative),'Gunakan jalur relatif.');
  const parts=relative.replaceAll('\\','/').split('/').filter(x=>x&&x!=='.');
  guard(!parts.includes('..')&&(output||parts[0]?.toLowerCase()!==dest.toLowerCase()),'Akses di luar folder input ditolak.');
  let x=root;
  for(const part of parts){
    guard(!/[. ]$/.test(part),'Nama folder atau file tidak valid.');
    x=p.join(x,part);
    const stat=fs.lstatSync(x);
    guard(!stat.isSymbolicLink()&&(stat.isDirectory()||stat.isFile()),'Tautan dan file khusus dilewati.');
  }
  const rel=p.relative(root,fs.realpathSync(x));
  guard(rel!=='..'&&!rel.startsWith('..'+p.sep)&&!p.isAbsolute(rel),'Di luar folder kerja.');
  return x;
}
function inputs(root,items){
  guard(Array.isArray(items)&&items.length&&items.length<=5000,'Pilih 1–5.000 input.');
  const all=[];
  let visited=0;
  function collect(rel,depth){
    guard(depth<40&&++visited<=50000,'Folder terlalu besar atau dalam.');
    const x=pathFor(root,rel);
    if(fs.statSync(x).isDirectory()){
      for(const f of fs.readdirSync(x,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
        if(f.name.startsWith('.')||f.name.toLowerCase()===dest.toLowerCase()||f.isSymbolicLink())continue;
        if(f.isDirectory()||(f.isFile()&&supportedExt.test(f.name)))collect(p.join(rel,f.name),depth+1);
      }
    }else{
      guard(supportedExt.test(x),'Ekstensi tidak didukung.');
      all.push(p.relative(root,x).split(p.sep).join('/'));
      guard(all.length<=5000,'Maksimal 5.000 file per tugas.');
    }
  }
  for(const rel of items)collect(rel,0);
  return all;
}
function checkTags(tags){
  keys(tags,Object.keys(FIELDS));return normalizeTags(tags);
}
function artInfo(root,rel){
  guard(typeof rel==='string'&&/\.(jpe?g|png)$/i.test(rel),'Gunakan JPG atau PNG.');
  const a=pathFor(root,rel),s=fs.statSync(a);
  guard(s.isFile()&&s.size>0&&s.size<=5242880,'Sampul kosong atau lebih dari 5 MiB.');
  return {name:p.basename(a),size:s.size,rel};
}
function plan(root,options){
  keys(options,['mode','inputs','tags','cover','csv','artwork','zip','overrides']);
  const {inputs:list,mode,tags={},cover,csv,artwork=[],overrides=[],zip=false}=options;
  guard(['scan','clean'].includes(mode)&&typeof zip==='boolean'&&Array.isArray(artwork)&&Array.isArray(overrides));
  const base=checkTags(tags);
  guard(mode==='clean'||(!zip&&!csv&&!cover&&!artwork.length&&!overrides.length&&!Object.keys(base).length),'Pemindaian tidak menulis tag atau ZIP.');
  guard(!artwork.length||csv,'Daftar artwork memerlukan CSV.');
  if(cover!=null)artInfo(root,cover);
  const files=inputs(root,list).map((input,i)=>({id:i+1,input,file:{name:p.basename(input)}}));
  guard(files.length,'Tidak ada file yang didukung.');
  const audio=files.filter(r=>audioExt.test(r.input));
  guard(audio.length||(!cover&&!Object.keys(base).length),'Tidak ada audio untuk ditandai.');
  for(const f of audio){f.tags=base;f.cover=cover}
  if(csv!=null){
    guard(typeof csv==='string'&&/\.csv$/i.test(csv));
    const x=pathFor(root,csv);
    guard(fs.statSync(x).size<=2000000,'CSV melebihi 2 MB.');
    const text=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(x));
    const matches=sheetMatch(text,audio,artwork.map(rel=>artInfo(root,rel)));
    guard(new Set(matches.map(m=>m.r.id)).size===matches.length,'Nama CSV ambigu.');
    for(const m of matches){m.r.tags=m.tags;m.r.cover=m.cover?.rel}
  }
  const changed=new Set();
  for(const o of overrides){
    keys(o,['id','tags','cover']);
    const r=files[o.id-1];
    guard(r&&r.id===o.id&&audioExt.test(r.input)&&!changed.has(r.id),'ID audio tidak valid atau ganda.');
    changed.add(r.id);r.tags=checkTags(o.tags??{});r.cover=o.cover;
    if(o.cover!=null)artInfo(root,o.cover);
  }
  return {mode,zip,files};
}
function folder(root,id){
  guard(typeof id==='string'&&/^[0-9a-f-]{36}$/.test(id),'ID tugas tidak valid.');
  return pathFor(root,dest+'/'+id,true);
}
function result(root,id){
  folder(root,id);
  const file=pathFor(root,dest+'/'+id+'/report.json',true);
  const r=JSON.parse(fs.readFileSync(file,'utf8'));
  guard(r.jobId===id&&r.version==='3.0'&&Array.isArray(r.files));
  return r;
}
function retry(root,id){
  const r=result(root,id),failed=r.files.filter(f=>['failed','review','cancelled'].includes(f.state));
  guard(failed.length,'Tidak ada file yang perlu diulang.');
  return {mode:r.mode,zip:r.zipRequested,inputs:failed.map(f=>f.input),
    overrides:failed.flatMap((f,i)=>f.plan?[{id:i+1,...f.plan}]:[])};
}
module.exports={guard,keys,dest,inputs,pathFor,plan,folder,result,retry,artInfo};
