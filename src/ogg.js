'use strict';
// Ogg packets are carried by pages. Only header pages are repaginated.
const oggTable=Uint32Array.from({length:256},(_,i)=>{
  let v=i<<24;for(let j=0;j<8;j++)v=(v<<1)^((v<0)?0x04c11db7:0);return v>>>0;
});
function oggCrc(a){
  let crc=0;
  for(let i=0;i<a.length;i++)crc=(crc<<8)^oggTable[(crc>>>24)^((i>=22&&i<=25)?0:a[i])];
  return crc>>>0;
}
function labelPage(bytes,seq){
  const v=dv(bytes);v.setUint32(18,seq,true);v.setUint32(22,oggCrc(bytes),true);return bytes;
}
function oggRead(a){
  const v=dv(a),le=i=>v.getUint32(i,true);
  const {r,record,warn}=reportFor('OGG','audio');
  let p=0,seq=0,serial,granule=0,opus=false,need=3,continued=false,eos=false,pre=0,headerOffset=0;
  const packets=[],pages=[];
  let pieces=[];
  while(p<a.length){
    insist(p+27<=a.length&&at(a,p)==='OggS'&&a[p+4]===0&&!eos&&seq<200000,'Halaman Ogg rusak atau ada beberapa aliran.');
    const flags=a[p+5],n=a[p+26],q=p+27+n;
    insist(q<=a.length&&flags<8&&!!(flags&1)===continued&&!!(flags&2)===(seq===0));
    if(!seq)serial=le(p+14);
    insist(le(p+14)===serial&&le(p+18)===seq,'Ogg gabungan atau urutan halaman tidak didukung.');
    const sizes=a.subarray(p+27,q);let t=q;
    for(const len of sizes)t+=len;
    insist(t<=a.length&&oggCrc(a.subarray(p,t))===le(p+22),'CRC Ogg tidak sesuai atau halaman terpotong.');
    const gr=v.getBigInt64(p+6,true);
    if(gr>=0)granule=Number(gr);
    if(packets.length<need){
      insist(t<=32*1024*1024,'Header Ogg terlalu besar.');
      let i=q;
      for(let j=0;j<sizes.length;j++){
        const n=sizes[j];
        if(!pieces.length&&packets.length===1)headerOffset=i;
        pieces.push(a.subarray(i,i+n));i+=n;
        if(n<255){
          const data=combine(pieces);pieces=[];packets.push(data);
          if(packets.length===1){
            opus=at(data,0,8)==='OpusHead';
            insist(opus||(data[0]===1&&at(data,1,6)==='vorbis'),'Ogg mendukung Vorbis dan Opus.');
            need=opus?2:3;r.codec=opus?'Opus':'Vorbis';r.format=opus?'OPUS':'OGG';
            insist(data.length>=(opus?19:30)&&seq===0&&i===t);
            r.rate=opus?48000:dv(data).getUint32(12,true);r.channels=data[opus?9:11];
            if(opus){
              pre=dv(data).getUint16(10,true);
              const len=data[18]===0?19:21+r.channels;
              if(data.length!==len||data[8]!==1)warn('Ukuran atau versi OpusHead tidak dikenal.',0,data.length);
            }else if(data.length!==30)warn('Data tambahan dalam identifikasi Vorbis.',0,data.length);
          }
          if(packets.length===need)insist(j===sizes.length-1,'Audio bercampur dengan halaman header.');
        }
      }
    }else pages.push(a.subarray(p,t));
    if(n)continued=sizes[n-1]===255;
    eos=!!(flags&4);seq++;p=t;
  }
  insist(!continued&&eos&&pages.length&&r.rate>0&&r.channels>0&&granule>pre,'Aliran Ogg tidak lengkap.');
  r.seconds=(granule-pre)/r.rate;
  const hdr=packets[1],view=dv(hdr);
  insist(opus?at(hdr,0,8)==='OpusTags':hdr[0]===3&&at(hdr,1,6)==='vorbis'&&packets[2][0]===5&&at(packets[2],1,6)==='vorbis');
  let i=opus?8:7;
  function count(){const x=view.getUint32(i,true);i+=4;return x}
  function take(){const len=count(),from=i;i+=len;insist(i<=hdr.length);return hdr.subarray(from,i)}
  const vendor=take();
  if(vendor.length)record('Vendor',ascii(vendor,0,vendor.length),null,vendor.length,r.codec);
  const nc=count();insist(nc<=5000);
  for(let n=0;n<nc;n++){
    const item=take(),eq=item.indexOf(61);insist(eq>=1&&eq<255,'Komentar Ogg tidak valid.');
    const key=at(item,0,eq).toUpperCase();
    const art=key==='METADATA_BLOCK_PICTURE'||key==='COVERART';
    record(art?'Sampul':key,art?'Gambar tertanam':ascii(item,eq+1,item.length),null,item.length,r.codec,art?'cover':Object.values(vcFields).includes(key)?'tag':'hidden');
  }
  if(!opus)insist(hdr[i++]===1,'Akhir komentar Vorbis tidak valid.');
  if(i<hdr.length&&hdr.subarray(i).some(x=>x!==0))warn('Ada data tambahan setelah daftar komentar.',headerOffset,hdr.length);
  function assemble(tags,art){
    const comment=cat(hdr.subarray(0,opus?8:7),commentBlock(tags,art),opus?new Uint8Array():Uint8Array.of(1));
    const result=[];let seq=0;
    for(const data of [packets[0],comment,...(opus?[]:[packets[2]])]){
      let offset=0;
      for(;;){
        const left=data.length-offset,full=left>=65025;
        const n=full?255:Math.floor(left/255)+1;
        const lace=new Uint8Array(n).fill(255);if(!full)lace[n-1]=left%255;
        const header=cat(encode('OggS'),Uint8Array.of(0,!seq?2:offset?1:0),new Uint8Array(8).fill(full?255:0),le32(serial),le32(0),le32(0),Uint8Array.of(n),lace);
        result.push(labelPage(cat(header,data.subarray(offset,offset+65025)),seq++));
        if(!full)break;offset+=65025;
      }
    }
    for(const page of pages)result.push(labelPage(page.slice(),seq++));
    return combine(result);
  }
  return {r,packets,pages,assemble};
}
function processOgg(a,clean,tags,art){
  const s=oggRead(a),report=s.r;
  if(report.warnings.length||!clean)return {report};
  const output=s.assemble(tags,art),out=oggRead(output);
  insist(out.pages.length===s.pages.length&&out.pages.every((page,i)=>same(page.subarray(0,18),s.pages[i].subarray(0,18))&&same(page.subarray(26),s.pages[i].subarray(26)))&&same(s.packets[0],out.packets[0])&&(!s.packets[2]||same(s.packets[2],out.packets[2])),'Paket audio Ogg berubah.');
  insist(!out.r.warnings.length&&out.r.entries.length===Object.keys(tags).length+Number(!!art));
  for(const [k,val] of Object.entries(tags))insist(out.r.entries.some(x=>x.key===vcFields[k]&&x.value===val),'Tag Ogg tidak sesuai.');
  if(art){const pic=encode(base64Data(flacImage(art))),end=out.packets[1].length-(out.r.format==="OGG"?1:0);insist(same(out.packets[1].subarray(end-pic.length,end),pic),"Sampul Ogg tidak sesuai.")}
  return {report,output,checks:{structure:true,rescan:true,unchangedAudioBytes:true,remaining:0,written:out.r.entries}};
}
