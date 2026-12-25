'use strict';
function imageType(a){
  if(a[0]===255&&a[1]===216&&a[2]===255)return 'JPG';
  if(a[0]===137&&at(a,1,7)==='PNG\r\n\x1a\n')return 'PNG';
  if(at(a,0)==='RIFF'&&at(a,8)==='WEBP')return 'WEBP';
  return '';
}
function imageRead(a){
  const format=imageType(a);
  insist(format,'Sampul harus berupa JPG atau PNG.');
  const {r,record,warn}=reportFor(format,'image'),v=dv(a),N=a.length;
  const be=p=>v.getUint32(p),le=p=>v.getUint32(p,true),u=p=>v.getUint16(p);
  const parts=[],pixels=[];
  let steps=0;
  const step=()=>insist(++steps<100000,'Terlalu banyak segmen gambar.');
  const meta=(key,p,t,note='')=>record(key,note||ascii(a,p,t)||'Data biner',p,t-p,format);
  const icc=()=>{if(!r.notes.length||!r.notes.includes('Profil ICC dipertahankan untuk menjaga warna.'))r.notes.push('Profil ICC dipertahankan untuk menjaga warna.')};
  function exif(p,t,source){
    const start=p;
    if(at(a,p,6)==='Exif\0\0')p+=6;
    let orient=1;
    try{
      const little=at(a,p,2)==='II';
      const word=i=>{insist(i+2<=t);return v.getUint16(i,little)};
      const long=i=>{insist(i+4<=t);return v.getUint32(i,little)};
      insist((little||at(a,p,2)==='MM')&&word(p+2)===42);
      const ifd=p+long(p+4),count=word(ifd);
      insist(count<=4096&&ifd+2+count*12+4<=t);
      for(let j=0;j<count;j++){
        const i=ifd+2+j*12,k=word(i);
        if(k===274){
          orient=word(i+8);insist(orient>=1&&orient<=8&&word(i+2)===3&&long(i+4)===1);
        }else if(k===34853)record('GPS','Koordinat lokasi tertanam',i,12,'EXIF');
        else if([270,271,272,305,306,315,33432].includes(k)&&word(i+2)===2){
          const n=long(i+4),x=n<=4?i+8:p+long(i+8);
          if(x+n<=t)record(({270:'Deskripsi',271:'Merek',272:'Model',305:'Software',306:'Tanggal',315:'Pembuat',33432:'Hak cipta'})[k],ascii(a,x,x+n),x,n,'EXIF','tag');
        }
      }
    }catch{warn('EXIF rusak. Orientasi tidak dapat dipastikan.',start,t-start);return null}
    let keep=null;
    if(orient!==1){
      keep=Uint8Array.of(73,73,42,0,8,0,0,0,1,0,18,1,3,0,1,0,0,0,orient,0,0,0,0,0,0,0);
      r.orientation=orient;r.notes.push('Hanya orientasi EXIF ('+orient+') dipertahankan agar tampilan tidak terbalik.');
      if(source==='JPG')keep=cat(rawStr('Exif\0\0'),keep);
    }
    if(!keep||!same(a.subarray(start,t),keep))meta('EXIF',start,t,'Data kamera dan atribut gambar');
    return keep;
  }
  if(format==='JPG'){
    parts.push(a.subarray(0,2));let p=2,done=false;
    while(p<N){
      step();const begin=p;
      insist(a[p]===255,'Penanda JPEG tidak valid.');while(a[p]===255)p++;
      const k=a[p++];
      if(k===217){parts.push(a.subarray(begin,p));done=true;break}
      insist(k&&k!==216&&p+2<=N);
      const len=u(p),q=p+2,t=p+len;insist(len>=2&&t<=N);
      let keep=true;
      if(k===225&&at(a,q,6)==='Exif\0\0'){
        const b=exif(q,t,'JPG');if(b)parts.push(cat(Uint8Array.of(255,225),u16(b.length+2),b));keep=false;
      }else if(k===224&&at(a,q,5)==='JFIF\0'&&len>=16){
        const base=Uint8Array.of(255,224,0,16,74,70,73,70,0,1,1,0,0,1,0,1,0,0);
        if(!same(a.subarray(begin,t),base))meta('JFIF',q,t,'Resolusi cetak atau thumbnail');
        parts.push(base);keep=false;
      }else if(k===226&&at(a,q,12)==='ICC_PROFILE\0')icc();
      else if(k===238&&at(a,q,5)==='Adobe'&&len===14)r.notes.push('Transformasi warna Adobe dipertahankan.');
      else if(k===254||(k>=224&&k<=239)){
        if(k===226&&at(a,q)==='MPF\0')warn('Gambar multi-foto tidak didukung.',q,t-q);
        meta(k===225?'XMP / APP1':k===237?'IPTC / APP13':k===254?'Komentar':'APP'+(k-224),q,t);keep=false;
      }else if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(k)){
        insist(len>=8);r.width=u(q+3);r.height=u(q+1);r.depth=a[q]*a[q+5];
      }
      if(keep)parts.push(a.subarray(begin,t));p=t;
      if(k===218){
        while(p<N-1){
          if(a[p]!==255){p++;continue}
          if(a[p+1]===0||(a[p+1]>=208&&a[p+1]<=215)){p+=2;continue}
          break;
        }
        insist(p>t);const block=a.subarray(t,p);pixels.push(block);parts.push(block);
      }
    }
    insist(done,'JPEG tidak lengkap.');if(p!==N)warn('Data setelah akhir JPEG',p,N-p);
  }else if(format==='PNG'){
    const makeChunk=(k,data)=>{const core=cat(encode(k),data);return cat(u32(data.length),core,u32(crc32(core)))};
    parts.push(a.subarray(0,8));let p=8,done=false;
    while(p<N){
      step();insist(p+12<=N);const n=be(p),k=at(a,p+4),q=p+8,t=q+n;
      insist(t+4<=N&&be(t)===crc32(a.subarray(p+4,t)),'CRC PNG tidak sesuai.');
      if(p===8)insist(k==='IHDR'&&n===13);
      let keep=true;
      if(k==='IHDR'){r.width=be(q);r.height=be(q+4);r.depth=a[q+8]*({0:1,2:3,3:1,4:2,6:4}[a[q+9]]||1)}
      else if(k==='IDAT')pixels.push(a.subarray(q,t));
      else if(k==='eXIf'){const ex=exif(q,t,'PNG');if(ex)parts.push(makeChunk(k,ex));keep=false}
      else if(['tEXt','zTXt','iTXt','tIME','pHYs','oFFs','hIST','sCAL','pCAL','sPLT','dSIG'].includes(k)){
        if(k==='dSIG')warn('PNG bertanda tangan tidak diubah.',q,n);
        meta(k,q,t);keep=false;
      }else if(k==='iCCP')icc();
      else if(!['IEND','sRGB','cHRM','gAMA','sBIT','bKGD','PLTE','tRNS','cICP','mDCV','cLLI'].includes(k))warn('Blok PNG '+k+' belum didukung',p,n+12);
      if(keep)parts.push(a.subarray(p,t+4));p=t+4;
      if(k==='IEND'){insist(!n);done=true;break}
    }
    insist(done,'PNG tidak lengkap.');if(p!==N)warn('Data setelah akhir PNG',p,N-p);
  }else{
    const end=le(4)+8;insist(end<=N);if(end!==N)warn('Data setelah akhir WebP',end,N-end);
    parts.push(a.slice(0,12));let p=12,head,hasExif=false;
    while(p<end){
      step();insist(p+8<=end);const n=le(p+4),k=at(a,p),q=p+8,t=q+n,z=t+n%2;insist(z<=end);
      const little=i=>a[i]+a[i+1]*256+a[i+2]*65536;
      let keep=true;
      if(k==='VP8X'){
        insist(n===10&&!head);r.width=little(q+4)+1;r.height=little(q+7)+1;
        head=a.slice(p,z);parts.push(head);keep=false;
      }else if(k==='VP8L'||k==='VP8 '){
        insist(n>=5&&!pixels.length);pixels.push(a.subarray(q,t));
        if(k==='VP8L'){insist(a[q]===47);r.width=(le(q+1)&16383)+1;r.height=((le(q+1)>>>14)&16383)+1}
        else{insist(n>=10);r.width=v.getUint16(q+6,true)&16383;r.height=v.getUint16(q+8,true)&16383}
      }else if(k==='ICCP')icc();
      else if(k==='EXIF'){
        const ex=exif(q,t,'WEBP');if(ex){hasExif=true;parts.push(cat(encode(k),le32(ex.length),ex))}keep=false;
      }else if(k==='XMP '){meta('XMP',q,t);keep=false}
      else if(k!=='ALPH')warn('Blok WebP '+k+' belum didukung',p,z-p);
      if(keep){parts.push(a.subarray(p,t));if(n%2){if(a[t])meta('Padding',t,z);parts.push(Uint8Array.of(0))}}
      p=z;
    }
    if(head)head[8]=(head[8]&~12)|(hasExif?8:0);
    dv(parts[0]).setUint32(4,parts.reduce((n,b)=>n+b.length,0)-8,true);
  }
  insist(r.warnings.length||pixels.length&&r.width&&r.height,'Gambar tidak lengkap.');
  if(r.width*r.height>48000000)warn('Resolusi gambar melampaui 48 megapiksel.');
  return {r,pixels,make:()=>combine(parts)};
}
function processImage(a,clean){
  const before=imageRead(a),report=before.r;
  if(!clean||report.warnings.length)return {report};
  const output=before.make(),after=imageRead(output);
  insist(!after.r.warnings.length&&!after.r.entries.length&&after.r.orientation===report.orientation&&after.r.width===report.width&&after.r.height===report.height&&before.pixels.length===after.pixels.length&&before.pixels.every((x,i)=>same(x,after.pixels[i])),'Verifikasi gambar gagal.');
  return {report,output,checks:{structure:true,rescan:true,unchangedImageBytes:true,remaining:0}};
}
async function prepareArt(file){
  insist(file.size>0&&file.size<=5*1048576,'Sampul maksimal 5 MiB.');
  const a=new Uint8Array(await file.arrayBuffer()),type=imageType(a);
  insist(type==='PNG'||type==='JPG','Gunakan sampul JPG atau PNG.');
  const img=processImage(a,true);
  insist(img.output&&img.report.width*img.report.height<=16000000,'Sampul tidak dikenali atau lebih dari 16 MP.');
  if(typeof createImageBitmap==='function'){
    const bitmap=await createImageBitmap(new Blob([img.output],{type:MIME[type]}));
    try{
      if(img.report.orientation||img.report.notes.some(s=>s.includes('ICC'))){
        const canvas=new OffscreenCanvas(bitmap.width,bitmap.height);
        canvas.getContext('2d').drawImage(bitmap,0,0);
        const blob=await canvas.convertToBlob({type:'image/png'});
        insist(blob.size<=5*1048576,'Sampul setelah penyesuaian orientasi atau warna melebihi 5 MiB.');
        const converted=processImage(new Uint8Array(await blob.arrayBuffer()),true);
        insist(converted.output);return {bytes:converted.output,mime:'image/png',width:bitmap.width,height:bitmap.height,depth:32};
      }
    }finally{bitmap.close()}
  }else insist(!img.report.orientation&&!img.report.notes.some(s=>s.includes('ICC')),'Browser tidak bisa menormalkan sampul ini.');
  return {bytes:img.output,mime:MIME[type],width:img.report.width,height:img.report.height,depth:img.report.depth};
}
