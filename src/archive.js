'use strict';
// ZIP32 stored entries, UTF-8 names and a fixed DOS date. Payloads stay as Blobs.
function zipFiles(rows){
  if(!rows.length||rows.length>65535)throw Error('Jumlah file di luar batas ZIP.');
  const enc=new TextEncoder(),local=[],central=[];
  const view=(n)=>new DataView(new ArrayBuffer(n));
  let offset=0,length=0;
  for(const {name,blob,crc} of rows){
    const nameBytes=enc.encode(name),size=blob.size;
    if(nameBytes.length>65535||offset+size+nameBytes.length+30>0xffffffff)throw Error('ZIP melebihi 4 GiB. Pisahkan antrean menjadi beberapa kelompok.');
    const h=view(30),d=view(46);
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);
    h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,size,true);
    h.setUint32(22,size,true);h.setUint16(26,nameBytes.length,true);
    d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);
    new Uint8Array(d.buffer,6).set(new Uint8Array(h.buffer,4,26));
    d.setUint32(42,offset,true);
    local.push(h.buffer,nameBytes,blob);central.push(d.buffer,nameBytes);
    offset+=30+size+nameBytes.length;length+=46+nameBytes.length;
  }
  if(offset+length+22>0xffffffff)throw Error('Ukuran total melampaui ZIP32.');
  const e=view(22);e.setUint32(0,0x06054b50,true);e.setUint16(8,rows.length,true);e.setUint16(10,rows.length,true);
  e.setUint32(12,length,true);e.setUint32(16,offset,true);
  return new Blob([...local,...central,e.buffer],{type:'application/zip'});
}
const nameCursors=new WeakMap();
function outputName(filename,type,used,tagged=false){
  let base=Array.from(filename.normalize('NFC').replace(/\.[^.]*$/,'').replace(/[\x00-\x1f\x7f/\\:*?"<>|\u202a-\u202e\u2066-\u2069]/g,'_').replace(/^[. ]+|[. ]+$/g,'')).slice(0,100).join('')||'audio';
  const encoder=new TextEncoder();
  while(encoder.encode(base).length>216)base=Array.from(base).slice(0,-1).join('');
  if(!nameCursors.has(used))nameCursors.set(used,new Map());
  const counters=nameCursors.get(used),key=JSON.stringify([base.toLowerCase(),type.toLowerCase(),tagged]);
  let name,seq=counters.get(key)||0;
  do{name=base+(tagged?'-tagged':'-clean')+(seq?'-'+(seq+1):'')+'.'+type.toLowerCase();seq++}while(used.has(name.toLowerCase()));
  counters.set(key,seq);used.add(name.toLowerCase());return name;
}
if(typeof module==='object'&&module.exports)module.exports={zipFiles,outputName};
