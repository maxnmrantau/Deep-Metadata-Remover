'use strict';
const fs=require('node:fs'),p=require('node:path');
const {randomUUID}=require('node:crypto');
const {Worker}=require('node:worker_threads');
const {guard,inputs,plan,result,retry,dest,pathFor}=require('./paths.cjs');

// Agents can read supported files under one root. Every job gets a new output directory.
function createAgent(directory){
  guard(directory&&typeof directory==='string','Berikan folder kerja melalui --root.');
  const root=fs.realpathSync(directory);
  guard(fs.statSync(root).isDirectory()&&p.dirname(root)!==root,'Gunakan folder kerja khusus.');
  let active;
  function start(options,onUpdate){
    guard(!active,'Tunggu tugas aktif atau batalkan dahulu.');
    const config=plan(root,options),id=randomUUID();
    if(!fs.existsSync(p.join(root,dest)))fs.mkdirSync(p.join(root,dest),{mode:0o700});
    const dir=p.join(pathFor(root,dest,true),id);
    fs.mkdirSync(dir,{mode:0o700});
    const stop=new Int32Array(new SharedArrayBuffer(4));
    const worker=new Worker(p.join(__dirname,'batch.cjs'),{workerData:{root,id,dir,config,stop},resourceLimits:{maxOldGenerationSizeMb:512}});
    active={id,stop,status:{jobId:id,state:'running',total:config.files.length,completed:0}};
    const done=new Promise((resolve,reject)=>{
      let final,error;
      worker.on('message',event=>{
        if(event.error){error=Error(event.error);return}
        active.status=event;
        if(event.state!=='running')final=event;
        if(onUpdate)try{onUpdate({...event})}catch{}
      });
      worker.on('error',e=>{error=e});
      worker.on('exit',code=>{
        active=null;
        if(code||error||!final)reject(error||Error('Proses berhenti sebelum laporan ditulis.'));
        else resolve(final);
      });
    });
    return {jobId:id,done};
  }
  const status=id=>{
    if(active&&active.id===id)return {...active.status,stopping:!!Atomics.load(active.stop,0)};
    const {jobId,state,summary,report,archive,elapsedMs,archiveError}=result(root,id);
    return {jobId,state,summary,report,archive,elapsedMs,archiveError};
  };
  function cancel(id){
    guard(active&&active.id===id,'Tidak ada tugas aktif dengan ID ini.');
    Atomics.store(active.stop,0,1);return {jobId:id,stopping:true};
  }
  return {list:(items=['.'])=>inputs(root,items),start,status,cancel,
    report:id=>result(root,id),retry:(id,cb)=>start(retry(root,id),cb)};
}
module.exports={createAgent};
