const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const scripts=[...fs.readFileSync('dist/index.html','utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const self={postMessage(x){this.result=x}};
new Function('self',scripts[0]+'\n'+scripts[1])(self);
const render=new Function('esc',fs.readFileSync('src/comparison.js','utf8')+'\nreturn comparison')(s=>String(s).replaceAll('<','&lt;'));
async function check(){
for(const name of ['basic.mp3','private.wav','basic.flac','basic.m4a','basic.ogg','basic.opus','art.jpg','art.png','art.webp','basic.mov','basic.mp4','doc.pdf']){
 const file=new Blob([fs.readFileSync(path.join(process.argv[2],name))]);
 async function run(clean,settings={},src=file){
 await self.onmessage({data:{file:src,clean,settings}});
 const d=self.result;assert(!d.error,d.error);return d}
 const scan=await run(false),clean=await run(true);
 assert(scan.report.entries.length);assert(render({...scan,status:'scan'},true).includes('Belum dibersihkan'));
 assert.equal(clean.checks.after.entries.length,0);assert.equal((await run(false,{},clean.blob)).report.entries.length,0);
 assert(render({...clean,status:'done'},true).includes('Sesudah · 0'));
 if(scan.report.kind==='audio'){
 const tagged=await run(true,{tags:{title:'<Tes Baru>'}});
 assert(render({...tagged,status:'done'},true).includes('&lt;Tes Baru>'));
 assert.deepEqual(tagged.checks.after.entries,(await run(false,{},tagged.blob)).report.entries)
 }
 console.log(name,scan.report.entries.length,clean.checks.after.entries.length)
}}
check().catch(e=>{console.error(e);process.exitCode=1});
