'use strict';
const encode=s=>new TextEncoder().encode(s);
const cat=(...parts)=>combine(parts);
const rawStr=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
const u32=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
const u16=n=>Uint8Array.of(n>>>8,n);
const le32=n=>u32(n).reverse();
const at=(a,p,n=4)=>latin.decode(a.subarray(p,p+n));
const dv=a=>new DataView(a.buffer,a.byteOffset,a.byteLength);
const ascii=(a,p,t)=>safeText(text8.decode(a.subarray(p,Math.min(t,p+1024))));
const MIME={MP3:'audio/mpeg',M4A:'audio/mp4',FLAC:'audio/flac',WAV:'audio/wav',OGG:'audio/ogg',OPUS:'audio/ogg',JPG:'image/jpeg',PNG:'image/png',WEBP:'image/webp',MP4:'video/mp4',MOV:'video/quicktime',PDF:'application/pdf'};
function reportFor(format,kind){
  const r={format,kind,entries:[],warnings:[],notes:[]};
  function record(key,value,pos,size,source,kind='hidden'){
    insist(r.entries.length<5000,'Lebih dari 5.000 temuan.');
    r.entries.push({kind,key:safeText(key),value:safeText(value),pos,size,source:safeText(source)});
  }
  function warn(message,offset=null,size=null){
    if(!r.warnings.includes(message))r.warnings.push(message);
    record('Perlu diperiksa',message,offset,size,format,'review');
  }
  return {r,record,warn};
}
function base64Data(a){
  let s='';
  for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));
  return btoa(s);
}
const vcFields={title:'TITLE',artist:'ARTIST',album:'ALBUM',year:'DATE',track:'TRACKNUMBER',genre:'GENRE',composer:'COMPOSER',copyright:'COPYRIGHT',comment:'COMMENT'};
function counted(a){return cat(le32(a.length),a)}
function commentBlock(tags,art=null){
  const fields=Object.entries(tags).map(([k,s])=>counted(encode(vcFields[k]+'='+s)));
  if(art)fields.push(counted(encode('METADATA_BLOCK_PICTURE='+base64Data(flacImage(art)))));
  return cat(le32(0),le32(fields.length),...fields);
}
function flacImage(art){
  const mime=encode(art.mime);
  return cat(u32(3),u32(mime.length),mime,u32(0),u32(art.width),u32(art.height),u32(art.depth||24),u32(0),u32(art.bytes.length),art.bytes);
}
