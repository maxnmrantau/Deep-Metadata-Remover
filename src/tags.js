'use strict';
const tagIDs={
  MP3:{title:'TIT2',artist:'TPE1',album:'TALB',year:'TDRC',genre:'TCON',track:'TRCK',copyright:'TCOP',comment:'COMM',composer:'TCOM'},
  M4A:{title:'©nam',artist:'©ART',album:'©alb',year:'©day',genre:'©gen',track:'trkn',copyright:'cprt',comment:'©cmt',composer:'©wrt'},
  WAV:{title:'INAM',artist:'IART',album:'IPRD',year:'ICRD',genre:'IGNR',track:'ITRK',copyright:'ICOP',comment:'ICMT',composer:'IMUS'},
  FLAC:vcFields
};
function id3Bytes(tags,art){
  const sync=n=>Uint8Array.of(n>>21,n>>14&127,n>>7&127,n&127);
  const frame=(id,payload)=>cat(encode(id),sync(payload.length),u16(0),payload);
  const items=Object.entries(tags).map(([key,s])=>frame(tagIDs.MP3[key],cat(key==='comment'?Uint8Array.of(3,101,110,103,0):Uint8Array.of(3),encode(s))));
  if(art)items.push(frame('APIC',cat(Uint8Array.of(3),encode(art.mime),Uint8Array.of(0,3,0),art.bytes)));
  const data=combine(items);
  return cat(encode('ID3'),Uint8Array.of(4,0,0),sync(data.length),data);
}
function tagWave(a,tags,art){
  const parts=[],chunk=(k,b)=>cat(encode(k),le32(b.length),b,new Uint8Array(b.length%2));
  if(Object.keys(tags).length){
    const fields=Object.entries(tags).map(([k,s])=>chunk(tagIDs.WAV[k],cat(encode(s),Uint8Array.of(0))));
    parts.push(chunk('LIST',cat(encode('INFO'),...fields)));
  }
  if(art)parts.push(chunk('id3 ',id3Bytes({},art)));
  const view=dv(a);let p=12;
  while(p+8<=a.length&&at(a,p)!=='data'){const n=view.getUint32(p+4,true);p+=8+n+n%2}
  insist(p+8<=a.length);
  const bytes=cat(a.subarray(0,p),...parts,a.subarray(p));dv(bytes).setUint32(4,bytes.length-8,true);
  return bytes;
}
function tagFlac(a,tags,art){
  const blocks=[];
  function block(type,data){
    insist(data.length<16777216,'Blok tag FLAC terlalu besar.');
    blocks.push(cat(Uint8Array.of(type),u32(data.length).subarray(1),data));
  }
  if(Object.keys(tags).length)block(4,commentBlock(tags));
  if(art)block(6,flacImage(art));
  blocks.at(-1)[0]|=128;
  const output=cat(a.subarray(0,42),...blocks,a.subarray(42));output[4]=0;
  return output;
}
function walkBoxes(a,from,end,fn){
  const v=dv(a);let count=0;
  for(let p=from;p<end;){
    insist(p+8<=end&&++count<100000,'Kotak media rusak atau terlalu banyak.');
    const size=v.getUint32(p),q=p+(size===1?16:8),t=size===0?end:p+(size===1?Number(v.getBigUint64(p+8)):size);
    insist(t<=end&&q<=t,'Ukuran kotak media tidak valid.');
    fn(at(a,p+4),p,q,t);p=t;
  }
}
function tagApple(a,tags,art){
  const box=(code,...payload)=>cat(u32(8+payload.reduce((x,s)=>x+s.length,0)),rawStr(code),...payload);
  const item=(k,type,data)=>box(k,box('data',u32(type),u32(0),data));
  const entries=Object.entries(tags).map(([k,s])=>k==='track'?item('trkn',0,cat(u16(0),u16(+s),u32(0))):item(tagIDs.M4A[k],1,encode(s)));
  if(art)entries.push(item('covr',art.mime==='image/png'?14:13,art.bytes));
  const handler=box('hdlr',u32(0),u32(0),encode('mdirappl'),new Uint8Array(9));
  const add=box('udta',box('meta',u32(0),handler,box('ilst',...entries)));
  const b=a.slice(),v=dv(b);
  let pos=0;
  walkBoxes(b,0,b.length,(id,p,q,t)=>{
    if(id!=='moov')return;
    pos=t;
    function fix(start,end,depth){
      insist(depth<12);
      walkBoxes(b,start,end,(k,x,h,z)=>{
        if(['trak','mdia','minf','stbl'].includes(k))fix(h,z,depth+1);
        if(['stco','co64'].includes(k)){
          const width=k==='stco'?4:8;
          for(let i=h+8;i<z;i+=width){
            const offset=width===8?Number(v.getBigUint64(i)):v.getUint32(i);
            if(offset>=pos){
              if(width===8)v.setBigUint64(i,BigInt(offset+add.length));else v.setUint32(i,offset+add.length);
            }
          }
        }
      });
    }
    fix(q,t,0);
    if(q===p+16)v.setBigUint64(p+8,BigInt(t-p+add.length));else v.setUint32(p,t-p+add.length);
  });
  insist(pos>0);
  return cat(b.subarray(0,pos),add,b.subarray(pos));
}
function inject(result,tags,art){
  const {output:a,report,checks}=result;
  if(!a||(!Object.keys(tags).length&&!art))return result;
  const format=report.format;
  const out=({MP3:()=>cat(id3Bytes(tags,art),a),WAV:()=>tagWave(a,tags,art),M4A:()=>tagApple(a,tags,art),FLAC:()=>tagFlac(a,tags,art)})[format]();
  const after=inspect(out).report,before=checks;
  const written=after.entries.filter(e=>!(format==='FLAC'&&e.key==='Vendor'&&e.value==='Tanpa isi teks'));
  insist(!after.warnings.length&&written.length===Object.keys(tags).length+Number(!!art),'Jumlah tag baru tidak sesuai atau ada penanda tambahan.');
  for(const [key,val] of Object.entries(tags)){
    const field=tagIDs[format][key];
    insist(written.some(e=>(e.key===field||e.source.endsWith(' / '+field))&&e.value===val),'Tag '+FIELDS[key]+' tidak terbaca kembali.');
  }
  if(art){
    const pic=written.find(e=>e.kind==='cover');
    insist(pic&&pic.size>=art.bytes.length&&same(out.subarray(pic.pos+pic.size-art.bytes.length,pic.pos+pic.size),art.bytes),'Sampul tidak sesuai.');
  }
  insist(before.ranges.length===after.ranges.length&&before.ranges.every(([x,y],i)=>same(a.subarray(x,y),out.subarray(...after.ranges[i]))),'Audio berubah setelah penulisan tag.');
  if(format==='WAV'&&art)report.notes.push('Sampul WAV disimpan sebagai ID3 APIC. Sebagian pemutar WAV tidak menampilkannya.');
  return {output:out,report,checks:{...checks,written}};
}
