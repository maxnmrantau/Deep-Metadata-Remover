'use strict';
// Discard superseded revisions by writing a new, reachable object graph.
// No script, form submission or embedded document is executed.
async function pdfRead(a,strip){
  const {PDFName,PDFParser,PDFRef,PDFDict,PDFArray,PDFStream,PDFWriter,PDFInvalidObject}=PdfCore;
  const {r,record,warn}=reportFor('PDF','pdf');
  const name=s=>PDFName.of(s);
  const get=(dict,k)=>dict.get(name(k));
  const describe=o=>o?.decodeText?safeText(o.decodeText()):'Nilai objek PDF';
  const tail=latin.decode(a.subarray(Math.max(0,a.length-65536)));
  if(/\/Encrypt\b/.test(tail)){warn('PDF terenkripsi dilewati.');return {r}}
  if(!/%%EOF[\0\s]*$/.test(tail)){warn('PDF tidak lengkap atau ada data setelah akhir dokumen.');return {r}}
  if(a.length>48*1048576){warn('Ukuran PDF melebihi 48 MiB.');return {r}}
  let ctx;
  try{ctx=await PDFParser.forBytesWithOptions(a,300,true,false).parseDocument()}
  catch{warn('PDF tidak bisa dibaca dengan aman.');return {r}}
  const tr=ctx.trailerInfo;
  if(tr.Encrypt){warn('PDF terenkripsi dilewati.');return {r}}
  const objects=ctx.enumerateIndirectObjects();
  insist(objects.length<150000,'Terlalu banyak objek PDF.');
  const root=ctx.lookup(tr.Root);
  insist(root instanceof PDFDict&&String(get(root,'Type'))==='/Catalog','Katalog PDF tidak ditemukan.');
  const metaRefs=new Set();
  const reaches=new Set(),visited=new Set();
  const streams=new Map();
  let nodes=0,pages=0,signature=false;
  for(const [ref,o] of objects){
    if(o instanceof PDFInvalidObject){warn('PDF berisi objek rusak.');return {r}}
    if(o instanceof PDFDict){
      if(get(o,'ByteRange')||['/Sig','/DocTimeStamp'].includes(String(get(o,'Type')))||String(get(o,'FT'))==='/Sig')signature=true;
    }
  }
  if(signature||get(root,'Perms')){warn('PDF bertanda tangan atau memiliki bidang tanda tangan. File dilewati.');return {r}}
  if(tr.Info){
    const info=ctx.lookup(tr.Info);
    insist(info instanceof PDFDict,'Info PDF tidak valid.');
    record('Info','Kamus informasi dokumen',null,null,'PDF');
    for(const [key,value] of info.entries()){
      record(key.decodeText(),describe(ctx.lookup(value)),null,null,'PDF / Info','tag');
    }
    if(tr.Info instanceof PDFRef)metaRefs.add(tr.Info.toString());
  }
  if(tr.ID)record('ID dokumen','Pengenal pada trailer',null,null,'PDF');
  function traverse(obj,depth){
    insist(depth<250&&++nodes<1000000,'Struktur PDF terlalu rumit.');
    if(obj instanceof PDFRef){
      const key=obj.toString();
      if(reaches.has(key))return;
      reaches.add(key);const resolved=ctx.lookup(obj);
      insist(resolved!==undefined,'Referensi PDF hilang.');
      if(resolved instanceof PDFStream)streams.set(key,resolved.getContents());
      traverse(resolved,depth+1);return;
    }
    if(!obj||visited.has(obj))return;
    if(obj instanceof PDFStream){traverse(obj.dict,depth+1);return}
    if(obj instanceof PDFArray){
      visited.add(obj);for(let i=0;i<obj.size();i++)traverse(obj.get(i),depth+1);
    }else if(obj instanceof PDFDict){
      visited.add(obj);
      const type=String(get(obj,'Type'));
      if(type==='/Page')pages++;
      if(get(obj,'ByteRange')||['/Sig','/DocTimeStamp'].includes(type)||String(get(obj,'FT'))==='/Sig')signature=true;
      if(type==='/Metadata')warn('Aliran metadata juga dirujuk sebagai isi dokumen.');
      for(const [key,val] of obj.entries()){
        if(key.decodeText()==='Metadata'){
          const stream=ctx.lookup(val);
          if(val instanceof PDFRef)metaRefs.add(val.toString());
          record('XMP','Metadata XML tertanam',null,stream instanceof PDFStream?stream.getContents().length:null,'PDF');
          if(strip)obj.delete(key);
        }else traverse(val,depth+1);
      }
    }
  }
  traverse(tr.Root,0);
  if(signature)warn('PDF dengan tanda tangan dilewati.');
  if([...metaRefs].some(k=>reaches.has(k)))warn('Metadata PDF digunakan oleh objek lain.');
  if(!pages)warn('Tidak ada halaman PDF yang dapat diverifikasi.');
  const count=ctx.lookup(get(root,'Pages'));
  if(!(count instanceof PDFDict)||ctx.lookup(get(count,'Count'))?.asNumber?.()!==pages)warn('Jumlah halaman PDF tidak cocok.');
  r.pageCount=pages;
  r.notes.push('Cakupan PDF meliputi Info, XMP dan ID dokumen. Isi halaman, anotasi, formulir dan lampiran tetap ada.');
  if(strip&&!r.warnings.length){
    delete tr.Info;delete tr.ID;
    for(const [key] of objects)if(!reaches.has(key.toString()))ctx.delete(key);
  }
  return {r,streams,write:()=>PDFWriter.forContext(ctx,300).serializeToBuffer()};
}
async function processPdf(a,clean){
  const before=await pdfRead(a,clean),report=before.r;
  if(!clean||report.warnings.length)return {report};
  const output=await before.write(),after=await pdfRead(output,false);
  insist(!after.r.warnings.length&&!after.r.entries.length&&after.r.pageCount===report.pageCount&&after.streams.size===before.streams.size,'Verifikasi PDF tidak cocok.');
  for(const [id,data] of before.streams)insist(after.streams.has(id)&&same(data,after.streams.get(id)),'Aliran isi PDF berubah.');
  return {report,output,checks:{structure:true,rescan:true,unchangedStreams:true,pages:report.pageCount,remaining:0}};
}
