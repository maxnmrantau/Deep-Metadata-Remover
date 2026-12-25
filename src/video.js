'use strict';
function mediaKind(a){
  let video=false;
  function walk(x,y,level){
    insist(level<=6);walkBoxes(a,x,y,(id,p,q,t)=>{
      if(['moov','trak','mdia'].includes(id))walk(q,t,level+1);
      else if(id==='hdlr'&&at(a,q+8)==='vide')video=true;
    });
  }
  walk(0,a.length,0);return video?'video':'audio';
}
function readVideo(a,strip){
  const format=at(a,8)==='qt  '?'MOV':'MP4';
  const {r,record,warn}=reportFor(format,'video');
  const view=dv(a),be=p=>view.getUint32(p),num=(p,n)=>n===4?be(p):Number(view.getBigUint64(p));
  const tracks=[],mdats=[],edits=[];
  const text=(key,q,t,src)=>record(key,ascii(a,q,t)||'Data biner',q,t-q,src,'tag');
  let movies=0,step=0;
  function remove(id,p,q,t){
    const count=r.entries.length;
    function tags(k,from,end,depth){
      insist(depth<8);
      const start=from+(k==='meta'&&end-from>=4&&!be(from)?4:0);
      walkBoxes(a,start,end,(key,b,x,y)=>{
        if(['meta','ilst'].includes(key))tags(key,x,y,depth+1);
        else if(k==='ilst'){
          walkBoxes(a,x,y,(field,f,i,j)=>{
            if(field==='data'&&i+8<=j){
              if(key==='covr')record('Sampul','Gambar tertanam',i+8,j-i-8,'Video','cover');
              else text(key,i+8,j,'iTunes');
            }else if(field==='name')text('Kunci khusus',i+4,j,'iTunes');
          });
        }else if(key!=='hdlr')text(key,x,y,k);
      });
    }
    if(['udta','meta','ilst'].includes(id))tags(id,q,t,0);
    if(r.entries.length===count)record(id,'Blok metadata kontainer',p,t-p,format);
    edits.push([q,t,p+4]);
  }
  function boxes(start,end,parent,track,d){
    insist(d<12);
    walkBoxes(a,start,end,(id,p,q,t)=>{
      insist(++step<100000);
      const n=t-q;
      if(['udta','meta','ilst','ID32','XMP ','©xyz','©nam','©ART','©swr','cprt','loci'].includes(id))remove(id,p,q,t);
      else if(id==='uuid'){
        const code=Array.from(a.subarray(q,q+16),b=>b.toString(16).padStart(2,'0')).join('');
        if(code==='be7acfcb97a942e89c71999491e3afac')remove(id,p,q,t);
        else warn('UUID video tidak dikenali.',p,t-p);
      }else if(id==='mdat'){
        insist(parent==='root'&&n);mdats.push([q,t]);
      }else if(['free','skip','wide'].includes(id)){
        if(a.subarray(q,t).some(x=>x)){
          record('Ruang kosong berisi data','Padding kontainer',q,n,id);edits.push([q,t]);
        }
      }else if(id==='trak'){
        const cur={};tracks.push(cur);boxes(q,t,id,cur,d+1);
      }else if(['moov','mdia','minf','stbl','edts','dinf','wave'].includes(id)){
        if(id==='moov')movies++;
        boxes(q,t,id,track,d+1);
      }else if(id==='ftyp'){insist(p===0&&n>=8)}
      else if(['mvhd','tkhd','mdhd'].includes(id)){
        const len=a[q]===1?8:4,i=q+4+len*2;
        insist(a[q]<=1&&i+4+len<=t);
        if(a.subarray(q+4,i).some(x=>x)){
          record('Waktu internal','Pembuatan / perubahan',q+4,2*len,id);edits.push([q+4,i]);
        }
        if(id==='mvhd'){r.seconds=num(i+4,len)/be(i);insist(isFinite(r.seconds)&&r.seconds>0)}
      }else if(id==='hdlr'){
        insist(n>=24);
        if(parent==='mdia')track.type=at(a,q+8);
        if(a.subarray(q+24,t).some(x=>x)){text('Nama pengelola',q+24,t,id);edits.push([q+24,t])}
      }else if(id==='dref'){
        if(n!==20||be(q+4)!==1||at(a,q+12)!=='url '||!(be(q+16)&1))warn('Referensi di luar video atau dref khusus.',p,t-p);
      }else if(id==='stsd'){
        insist(track&&n>=8&&be(q+4)===1,'Format trek video kompleks.');
        walkBoxes(a,q+8,t,(c,b,x,y)=>{
          insist(!track.codec&&y-x>=28);track.codec=c;
          if(track.type==='vide'){
            if(!['avc1','avc3','hvc1','hev1','mp4v','av01','vp09','apcn','apch','ap4h','jpeg'].includes(c)){warn('Codec video tidak dikenali atau terlindung.',b,y-b);return}
            insist(y-x>=78);r.width=view.getUint16(x+24);r.height=view.getUint16(x+26);
            if(a.subarray(x+42,x+74).some(z=>z)){
              text('Nama kompresor',x+43,x+74,'stsd');edits.push([x+42,x+74]);
            }
            boxes(x+78,y,c,track,d+1);
          }else if(track.type==='soun'){
            if(!['mp4a','alac','ac-3','ec-3','Opus','sowt','twos','lpcm'].includes(c)){warn('Codec audio video tidak didukung.',b,y-b);return}
            const header=[28,44,64][view.getUint16(x+8)];insist(header&&x+header<=y);
            boxes(x+header,y,c,track,d+1);
          }else warn('Trek tambahan seperti teks atau timecode memerlukan pemeriksaan.',b,y-b);
        });
      }else if(['stco','co64','stsc','stsz','stts'].includes(id)){
        insist(track&&!track[id]&&n>=8);track[id]=[q,t];
      }else if(!['elst','vmhd','smhd','stss','stps','sdtp','sbgp','sgpd','ctts','cslg','avcC','hvcC','av1C','vpcC','pasp','colr','fiel','clap','btrt','esds','chan','alac','frma','mp4a','\0\0\0\0','dOps','dac3','dec3','gama','mdcv','clli'].includes(id))warn('Kotak video '+id+' belum didukung.',p,t-p);
    });
  }
  boxes(0,a.length,'root',null,0);
  insist(tracks.length&&movies===1&&r.seconds&&tracks.some(t=>t.type==='vide'),'Struktur video tidak lengkap.');
  r.codec=tracks.map(t=>t.codec).filter(Boolean).join(' + ');
  r.notes.push('Metadata kontainer dibersihkan. Informasi codec, bahasa trek, orientasi dan data di dalam bitstream tetap ada.');
  if(mdats.length!==1)warn('Hanya satu mdat tanpa fragmentasi yang didukung.');
  const chunks=[];
  if(!r.warnings.length){
    for(const tr of tracks){
      insist(tr.stsz&&tr.stsc&&tr.stts&&!!tr.stco!==!!tr.co64,'Tabel sampel video tidak lengkap.');
      const [b,e]=tr.stco||tr.co64,[p,t]=tr.stsc,[x,y]=tr.stsz,[j,k]=tr.stts,width=tr.stco?4:8;
      const nc=be(b+4),ns=be(p+4),fixed=be(x+4),count=be(x+8);
      insist(nc&&ns&&count&&nc<=count&&ns<=nc&&count<1e7&&nc+chunks.length<1000000);
      insist(e-b===8+nc*width&&t-p===8+12*ns&&y-x===12+(fixed?0:count*4)&&k-j===8+be(j+4)*8&&be(p+8)===1);
      let timed=0;
      for(let a=j+8;a<k;a+=8)timed+=be(a);
      insist(timed===count,'Jumlah sampel pada tabel waktu video berbeda.');
      let idx=0,cursor=0;
      for(let i=1;i<=nc;i++){
        if(idx+1<ns&&be(p+8+(idx+1)*12)===i)idx++;
        const len=be(p+12+idx*12),addr=num(b+8+(i-1)*width,width);
        insist(len&&cursor+len<=count&&be(p+16+idx*12)===1);
        let stop=addr;
        if(fixed)stop+=len*fixed;
        else for(let m=cursor;m<cursor+len;m++)stop+=be(x+12+4*m);
        cursor+=len;chunks.push([addr,stop]);
      }
      insist(cursor===count&&idx===ns-1);
    }
    chunks.sort((a,b)=>a[0]-b[0]);let [pos,bound]=mdats[0];
    for(const [x,y] of chunks){
      if(x!==pos||y>bound){warn('Celah atau batas sampel video tidak cocok.',pos,Math.abs(x-pos));break}
      pos=y;
    }
    if(pos!==bound&&!r.warnings.length)warn('Data tersisa di luar sampel media.',pos,Math.abs(bound-pos));
  }
  let output;
  if(strip&&!r.warnings.length){
    output=a.slice();
    for(const [q,t,k] of edits){output.fill(0,q,t);if(k)output.set(encode('free'),k)}
  }
  return {r,mdats,output};
}
function processVideo(a,clean){
  const {r:report,output,mdats}=readVideo(a,clean);
  if(!output)return {report};
  const after=readVideo(output,false);
  insist(!after.r.entries.length&&!after.r.warnings.length&&after.r.codec===report.codec&&after.r.seconds===report.seconds&&mdats.every(([x,y],i)=>same(a.subarray(x,y),output.subarray(...after.mdats[i]))),'Pemeriksaan data media gagal.');
  return {report,output,checks:{structure:true,rescan:true,unchangedMediaBytes:true,remaining:0}};
}
