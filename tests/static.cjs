'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const conf=JSON.parse(fs.readFileSync('vercel.json','utf8'));
assert.equal(conf.framework,null);assert.equal(conf.buildCommand,'');assert.equal(conf.installCommand,'');
assert.equal(conf.outputDirectory,'dist');
const dist=path.resolve(conf.outputDirectory);
assert.deepEqual(fs.readdirSync(dist),['index.html']);
const local=fs.readFileSync(path.join(dist,'index.html'),'utf8');
function validate(html){
  assert.match(html,/Deep Metadata Remover · V3.0/);
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/worker-src blob:/);
  assert(!html.match(/<script[^>]+\bsrc=|<link[^>]+href=["']https?:|\/(?:\*WORKER\*|\*STYLE\*|\*BROWSER\*)\//i));
  const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  assert.equal(scripts.length,3);new Function(scripts[0]+'\n'+scripts[1]);new Function(scripts[2]);
  assert(scripts[2].includes("Object.defineProperty(window,'DMR'"));
}
validate(local);
console.log('PASS · dist/index.html, offline assets, version, embedded scripts, static Vercel config');
async function live(url){
  const u=new URL(url);
  assert(u.protocol==='https:'&&!u.username&&!u.password,'Gunakan URL HTTPS tanpa kredensial.');
  const res=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(30000)});
  assert(res.ok&&res.headers.get('content-type')?.includes('text/html'),'Periksa URL dan proteksi akses deployment.');
  const text=await res.text();validate(text);
  assert(text===local,'Versi server berbeda dari dist/index.html.');
  console.log('PASS · online HTML identical');
}
if(process.argv[2])live(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1});
