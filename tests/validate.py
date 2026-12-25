"""Independent checks for the 100-file batch, with duplicate contents deduplicated."""
from pathlib import Path
from PIL import Image,ImageOps
import fitz,json,sys,subprocess
d=Path(sys.argv[1])
folder=Path(sys.argv[2])
items=json.loads((folder/'report.json').read_text())['files']
checked=set()
def read(f,*args):
 return subprocess.check_output(['ffmpeg','-v','error','-i',str(f),*args,'-f','hash','-hash','sha256','-'])
def probe(f):
 return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(f)]))
for r in items:
 if r['state']!='done':continue
 orig=d/r['input'];dst=folder/r['output']['name']
 key=(orig.read_bytes(),dst.read_bytes())
 if key in checked:continue
 checked.add(key);kind=r['before']['kind']
 if kind=='audio':
  assert read(orig,'-map','0:a:0','-c:a','pcm_f32le')==read(dst,'-map','0:a:0','-c:a','pcm_f32le')
  info=probe(dst)
  assert any(s['disposition']['attached_pic'] for s in info['streams'])
  q=next(s for s in info['streams'] if s['codec_type']=='audio')
  tags={k.lower():v for obj in (q,info['format']) for k,v in obj.get('tags',{}).items()}
  assert tags['title']=='Tes V3' and tags['artist']=='Studio'
 elif kind=='image':
  a,b=[ImageOps.exif_transpose(Image.open(x)) for x in (orig,dst)]
  assert a.size==b.size and a.tobytes()==b.tobytes()
 elif kind=='pdf':
  a,b=fitz.open(orig),fitz.open(dst)
  assert not b.get_xml_metadata() and not b.metadata.get('author') and a[0].get_pixmap().samples==b[0].get_pixmap().samples
 elif kind=='video':
  for stream in ['0:v:0','0:a:0']:assert read(orig,'-map',stream,'-c','copy')==read(dst,'-map',stream,'-c','copy')
assert len(checked)==14
print('PASS independent validation of 14 distinct content pairs')
