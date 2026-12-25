'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync:exec}=require('node:child_process');
const html=fs.readFileSync('dist/index.html','utf-8');
const getScript=id=>html.match(new RegExp('<script [^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>'))[1];
const {processMedia,parseSheet,normalizeTags}=new Function(getScript('pdfText')+'\n'+getScript('workerText').split('self.onmessage=')[0]+'\nreturn {processMedia,parseSheet,normalizeTags};')();
const dir=process.argv[2],read=f=>fs.readFileSync(path.join(dir,f));
const dst=path.join(dir,'v2-output');fs.mkdirSync(dst,{recursive:true});
function pcm(file){
  return exec('ffmpeg',['-v','quiet','-i',file,'-map','0:a:0','-c:a','pcm_f32le','-f','hash','-hash','sha256','-']).toString();
}
async function check(){
  assert.equal(parseSheet('filename,title\r\nabc.mp3,"Lagu, satu"')[0].tags.title,'Lagu, satu');
  assert.equal(parseSheet('filename;artist\nx.mp3;Ångström')[0].tags.artist,'Ångström');
  assert.throws(()=>parseSheet('filename,title\nABC.mp3,A\nabc.mp3,B'));
  assert.throws(()=>normalizeTags({year:'1'}));assert.throws(()=>normalizeTags({track:'0'}));
  for(const f of ['signature.pdf','locked.pdf','cut.flac','review.wav','broken-basic.ogg','broken-basic.opus','broken-art.png','broken-basic.mp4']){
    const data=read(f);
    let res;
    try{res=await processMedia(data,true)}catch{continue}
    assert(!res.output&&res.report.warnings.length>0,f);
  }
  const tags={artist:'Nora',title:'Air, pagi',album:'Sungai ✨',track:'5',year:'2026',genre:'Folk',composer:'A. R.',copyright:'© 2026',comment:'Tes lokal'};
  for(const f of ['basic.mp3','basic.wav','basic.flac','basic.m4a','fast.m4a','basic.ogg','basic.opus','art.jpg','art.png','art.webp','rotate.jpg','doc.pdf','basic.mov','basic.mp4']){
    const a=read(f),analyze=await processMedia(a,false);assert(!analyze.output);
    const clean=await processMedia(a,true);
    assert(clean.output&&!clean.report.warnings.length,f);
    const reread=await processMedia(clean.output,false);assert.equal(reread.report.entries.length,0,f);
    assert(!Buffer.from(clean.output).includes('PRIVATE_'),f);
    if(clean.report.kind==='audio'){
      for(const art of ['art.jpg','cover.png']){
        const tagged=await processMedia(a,true,{tags,cover:new Blob([read(art)])});
        assert.equal(tagged.checks.written.length,10);
        assert(!Buffer.from(tagged.output).includes('PRIVATE_'));
        const name=path.join(dst,art+'-'+f);fs.writeFileSync(name,tagged.output);
        const probe=JSON.parse(exec('ffprobe',['-v','quiet','-of','json','-show_streams','-show_format',name]));
        assert(probe.streams.some(s=>s.disposition.attached_pic));
        assert(JSON.stringify(probe).includes('Air, pagi'));
        assert.equal(pcm(path.join(dir,f)),pcm(name),name);
        const reclean=await processMedia(tagged.output,true);
        assert(!Buffer.from(reclean.output).includes('Air, pagi'));
        assert((await processMedia(reclean.output,false)).report.entries.length===0);
      }
    }
    console.log(f,'verified');
  }
}
check().catch(e=>{console.error(e);process.exitCode=1});
