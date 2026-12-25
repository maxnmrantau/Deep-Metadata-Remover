'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync:exec}=require('node:child_process');
const {processAudio,crc32}=require('../src/engine.js'),{zipFiles,outputName}=require('../src/archive.js');
const folder=process.argv[2],output=path.join(folder,'out');fs.mkdirSync(output,{recursive:true});
function pcm(f){return exec('ffmpeg',['-loglevel','error','-i',f,'-map','0:a:0','-f','f32le','-'],{maxBuffer:10e6})}
const valid=[],used=new Set(),files=fs.readdirSync(folder).filter(x=>x.includes('.'));
for(const file of files){
  const src=path.join(folder,file),input=fs.readFileSync(src),expectBad=/^(cut|review|invalid|empty)\./.test(file);
  let result;
  try{
    const scan=processAudio(input,false);assert(!scan.output);
    result=processAudio(input,true);assert.deepEqual(scan.report,result.report);
  }catch(err){if(!expectBad)throw err;console.log(file,'blocked',err.message);continue}
  if(expectBad){assert(!result.output&&result.report.warnings.length);console.log(file,'review');continue}
  const {report,output:clean}=result;
  assert(clean);assert(clean.length);assert(!Buffer.from(clean).includes('TEST_PRIVATE'));
  assert.deepEqual(processAudio(clean,true).output,clean);
  assert.deepEqual(fs.readFileSync(src),input);
  if(file==='hidden.mp3')assert(report.entries.some(t=>t.key==='EXIF'));
  if(file==='private.wav')assert(report.entries.some(t=>t.key==='iXML'));
  const dst=path.join(output,file);fs.writeFileSync(dst,clean);
  assert(pcm(src).equals(pcm(dst)),file+' audio mismatch');
  const info=exec('ffprobe',['-v','error','-show_entries','format_tags:stream_tags','-of','json',dst]).toString();
  assert(!info.includes('TEST_PRIVATE'));
  console.log(file,report.entries.length,'verified');
  valid.push({name:outputName('Sámpel 🔈.audio',report.format,used),crc:crc32(clean),blob:new Blob([clean])});
}
assert(valid.length===14);
(async()=>{
  const many=Array.from({length:100},(_,i)=>({...valid[i%valid.length],name:outputName('Sámpel 🔈.audio','wav',used)}));
  const zip=await zipFiles(many).arrayBuffer();fs.writeFileSync(path.join(output,'pack.zip'),Buffer.from(zip));
  exec('python3',['-c','import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None and len(set(z.namelist()))==100',path.join(output,'pack.zip')]);
  console.log('ZIP 100 entries verified');
})();
