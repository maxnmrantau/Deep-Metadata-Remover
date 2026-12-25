#!/usr/bin/env node
'use strict';
const {createAgent}=require('./api.cjs');
const args=process.argv.slice(2),action=args.shift();
async function main(){
  if(!action||action==='--help'){
    console.log('node agent/cli.cjs scan|clean --root FOLDER [file/folder ...] [--tags JSON] [--cover JPG] [--csv CSV --art JPG] [--zip]\nnode agent/cli.cjs list|report|retry --root FOLDER [ID]\nCtrl+C menghentikan antrean setelah operasi aktif.');return;
  }
  let root,show=false,tail=false,opts={inputs:[],artwork:[]};
  while(args.length){
    const k=args.shift();
    function value(){if(!args.length)throw Error('Nilai kurang untuk '+k);return args.shift()}
    if(tail)opts.inputs.push(k);
    else if(k==='--')tail=true;
    else if(k==='--root')root=value();
    else if(k==='--zip')opts.zip=true;
    else if(k==='--progress')show=true;
    else if(k==='--art')opts.artwork.push(value());
    else if(k==='--csv'||k==='--cover')opts[k.slice(2)]=value();
    else if(k==='--tags'||k==='--overrides')opts[k.slice(2)]=JSON.parse(value());
    else if(k.startsWith('--'))throw Error('Opsi tidak dikenali '+k);
    else opts.inputs.push(k);
  }
  const api=createAgent(root),send=x=>console.log(JSON.stringify(x));
  const progress=event=>{if(show)console.error(JSON.stringify(event))};
  if(action==='list')return send(api.list(opts.inputs.length?opts.inputs:['.']));
  if(['report','retry'].includes(action)&&opts.inputs.length!==1)throw Error('Satu ID diperlukan.');
  if(action==='report')return send(api.report(opts.inputs[0]));
  if(!opts.inputs.length)opts.inputs=['.'];
  const task=action==='retry'?api.retry(opts.inputs[0],progress):api.start({...opts,mode:action},progress);
  const stop=()=>{try{api.cancel(task.jobId)}catch{}};
  process.on('SIGINT',stop);process.on('SIGTERM',stop);
  const s=await task.done;send(s);
  process.exitCode=s.summary.cancelled?130:s.summary.failed||s.summary.review||s.archiveError?2:0;
}
main().catch(e=>{console.error(JSON.stringify({error:e.message}));process.exitCode=1});
