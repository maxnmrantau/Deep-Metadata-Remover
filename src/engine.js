'use strict';
// All offsets are byte offsets in the supplied file, never offsets in decoded PCM.
const text8 = new TextDecoder('utf-8'), latin = new TextDecoder('windows-1252');
const safeText = s => String(s).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/g,' ').trim().slice(0,320);
function insist(ok,msg='Struktur file rusak atau tidak lengkap.') { if(!ok) throw new Error(msg); }
function same(a,b){
  if(a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
function combine(parts){
  const out=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));
  let p=0;
  for(const a of parts){out.set(a,p);p+=a.length}
  return out;
}
function inspect(a) {
  const v=new DataView(a.buffer,a.byteOffset,a.byteLength), N=a.length;
  const str=(p,n=4)=>latin.decode(a.subarray(p,p+n)), be=p=>v.getUint32(p), le=p=>v.getUint32(p,true);
  const w=p=>v.getUint16(p,true), wb=p=>v.getUint16(p);
  const b24=p=>wb(p)*256+a[p+2], b64=p=>be(p)*4294967296+be(p+4);
  const val=(p,end,dec=text8)=>safeText(dec.decode(a.subarray(p,Math.min(end,p+1024))));
  const nonzero=(p,e)=>a.subarray(p,e).some(x=>x!==0);
  const r={format:'',codec:'',channels:0,rate:0,seconds:0,entries:[],warnings:[],notes:[],ranges:[]};
  let build, start=0,end=N, work=0;
  function step(){insist(++work<=50000,'Terlalu banyak blok untuk diproses dengan aman.')}
  function entry(k,key,value,pos,size,source) {
    insist(r.entries.length<5000,'Melebihi batas 5.000 temuan per file.');
    r.entries.push({kind:k,key:safeText(key),value:safeText(value)||'Tanpa isi teks',pos,size,source:safeText(source)});
  }
  function flag(reason,pos,size=0){
    reason=safeText(reason);
    if(!r.warnings.includes(reason))r.warnings.push(reason);
    entry('review','Perlu diperiksa',reason,pos,size,'Struktur');
    // Give a bounded byte preview only for regions that cannot be classified.
    const from=Math.max(0,Math.min(N,pos)), until=Math.min(N,from+size);
    if(until>from){
      const region=a.subarray(from,Math.min(until,from+65536));
      const hex=Array.from(region.subarray(0,16),n=>n.toString(16).padStart(2,'0')).join(' ');
      const sample=latin.decode(region);
      const prefix=sample.slice(0,120).match(/[ -~]{5,}/)?.[0]||'';
      const evidence=Array.from(new Set(sample.match(/APETAGEX|ID3|Exif|http[s]?:[/][/]|<x:xmpmeta|<BWFXML|iXML|bext|LYRICSBEGIN|<\?xml/g)||[]));
      const item=r.entries.at(-1);
      item.binaryPreview={hex,prefix,markers:evidence,inspectedBytes:region.length};
    }
  }
  function picture(p,e,src) {
    const raw=latin.decode(a.subarray(p,Math.min(e,p+1024*1024)));
    const type=raw.includes('PNG\r\n')?'PNG':raw.includes('\xff\xd8\xff')?'JPEG':raw.includes('WEBP')?'WebP':'Gambar';
    entry('cover','Sampul',type+' tertanam',p,e-p,src);
    for(const [label,mark] of [['EXIF','Exif\0\0'],['XMP','xmpmeta'],['IPTC','Photoshop 3.0'],['EXIF PNG','eXIf'],['Teks PNG','tEXt']]){
      const i=raw.indexOf(mark);
      if(i>=0)entry('hidden',label,'Penanda pada sampul',p+i,mark.length,src);
    }
    if(e-p>1024*1024)r.notes.push('Pemeriksaan penanda sampul dibatasi ke 1 MiB pertama. Seluruh sampul dihapus saat pembersihan.');
  }
  function sync(p){
    const x=be(p);insist(!(x&0x80808080),'Ukuran ID3 tidak valid.');
    return a[p]*2097152+a[p+1]*16384+a[p+2]*128+a[p+3];
  }
  const tags={TIT2:'Judul',TT2:'Judul',TPE1:'Artis',TP1:'Artis',TPE2:'Artis album',TALB:'Album',TAL:'Album',TRCK:'Trek',TSSE:'Encoder',TENC:'Pembuat enkode',TCOP:'Hak cipta',TCON:'Genre',TDRC:'Tanggal',TYER:'Tahun',COMM:'Komentar',COM:'Komentar',USLT:'Lirik',SYLT:'Lirik sinkron',PRIV:'Data privat',UFID:'ID unik',TXXX:'Teks khusus',WXXX:'URL khusus',TCOM:'Komposer',TPUB:'Penerbit',TSRC:'ISRC'};
  function id3(p,limit) {
    insist(limit-p>=10);
    const ver=a[p+3],flags=a[p+5],stop=p+10+sync(p+6),footer=ver===4&&(flags&16)?10:0;
    insist([2,3,4].includes(ver)&&stop+footer<=limit,'Header ID3 tidak valid.');
    if(footer)insist(str(stop,3)==='3DI'&&same(a.subarray(p+3,p+10),a.subarray(stop+3,stop+10)),'Footer ID3 tidak sesuai.');
    let i=p+10,base='ID3v2.'+ver,count=0;
    if((flags&128)||(ver===2&&(flags&64))){
      entry('hidden','ID3 khusus','Blok dengan unsynchronisation / kompresi',p,stop+footer-p,base);
      return stop+footer;
    }
    if(flags&64){
      const len=ver===4?sync(i):be(i)+4;
      insist(len>=4&&i+len<=stop);entry('hidden','Header tambahan','Struktur ID3',i,len,base);i+=len;
    }
    const h=ver===2?6:10;
    while(i+h<=stop&&a[i]){
      step();
      const key=str(i,ver===2?3:4), len=ver===2?b24(i+3):ver===4?sync(i+4):be(i+4), q=i+h, e=q+len;
      insist(/^[A-Z0-9]{3,4}$/.test(key)&&e<=stop,'Frame ID3 tidak valid.');
      let value='Data biner', kind='hidden';
      if(key==='APIC'||key==='PIC'){picture(q,e,base)}
      else {
        if(len&&!(ver>2&&a[i+9])){
          if(/^T|^COMM$|^COM$|^USLT$|^ULT$|^WXXX$/.test(key)){
            const dec=[latin,new TextDecoder('utf-16le'),new TextDecoder('utf-16be'),text8][a[q]]||text8;
            let off=q+(/^(COMM|COM|USLT|ULT)$/.test(key)?4:1);
            value=val(off,e,a[off]===254&&a[off+1]===255?new TextDecoder('utf-16be'):dec);
          } else if(key==='PRIV'||key==='UFID'||key[0]==='W')value=val(q,e,latin);
        }
        if(/^(TIT2|TT2|TPE[12]|TP1|TALB|TAL|TRCK|TCON|TDRC|TYER|COMM|COM|TCOM|TCOP|TPUB|USLT)$/.test(key))kind='tag';
        entry(kind,tags[key]||key,value,i,h+len,base+' / '+key);
      }
      count++;i=e;
    }
    if(nonzero(i,stop))entry('hidden','Padding berisi data','Di dalam ID3',i,stop-i,base);
    else if(!count)entry('hidden','Blok ID3 kosong','Header dan padding',p,stop-p,base);
    return stop+footer;
  }
  function peel(){
    while(str(start,3)==='ID3'){step();start=id3(start,end)}
    while(end-start>=10) {
      step();
      if(end-start>=128&&str(end-128,3)==='TAG'){
        const i=end-128;
        for(const [off,sz,key] of [[3,30,'Judul'],[33,30,'Artis'],[63,30,'Album'],[93,4,'Tahun'],[97,28,'Komentar']]){
          const s=val(i+off,i+off+sz,latin);if(s)entry('tag',key,s,i+off,sz,'ID3v1');
        }
        entry('hidden','ID3v1','Tag di akhir file',i,128,'ID3v1');end=i;
        if(end-start>=227&&str(end-227)==='TAG+'){entry('hidden','ID3v1+','Tag tambahan',end-227,227,'ID3v1');end-=227}
      }else if(end-start>=32&&str(end-32,8)==='APETAGEX'){
        const footer=end-32,size=le(footer+12),count=le(footer+16);
        insist(size>=32&&size<=end-start&&count<=5000,'Ukuran APEv2 tidak valid.');
        let i=end-size;
        const head=i-start>=32&&str(i-32,8)==='APETAGEX'?i-32:i;
        for(let j=0;j<count;j++){
          insist(i+9<=footer);const n=le(i),flags=le(i+4),mid=a.indexOf(0,i+8);
          insist(mid>=i+8&&mid<Math.min(i+265,footer)&&mid+1+n<=footer);
          const key=val(i+8,mid),e=mid+1+n;
          if(/^cover art/i.test(key))picture(mid+1,e,'APEv2');
          else entry('hidden',key,(flags&6)?'Data biner':val(mid+1,e),i,e-i,'APEv2');
          i=e;
        }
        if(!count||i!==footer)entry('hidden','Blok APE','Data tambahan',head,end-head,'APE');
        end=head;
      }else if(str(end-10,3)==='3DI'&&end-start>=20){
        const pos=end-20-sync(end-4);
        insist(pos>=start&&str(pos,3)==='ID3'&&id3(pos,end)===end);end=pos;
      }else if(end-start>=26&&str(end-9,9)==='LYRICS200'){
        const pos=end-15-Number(str(end-15,6));insist(pos>=start&&pos<end-15&&str(pos,11)==='LYRICSBEGIN');
        entry('hidden','Lirik','Lyrics3v2',pos,end-pos,'Lyrics3');end=pos;
      }else break;
    }
  }
  function mp3(){
    r.format='MP3';r.codec='MPEG Layer III';
    const br1=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];
    const br2=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
    let p=start,n=0,declared=0;
    while(p+4<=end){
      const x=be(p),ver=(x>>>19)&3,br=(ver===3?br1:br2)[(x>>>12)&15];
      const rate=[44100,48000,32000][(x>>>10)&3]/(ver===3?1:ver===2?2:4);
      if((x>>>21)!==2047||ver===1||((x>>>17)&3)!==1||!br||!rate)break;
      const len=Math.floor((ver===3?144000:72000)*br/rate)+((x>>>9)&1);
      insist(p+len<=end,'Frame MP3 terpotong.');
      const ch=(x>>>6&3)===3?1:2;
      if(!n){
        r.rate=rate;r.channels=ch;
        const q=p+4+(ver===3?(ch===1?17:32):(ch===1?9:17));
        if(['Info','Xing'].includes(str(q))){
          const flags=be(q+4);
          if(flags&1)declared=be(q+8);
          const enc=q+8+(flags&1?4:0)+(flags&2?4:0)+(flags&4?100:0)+(flags&8?4:0);
          const app=enc+9<=p+len?val(enc,enc+9,latin):'';
          r.notes.push('Header '+str(q)+(app?' ('+app+')':'')+' dipertahankan untuk pencarian posisi dan pemutaran tanpa jeda.');
        }
      }
      insist(r.rate===rate&&r.channels===ch,'Parameter MP3 berubah di tengah file.');
      r.seconds+=(ver===3?1152:576)/rate;
      p+=len;n++;
    }
    if(!n){
      // A different extension is insufficient evidence. Require two consistent frame headers.
      const ceiling=Math.min(start+65536,end-8);
      for(let at=start+1;at<ceiling;at++){
        if(a[at]!==255||(a[at+1]&230)!==226)continue;
        const x=be(at),ver=(x>>>19)&3,rate=[44100,48000,32000][(x>>>10)&3]/(ver===3?1:ver===2?2:4);
        const br=(ver===3?br1:br2)[(x>>>12)&15];
        if(!br||!rate||ver===1)continue;
        const next=at+Math.floor((ver===3?144000:72000)*br/rate)+((x>>>9)&1);
        if(next+4<=end&&((be(next)^x)&0xfffe0c00)===0){
          flag('Data asing sebelum frame MP3',start,at-start);start=at;
          // Retry at most once because the found frame is structurally valid.
          return mp3();
        }
      }
      insist(false,'File tidak dikenali atau bukan MP3 Layer III standar.');
    }
    if(declared&&n!==declared+1&&n!==declared)flag('Jumlah frame MP3 berbeda dari header',start,4);
    if(p!==end)flag('Data di luar frame MP3',p,end-p);
    r.ranges=[[start,p]];build=()=>a.slice(start,p);
  }
  function wav(){
    r.format='WAV';
    insist(str(8)==='WAVE'&&N>=44,'File RIFF bukan WAV yang valid.');
    const e=le(4)+8;insist(e<=N&&e>=36,'Ukuran RIFF tidak sesuai.');
    if(e<N)flag('Data di luar RIFF',e,N-e);
    let fmt,raw,block,p=12,fmtCode;
    const names={INAM:'Judul',IART:'Artis',ICMT:'Komentar',IPRD:'Album',ISFT:'Aplikasi',ICRD:'Tanggal',ICOP:'Hak cipta',IGNR:'Genre',ITRK:'Trek',IMUS:'Komposer'};
    while(p<e){
      step();insist(p+8<=e);
      const k=str(p),n=le(p+4),q=p+8,t=q+n;
      insist(t<=e,'Blok WAV terpotong.');
      if(k==='fmt '){
        insist(!fmt&&n>=16);
        fmtCode=w(q);
        if(fmtCode===65534){
          insist(n===40&&w(q+16)===22,'Ekstensi WAV tidak dikenali.');
          fmtCode=le(q+24);
          insist(same(a.subarray(q+28,q+40),Uint8Array.of(0,0,16,0,128,0,0,170,0,56,155,113)),'Subformat WAV tidak didukung.');
        }else if(!(n===16||(n===18&&w(q+16)===0)))flag('Ekstensi fmt tidak dikenal',q+16,n-16);
        insist([1,3].includes(fmtCode),'WAV mendukung PCM dan float.');
        r.channels=w(q+2);r.rate=le(q+4);block=w(q+12);
        const bits=w(q+14);
        insist(block&&block===r.channels*Math.ceil(bits/8)&&le(q+8)===r.rate*block&&r.rate>0,'Parameter PCM tidak sesuai.');
        r.codec=(fmtCode===1?'PCM ':'Float ')+bits+'-bit';fmt=a.subarray(p,t);
      }else if(k==='data'){
        insist(!raw&&n>0,'Data WAV ganda atau kosong.');raw=a.subarray(q,t);r.ranges=[[q,t]];
      }else if(k==='fact'){
        if(n!==4)flag('Ekstensi fact tidak dikenali',q,n);
      }else if(k==='LIST'&&n>=4&&str(q)==='INFO'){
        let i=q+4;
        if(i===t)entry('hidden','LIST kosong','INFO',p,n+8,'RIFF');
        while(i<t){
          step();insist(i+8<=t);const id=str(i),size=le(i+4),z=i+8+size;insist(z<=t);
          entry(names[id]&&id!=='ISFT'?'tag':'hidden',names[id]||id,val(i+8,z),i,size+8,'RIFF / INFO / '+id);
          i=z+(size%2);
        }
      }else if(k==='bext'){
        for(const [off,sz,label] of [[0,256,'Deskripsi'],[256,32,'Pembuat'],[288,32,'Referensi'],[320,18,'Waktu rekam'],[348,64,'UMID'],[602,512,'Riwayat enkode']]){
          if(q+off<t&&nonzero(q+off,Math.min(q+off+sz,t)))entry('hidden',label,off===348?'Pengenal biner':val(q+off,Math.min(q+off+sz,t)),q+off,Math.min(sz,n-off),'BWF / bext');
        }
        entry('hidden','bext','Blok Broadcast Wave',p,n+8,'BWF');
      }else if(k.toLowerCase()==='id3 '){
        if(str(q,3)==='ID3'){
          const z=id3(q,t);if(z<t&&nonzero(z,t))entry('hidden','Data setelah ID3',val(z,t),z,t-z,'RIFF / ID3');
        }else flag('ID3 WAV tidak valid',p,n+8);
      }else if(['iXML','axml','_PMX','XMP ','DISP','cart','CART','PEAK','JUNK','PAD ','FLLR','MD5 ','levl','ISFT'].includes(k)){
        if(!['JUNK','PAD ','FLLR'].includes(k)||nonzero(q,t))entry('hidden',k,val(q,t)||'Data biner',p,n+8,'RIFF');
      }else flag('Blok WAV '+k+' belum didukung',p,n+8);
      if(n%2&&t<e&&a[t])entry('hidden','Padding','Byte tambahan',t,1,'RIFF');
      p=t+(n%2);
    }
    insist(fmt&&raw&&raw.length%block===0,'Data atau format WAV tidak lengkap.');
    r.seconds=raw.length/block/r.rate;
    build=()=>{
      const chunks=[a.subarray(0,12),fmt];
      if(fmtCode===3){
        const fact=Uint8Array.of(102,97,99,116,4,0,0,0,0,0,0,0);
        new DataView(fact.buffer).setUint32(8,raw.length/block,true);chunks.push(fact);
      }
      chunks.push(a.subarray(raw.byteOffset-a.byteOffset-8,raw.byteOffset-a.byteOffset),raw);
      if(raw.length%2)chunks.push(Uint8Array.of(0));
      const out=combine(chunks);new DataView(out.buffer).setUint32(4,out.length-8,true);return out;
    };
  }
  function flac(){
    r.format='FLAC';let p=start+4,first=p,final=false;
    while(!final){
      step();insist(p+4<=end);
      const typ=a[p]&127,n=b24(p+1),q=p+4,t=q+n;
      final=!!(a[p]&128);insist(t<=end&&((p===first)===(typ===0)),'Susunan blok FLAC tidak valid.');
      if(!typ){
        insist(n===34);
        r.rate=b24(q+10)>>>4;r.channels=(a[q+12]>>1&7)+1;
        r.codec='FLAC '+((wb(q+12)>>4&31)+1)+'-bit';
        const total=(a[q+13]&15)*4294967296+be(q+14);
        insist(r.rate>0&&total>0,'Jumlah sampel FLAC tidak tersedia.');
        r.seconds=total/r.rate;
      }else if(typ===4){
        let i=q;
        function field(){insist(i+4<=t);const len=le(i);i+=4;insist(i+len<=t);const at=i;i+=len;return [at,i]}
        const [s,z]=field();entry('hidden','Vendor',val(s,z),s,z-s,'Vorbis');
        insist(i+4<=t);const count=le(i);i+=4;
        for(let j=0;j<count;j++){
          const [x,y]=field(),txt=val(x,y),eq=txt.indexOf('='),id=eq<0?'Komentar':txt.slice(0,eq);
          entry(/^(title|artist|album|date|comment|genre|tracknumber|copyright)$/i.test(id)?'tag':'hidden',id,txt.slice(eq+1),x,y-x,'Vorbis');
        }
        if(i!==t)entry('hidden','Data tambahan','Blok komentar',i,t-i,'Vorbis');
      }else if(typ===6)picture(q,t,'FLAC / PICTURE');
      else if(typ===1){if(nonzero(q,t))entry('hidden','Padding berisi data','Blok padding',q,n,'FLAC')}
      else if(typ===3){insist(n%18===0);r.notes.push('Tabel pencarian FLAC opsional dilepas dari salinan.')}
      else if(typ===5)entry('hidden','CUESHEET','Indeks trek',p,n+4,'FLAC');
      else if(typ===2)flag('Blok aplikasi FLAC '+str(q)+' perlu diperiksa',p,n+4);
      else flag('Blok FLAC tidak dikenal ('+typ+')',p,n+4);
      p=t;
    }
    insist(p+6<end&&a[p]===255&&(a[p+1]&254)===248,'Frame FLAC tidak ditemukan.');
    // CRC-16 is checked on each frame, including the footer.
    const table=new Uint16Array(256);
    for(let i=0;i<256;i++){let x=i<<8;for(let j=0;j<8;j++)x=(x<<1)^((x&32768)?0x8005:0);table[i]=x}
    // At frame boundaries, validate header CRC-8 and count decoded samples
    // to catch a truncation that happens exactly between two complete frames.
    function blockLength(i){
      if(i+6>end||a[i]!==255||(a[i+1]&254)!==248||(a[i+3]&1))return 0;
      const code=a[i+2]>>>4,sr=a[i+2]&15;
      if(!code||sr===15)return 0;
      let j=i+4,bytes=0;
      for(let mask=128;mask&&(a[j]&mask);mask>>=1)bytes++;
      if(bytes===1||bytes===8)return 0;
      j+=bytes||1;
      if(j+1>end)return 0;
      let samples;
      if(code===1)samples=192;
      else if(code<6)samples=576<<(code-2);
      else if(code===6)samples=1+a[j++];
      else if(code===7){if(j+2>end)return 0;samples=1+wb(j);j+=2}
      else samples=256<<(code-8);
      j+=sr===12?1:sr>=13?2:0;
      if(j>=end)return 0;
      let check=0;
      for(let k=i;k<j;k++){
        check^=a[k];
        for(let bit=0;bit<8;bit++)check=((check<<1)^((check&128)?7:0))&255;
      }
      return check===a[j]?{samples,next:j+1}:null;
    }
    try{
      const stop=checkFlacFrames(a,p,end,r.channels,(wb(first+16)>>4&31)+1,Math.round(r.seconds*r.rate),table,blockLength);
      if(stop<end)flag('Data tambahan setelah frame FLAC terakhir',stop,end-stop);
    }catch(e){flag(e.message,p,end-p)}
    r.ranges=[[p,end]];
    build=()=>{const out=combine([a.subarray(start,first+38),a.subarray(p,end)]);out[4]=128;return out};
  }
  function m4a(){
    r.format='M4A';
    const edits=[],st={},times={};let tracks=0,handler='',movie=0,description=0;
    const zero=(p,t)=>edits.push([p,t]);
    function boxes(p,e,fn){
      while(p<e){
        step();insist(p+8<=e,'Header box M4A terpotong.');
        const k=str(p+4),size=be(p),q=p+(size===1?16:8),t=size===0?e:p+(size===1?b64(p+8):size);
        insist(q<=t&&t<=e,'Ukuran box M4A tidak valid.');
        fn(k,p,q,t);p=t;
      }
    }
    const labels={'©nam':'Judul','©ART':'Artis','aART':'Artis album','©alb':'Album','©gen':'Genre','©day':'Tanggal','©too':'Encoder','©cmt':'Komentar','©wrt':'Komposer','©lyr':'Lirik','cprt':'Hak cipta','trkn':'Trek','disk':'Disk'};
    function scanMeta(k,p,q,t,d){
      insist(d<10);let old=r.entries.length;
      if(['udta','meta','ilst'].includes(k)){
        const start=q+(k==='meta'&&t-q>=4&&be(q)===0?4:0);
        boxes(start,t,(id,b,s,e)=>{
          if(['udta','meta','ilst'].includes(id))scanMeta(id,b,s,e,d+1);
          else if(k==='ilst'){
            let key=labels[id]||id;
            boxes(s,e,(f,pos,x,y)=>{
              if(f==='name'||f==='mean')key+=' '+val(x+4,y);
              if(f==='data'&&x+8<=y){
                if(id==='covr')picture(x+8,y,'iTunes / covr');
                else entry(labels[id]&&id!=='©too'?'tag':'hidden',key,['trkn','disk'].includes(id)&&x+12<=y?wb(x+10):val(x+8,y)||'Data biner',pos,y-pos,'iTunes / '+id);
              }
            });
            if(!r.entries.length||r.entries.at(-1).pos<b)entry('hidden',key,'Data khusus',b,e-b,'iTunes');
          }else if(id!=='hdlr')entry('hidden',id,val(s,e)||'Data biner',b,e-b,k);
        });
      }
      if(r.entries.length===old)entry('hidden',k,'Blok metadata',p,t-p,'MP4');
    }
    function walk(from,until,parent,level){
      insist(level<12);
      boxes(from,until,(k,p,q,t)=>{
        const n=t-q;
        if(['udta','meta','ilst','ID32','XMP ','©xyz','cprt'].includes(k)){
          scanMeta(k,p,q,t,0);edits.push([q,t,p+4]);
        }else if(k==='uuid'){
          const uuid=Array.from(a.subarray(q,q+16),z=>z.toString(16).padStart(2,'0')).join('');
          if(uuid==='be7acfcb97a942e89c71999491e3afac'){
            entry('hidden','XMP',val(q+16,t),p,t-p,'UUID');edits.push([q,t,p+4]);
          }else flag('UUID tidak dikenali '+uuid,p,t-p);
        }else if(['free','skip','wide'].includes(k)){
          if(nonzero(q,t)){entry('hidden','Ruang kosong berisi data',val(q,t)||'Data biner',p,t-p,k);zero(q,t)}
        }else if(['moov','trak','mdia','minf','stbl','edts','dinf'].includes(k)){
          if(k==='trak')tracks++;
          if(k==='moov')movie++;
          walk(q,t,k,level+1);
        }else if(k==='mdat'){
          insist(parent==='root'&&n>0);r.ranges.push([q,t]);
        }else if(k==='ftyp'){
          insist(parent==='root'&&n>=8&&n%4===0);
          r.notes.push('Merek kontainer '+str(q)+' dan tabel pemutaran dipertahankan.');
        }else if(['mvhd','tkhd','mdhd'].includes(k)){
          const len=a[q]?8:4;insist(a[q]<2&&n>=4+2*len+4+len);
          if(nonzero(q+4,q+4+2*len)){
            entry('hidden','Tanggal pembuatan / perubahan','Waktu internal',q+4,2*len,k);
            zero(q+4,q+4+2*len);
          }
          if(k==='mdhd'){
            const i=q+4+2*len;times.scale=be(i);times.duration=len===8?b64(i+4):be(i+4);
            if(n>=4+3*len+8&&wb(i+4+len)!==0x55c4){
              entry('hidden','Bahasa trek','Kode bahasa',i+4+len,2,k);edits.push([i+4+len,i+6+len,0,'lang']);
            }
          }
        }else if(k==='hdlr'){
          insist(n>=24);handler=str(q+8);
          const name=val(q+24,t);
          if(nonzero(q+24,t)){
            entry('hidden','Nama pengelola',name,q+24,t-q-24,'hdlr');zero(q+24,t);
          }
        }else if(k==='dref'){
          insist(n===20&&be(q+4)===1&&be(q+8)===12&&str(q+12)==='url '&&be(q+16)===1,'Referensi media eksternal tidak didukung.');
        }else if(k==='stsd'){
          insist(n>=8&&be(q+4)===1,'Hanya satu deskripsi audio yang didukung.');
          boxes(q+8,t,(id,b,x,y)=>{
            insist((id==='mp4a'||id==='alac')&&y-x>=28,'M4A mendukung AAC dan ALAC tanpa proteksi.');
            description++;r.codec=id==='mp4a'?'AAC':'ALAC';r.channels=wb(x+16);r.rate=wb(x+24);
            const version=wb(x+8);insist(version<=1,'Versi sampel belum didukung.');
            walk(x+28+version*16,y,id,level+1);
          });
        }else if(['stco','co64','stsc','stsz','stts'].includes(k)){
          insist(!st[k]&&n>=8);st[k]=[q,t];
        }else if(!['elst','smhd','sgpd','sbgp','ctts','stss','sdtp','esds','btrt','alac','chan'].includes(k)){
          flag('Box M4A '+k+' pada '+parent+' belum dikenali',p,t-p);
        }
      });
    }
    walk(0,N,'root',0);
    insist(movie===1&&tracks===1&&handler==='soun'&&description===1&&r.ranges.length===1,'Hanya M4A audio satu trek dan satu mdat yang didukung.');
    insist(st.stsc&&st.stsz&&st.stts&&!!st.stco!==!!st.co64&&times.scale&&times.duration,'Tabel audio M4A tidak lengkap.');
    const [of,oe]=st.stco||st.co64,[sc,se]=st.stsc,[sz,ze]=st.stsz,[ts,te]=st.stts;
    const nc=be(of+4),ns=be(sc+4),fixed=be(sz+4),samples=be(sz+8),wide=!!st.co64;
    insist(nc>0&&ns>0&&samples>0&&samples<=10000000&&ns<=nc&&nc<=samples&&be(sc+8)===1);
    insist(oe-of===8+nc*(wide?8:4)&&se-sc===8+ns*12&&ze-sz===12+(fixed?0:samples*4)&&te-ts===8+be(ts+4)*8);
    let timed=0;
    for(let j=ts+8;j<te;j+=8)timed+=be(j);
    insist(timed===samples,'Jumlah sampel pada tabel waktu M4A berbeda.');
    let [pointer,bound]=r.ranges[0],idx=0,cursor=0;
    for(let i=1;i<=nc;i++){
      if(idx+1<ns&&be(sc+8+(idx+1)*12)===i)idx++;
      const count=be(sc+12+idx*12), addr=wide?b64(of+8+(i-1)*8):be(of+8+(i-1)*4);
      insist(count&&cursor+count<=samples&&be(sc+16+idx*12)===1);
      if(addr!==pointer){flag('Ada celah atau data lain dalam mdat',pointer,Math.abs(addr-pointer));break}
      if(fixed)pointer+=count*fixed;
      else for(let j=cursor;j<cursor+count;j++)pointer+=be(sz+12+j*4);
      cursor+=count;
    }
    if(pointer!==bound||cursor!==samples||idx+1!==ns)flag('Cakupan tabel sampel M4A tidak sesuai',Math.min(pointer,bound),Math.abs(bound-pointer));
    r.seconds=times.duration/times.scale;r.rate=times.scale;
    build=()=>{
      const out=a.slice();
      for(const [p,e,id,how] of edits){
        if(how==='lang'){out.set([0x55,0xc4],p);continue}
        out.fill(0,p,e);if(id)out.set([102,114,101,101],id);
      }
      return out;
    };
  }
  insist(N>=12,'File kosong atau terlalu pendek.');
  if(str(0)==='RIFF')wav();
  else if(str(4)==='ftyp')m4a();
  else {peel();if(str(start)==='fLaC')flac();else mp3()}
  insist(r.channels>0&&r.rate>0&&isFinite(r.seconds)&&r.seconds>0,'Informasi audio tidak valid.');
  return {report:r,build};
}
// A second check of allowed output structures, separate from the tag reader.
function minimal(a,format){
  const v=new DataView(a.buffer,a.byteOffset,a.byteLength);
  const k=i=>String.fromCharCode(...a.subarray(i,i+4));
  if(format==='WAV'){
    let p=12;const keys=[];
    while(p<a.length){keys.push(k(p));const n=v.getUint32(p+4,true);p+=8+n+n%2}
    insist(p===a.length&&['fmt data','fmt factdata'].includes(keys.join('')),'Blok WAV tersisa.');
  }else if(format==='FLAC'){
    insist(k(0)==='fLaC'&&v.getUint32(4)===0x80000022&&a[42]===255,'Metadata FLAC tersisa.');
  }else if(format==='MP3'){
    insist(a[0]===255&&(a[1]&224)===224&&k(a.length-128).slice(0,3)!=='TAG'&&k(a.length-32)!=='APET','Tag MP3 tersisa.');
  }else if(format==='M4A'){
    function check(p,t,level){
      insist(level<=12);
      while(p<t){
        const type=k(p+4),size=v.getUint32(p),head=size===1?16:8;
        const e=size===0?t:p+(size===1?Number(v.getBigUint64(p+8)):size);
        insist(e>=p+head&&e<=t);
        insist(!['udta','ilst','meta','uuid','ID32','XMP ','cprt'].includes(type),'Blok metadata MP4 masih ada.');
        if(['free','skip','wide'].includes(type))insist(!a.subarray(p+head,e).some(x=>x));
        if(['moov','trak','mdia','minf','stbl','dinf','edts'].includes(type))check(p+head,e,level+1);
        p=e;
      }
    }check(0,a.length,0);
  }
}
function processAudio(bytes,clean){
  if(bytes.constructor!==Uint8Array)bytes=new Uint8Array(bytes);
  const {report,build}=inspect(bytes);
  if(report.warnings.length||!clean)return {report};
  const output=build();
  minimal(output,report.format);
  const after=inspect(output).report;
  insist(after.format===report.format&&!after.entries.length&&!after.warnings.length,'Metadata atau peringatan tersisa setelah pembersihan.');
  insist(report.ranges.length===after.ranges.length&&report.ranges.every(([x,y],i)=>same(bytes.subarray(x,y),output.subarray(...after.ranges[i]))),'Byte audio berubah.');
  const checks={structure:true,rescan:true,unchangedAudioBytes:true,remaining:0};
  Object.defineProperty(checks,'ranges',{value:after.ranges});
  return {report,output,checks};
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(a){let crc=0xffffffff;for(let i=0;i<a.length;i++)crc=(crc>>>8)^crcTable[(crc^a[i])&255];return (crc^0xffffffff)>>>0}
if(typeof module==='object'&&module.exports)module.exports={inspect,processAudio,crc32,minimal};

'use strict';
// Walk each FLAC subframe to its actual footer. A CRC over the entire remainder
// would also accept extra NULs or additional bytes with a valid CRC after EOF.
function checkFlacFrames(a,from,end,channels,bits,total,table,blockLength) {
  let pos=0,decoded=0,p=from;
  function skip(n){pos+=n;insist(pos<=end*8,'Subframe FLAC terpotong.')}
  function read(n){
    const i=pos>>>3,shift=pos&7;skip(n);
    return ((a[i]<<8|a[i+1])>>>(16-shift-n))&((1<<n)-1);
  }
  function unary(){
    const start=pos;
    while(pos<end*8){
      const offset=pos&7,x=(a[pos>>>3]<<offset)&255;
      if(x){pos+=Math.clz32(x)-23;return pos-start-1}
      pos+=8-offset;
    }
    throw Error('Kode residu FLAC tidak lengkap.');
  }
  while(p<end&&decoded<total){
    const head=blockLength(p);
    insist(head&&decoded+head.samples<=total,'Header atau jumlah sampel FLAC tidak sesuai.');
    const {samples,next}=head,mode=a[p+3]>>>4;
    insist(mode<=10&&(mode<=7?mode+1:2)===channels);
    insist([bits,8,12,0,16,20,24,32][a[p+3]>>>1&7]===bits);
    pos=next*8;
    for(let ch=0;ch<channels;ch++){
      insist(!read(1));
      const type=read(6),wasted=read(1)?unary()+1:0;
      const depth=bits+Number((mode===9&&ch===0)||((mode===8||mode===10)&&ch===1))-wasted;
      insist(depth>0);
      if(type<=1){skip(depth*(type?samples:1));continue}
      insist(type>=32||(type>=8&&type<=12),'Tipe subframe FLAC tidak dikenal.');
      const order=type>=32?type-31:type-8;
      insist(order<=samples);skip(depth*order);
      if(type>=32){
        const width=read(4)+1;insist(width<16);skip(5+width*order);
      }
      const method=read(2);insist(method<2);
      const partitions=1<<read(4),per=samples/partitions;
      insist(Number.isInteger(per)&&per>=order);
      for(let i=0;i<partitions;i++){
        const count=per-(i?0:order),k=read(4+method);
        if(k===(1<<(4+method))-1)skip(read(5)*count);
        else for(let j=0;j<count;j++){unary();skip(k)}
      }
    }
    if(pos&7)insist(read(8-(pos&7))===0,'Padding FLAC berisi data.');
    const stop=(pos>>>3)+2;insist(stop<=end,'Footer FLAC terpotong.');
    let crc=0;
    for(let i=p;i<stop;i++)crc=((crc<<8)^table[(crc>>>8)^a[i]])&65535;
    insist(!crc,'CRC frame FLAC tidak cocok.');
    p=stop;decoded+=samples;
  }
  insist(decoded===total,'Jumlah sampel FLAC tidak cocok dengan STREAMINFO.');
  return p;
}
