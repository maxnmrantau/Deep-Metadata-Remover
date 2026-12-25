from pathlib import Path
from PIL import Image, PngImagePlugin
import fitz, subprocess,sys,random
d=Path(sys.argv[1])
def cmd(*args):
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*args],check=True)
for ext,codec in [('ogg','libvorbis'),('opus','libopus')]:
 cmd('-i',str(d/'basic.wav'),'-c:a',codec,'-metadata','artist=PRIVATE_ORIGINAL','-metadata','album=PRIVATE_TEST',str(d/('basic.'+ext)))
for ext in ['mov','mp4']:
 cmd('-f','lavfi','-i','testsrc2=size=180x132:rate=20:duration=1','-i',str(d/'basic.wav'),'-map','0:v','-map','1:a','-c:v','libx264','-threads','2','-c:a','aac','-movflags','+faststart','-metadata','artist=PRIVATE_ARTIST','-metadata','title=PRIVATE_TEST','-metadata','creation_time=2024-06-10T12:00:00Z',str(d/('basic.'+ext)))
im=Image.new('RGB',(144,144),'navy')
for i in range(144):
 for j in range(144):im.putpixel((i,j),(10+i,220-j,(i*2+j)%200))
ex=Image.Exif();ex[315]='PRIVATE_ORIGINAL';ex[271]='PRIVATE_DEVICE';ex[270]='PRIVATE_CAPTION'
for ext in ['jpg','webp','png']:
 extra={}
 if ext=='png':
  meta=PngImagePlugin.PngInfo();meta.add_text('Comment','PRIVATE_ORIGINAL');extra.update(pnginfo=meta)
 im.save(d/('art.'+ext),exif=ex,**extra)
ex[274]=6;im.crop((0,0,120,90)).save(d/'rotate.jpg',exif=ex,progressive=True)
doc=fitz.open();p=doc.new_page(width=330,height=200);p.insert_text((24,63),'Dokumen uji V2');doc.set_metadata({'author':'PRIVATE_ORIGINAL','title':'PRIVATE_TEST'});doc.set_xml_metadata('<?xpacket begin=""?><x:xmpmeta xmlns:x="adobe:ns:meta/"><a>PRIVATE_TEST</a></x:xmpmeta><?xpacket end="w"?>');doc.save(d/'doc.pdf');doc.save(d/'locked.pdf',encryption=fitz.PDF_ENCRYPT_AES_256,user_pw='demo',owner_pw='owner');doc.close()

# A signature field must never be invalidated by a metadata edit.
sigdoc=fitz.open();page=sigdoc.new_page();widget=fitz.Widget();widget.field_name='Approval';widget.field_type=fitz.PDF_WIDGET_TYPE_SIGNATURE;widget.rect=fitz.Rect(20,20,120,70);page.add_widget(widget);sigdoc.save(d/'signature.pdf');sigdoc.close()
Image.frombytes('RGB',(260,260),random.Random(77).randbytes(260*260*3)).save(d/'cover.png')
for name in ['basic.ogg','basic.opus','art.png','basic.mp4']:
 (d/('broken-'+name)).write_bytes((d/name).read_bytes()[:-5])
