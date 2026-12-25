'use strict';
// Unit contract only. Uses a fake registry, no browser or web connection.
const fs=require('node:fs'),assert=require('node:assert/strict');
const window={addEventListener(){}},registry=new Map(),document={modelContext:{registerTool(t){registry.set(t.name,t)}}};
const rows=[{id:1,file:new File(['demo'],'test.mp3'),status:'ready'}];
const deps={window,document,rows,job:null,$:()=>({}),pickMode(){},draw(){},ready:()=>[],needsRetry:()=>false,
  run:async(list,clean)=>{for(const r of list)r.status=clean?'done':'scan'},sessionReport:()=>({files:rows}),File};
const scripts=['schema','editor','agent'].map(k=>fs.readFileSync('src/'+k+'.js','utf8'));
new Function(...Object.keys(deps),scripts.join('\n'))(...Object.values(deps));
async function main(){
  assert.equal(registry.size,7);
  const call=async(n,o)=>JSON.parse((await registry.get('dmr_'+n).execute(o)).content[0].text);
  assert.equal((await call('status',{})).total,1);
  await assert.rejects(call('tags',{tags:{track:'0'}}));
  assert.equal(rows[0].plan,undefined);
  await assert.rejects(call('run',{mode:'erase'}));
  await assert.rejects(call('tags',{tags:{bad:'?'},ids:[1]}));
  await call('tags',{tags:{artist:'A'},ids:[1]});
  assert.equal(rows[0].plan.tags.artist,'A');
  await call('csv',{csv:'filename,title\ntest.mp3,Tes'});
  assert.deepEqual(rows[0].plan.tags,{title:'Tes'});
  await call('run',{mode:'scan'});assert.equal((await call('status',{})).files[0].state,'scan');
  assert.throws(()=>window.DMR.file(1));
  await window.DMR.clean();assert.equal(window.DMR.status().files[0].state,'done');
  const obj=window.DMR.report();obj.files[0].plan.tags.title='Changed';
  assert.equal(rows[0].plan.tags.title,'Tes');
  console.log('PASS · browser API contract and simulated WebMCP registry, invalid parameters rejected');
}
main().catch(e=>{console.error(e);process.exitCode=1});
