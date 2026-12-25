"""Exercise MCP over real pipes. Argument is a V1 + V2 test fixture directory."""
import json,subprocess,sys,time,tempfile,shutil
from pathlib import Path
with tempfile.TemporaryDirectory() as td:
 base=Path(td)
 for f in ('basic.wav','basic.mp3','review.wav','cut.mp3','art.jpg','rotate.jpg','basic.flac','basic.mov','private.wav'):
  shutil.copyfile(Path(sys.argv[1])/f,base/f)
 (base/'names.csv').write_text('filename,title,cover\nbasic.mp3,Sungai,art.jpg\nbasic.wav,Air,rotate.jpg\n')
 child=subprocess.Popen(['node','agent/mcp.cjs','--root',td],stdin=subprocess.PIPE,stdout=subprocess.PIPE,encoding='utf8')
 n=0
 def rpc(method,**params):
  global n
  n+=1
  child.stdin.write(json.dumps(dict(jsonrpc='2.0',id=n,method=method,params=params))+'\n');child.stdin.flush()
  r=json.loads(child.stdout.readline());assert r['id']==n and 'result' in r,r
  return r['result']
 def tool(name,error=False,**args):
  r=rpc('tools/call',name='dmr_'+name,arguments=args)
  if error:assert r.get('isError'),r;return
  assert not r.get('isError'),r
  return json.loads(r['content'][0]['text'])
 def wait(j):
  for i in range(600):
   r=tool('status',jobId=j)
   if r['state']!='running':return r
   time.sleep(.05)
  raise RuntimeError('MCP timeout')
 assert rpc('initialize',protocolVersion='2025-11-25',capabilities={},clientInfo={'name':'qa','version':'1'})['serverInfo']['version']=='3.0.0'
 child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');child.stdin.flush()
 assert len(rpc('tools/list')['tools'])==6
 assert len(tool('list'))==9
 tool('start',True,mode='clean',inputs=['../x.wav'])
 tool('start',True,mode='clean',inputs=['basic.mp3'],tags={'track':'0'})
 tool('status',True,jobId='../folder')
 j=tool('start',mode='clean',inputs=['basic.wav','basic.mp3','review.wav','cut.mp3'],csv='names.csv',artwork=['art.jpg','rotate.jpg'],zip=True)['jobId']
 result=wait(j)
 assert result['summary']['done']==2 and result['summary']['review']==result['summary']['failed']==1,result
 assert (base/result['archive']).is_file()
 r=tool('report',jobId=j,details=True)
 assert len(r['files'])==1 and r['files'][0]['verification']['decodedPCM']['identical']
 assert r['files'][0]['verification']['cover']['width']==90
 assert len(tool('report',jobId=j,offset=1,limit=3)['files'])==3
 shutil.copyfile(base/'basic.wav',base/'review.wav')
 rerun=tool('retry',jobId=j)['jobId']
 ret=wait(rerun)
 assert ret['summary']['total']==2 and ret['summary']['done']==1
 j=tool('start',mode='clean',inputs=['basic.wav']*15,zip=True)['jobId']
 for _ in range(200):
  if tool('status',jobId=j).get('completed',0)>=1:break
  time.sleep(.04)
 tool('cancel',jobId=j)
 fin=wait(j)
 assert 0<fin['summary']['done']<15 and fin['summary']['cancelled']+fin['summary']['done']==15,fin
 assert tool('report',jobId=j)['archive']
 child.stdin.close();assert child.wait(timeout=5)==0
 print('PASS MCP initialization, 6 tools, CSV, covers, path guards, status, cancellation, retry, export, original preservation')
