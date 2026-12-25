'use strict';
const FIELDS={title:'Judul',artist:'Artis',album:'Album',year:'Tahun',track:'Nomor trek',genre:'Genre',composer:'Komposer',copyright:'Hak cipta',comment:'Komentar'};
function normalizeTags(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Gunakan objek tag.');
  const out={};
  for(const key of Object.keys(FIELDS)){
    if(raw[key]!=null&&!['number','string'].includes(typeof raw[key]))throw Error('Nilai tag tidak valid.');
    let x=String(raw[key]??'').trim().normalize('NFC');
    if(!x)continue;
    if(x.length>240||/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/.test(x))throw Error(FIELDS[key]+' harus satu baris, maks. 240 karakter.');
    if(key==='year'&&!/^[1-9]\d{3}$/.test(x))throw Error('Isi tahun dengan empat angka.');
    if(key==='track'){
      if(!/^\d{1,5}$/.test(x)||+x<1||+x>65535)throw Error('Nomor trek harus antara 1 dan 65535.');
      x=String(+x);
    }
    out[key]=x;
  }
  return out;
}
function parseSheet(source){
  const text=source.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n').trimEnd();
  if(!text||text.length>2e6)throw Error('CSV kosong atau melampaui 2 MB.');
  const sep=text.split('\n')[0].includes(';')?';':',';
  const lines=[];let quote=false,closed=false,row=[],part='';
  for(let i=0;i<=text.length;i++){
    const c=i===text.length?'\n':text[i];
    if(quote){
      if(c==='"'){if(text[i+1]==='"'){part+='"';i++}else{quote=false;closed=true}}
      else part+=c;
    }else if(c===sep||c==='\n'){
      row.push(part.trim());part='';closed=false;
      if(c==='\n'){if(row.some(Boolean))lines.push(row);row=[]}
    }else if(c==='"'&&!part&&!closed)quote=true;
    else if(closed||c==='"')throw Error('Tanda kutip CSV tidak sesuai pada baris '+(lines.length+1)+'.');
    else part+=c;
  }
  if(quote||lines.length<2)throw Error('Periksa tanda kutip, header, dan baris data CSV.');
  const head=lines.shift().map(t=>t.toLowerCase());
  const allowed=['filename',...Object.keys(FIELDS),'cover'];
  if(!head.includes('filename')||head.some(h=>!allowed.includes(h))||new Set(head).size!==head.length||head.length<2)throw Error('Gunakan header sesuai templat, termasuk filename.');
  const seen=new Set();
  return lines.map((row,n)=>{
    if(row.length!==head.length)throw Error('Kolom CSV tidak sesuai pada baris '+(n+2)+'.');
    const obj=Object.fromEntries(head.map((k,i)=>[k,row[i]]));
    const id=fileKey(obj.filename);
    if(!id||seen.has(id))throw Error('Nama file kosong atau berulang pada baris '+(n+2)+'.');
    seen.add(id);
    try{return {filename:obj.filename,tags:normalizeTags(obj),cover:obj.cover||''}}
    catch(e){throw Error('Baris '+(n+2)+' · '+e.message)}
  });
}
function fileKey(s){return s.trim().normalize('NFC').toLowerCase()}
const audioExt=/\.(mp3|wave?|m4a|flac|ogg|oga|opus)$/i;
const supportedExt=/\.(mp3|wave?|m4a|flac|ogg|oga|opus|jpe?g|png|webp|mp4|mov|pdf)$/i;
function validateCover(f){
  if(!f)return;
  if(!/\.(png|jpe?g)$/i.test(f.name)||f.size>5*1048576||!f.size)throw Error('Pilih sampul JPG atau PNG hingga 5 MiB.');
}
function sheetMatch(data,files,artwork){
  const matches=new Map(),covers=new Map();
  for(const r of files){
    const name=fileKey(r.file.name);matches.set(name,matches.has(name)?null:r);
  }
  for(const f of artwork){const k=fileKey(f.name);if(covers.has(k))throw Error('Nama sampul berulang · '+f.name);covers.set(k,f)}
  return parseSheet(data).map(row=>{
    let k=fileKey(row.filename);
    if(!matches.has(k)&&/^'[=+@-]/.test(k))k=k.slice(1);
    if(!matches.has(k))throw Error('Audio belum ada di antrean · '+row.filename);
    const r=matches.get(k);if(!r)throw Error('Beberapa file bernama '+row.filename+'. Gunakan pengaturan per file.');
    let cover=null;
    if(row.cover){
      cover=covers.get(fileKey(row.cover));if(!cover)throw Error('Pilih juga file sampul untuk '+row.cover+'.');
      validateCover(cover);
    }
    return {r,tags:row.tags,cover};
  });
}
