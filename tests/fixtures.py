"""Build local audio fixtures from synthetic noise. Needs ffmpeg and Python 3."""
from pathlib import Path
import struct,sys,subprocess
d=Path(sys.argv[1]);d.mkdir(exist_ok=True,parents=True)
def sample(name,codec,*opt):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','lavfi','-i','anoisesrc=d=1:c=pink:r=44100:seed=15:amplitude=0.005','-metadata','title=TEST_PRIVATE_TITLE','-metadata','artist=TEST_PRIVATE_PERSON','-metadata','comment=TEST_PRIVATE_COMMENT','-metadata','copyright=TEST_PRIVATE_YEAR','-c:a',codec,*opt,str(d/name)],check=True)
for name,codec,extra in [('basic.mp3','libmp3lame',[]),('low.mp3','libmp3lame',['-ar','22050','-write_id3v1','1','-id3v2_version','3']),('basic.flac','flac',[]),('basic.wav','pcm_s16le',[]),('basic.m4a','aac',[]),('stereo.wav','pcm_s24le',['-ac','2']),('float.wav','pcm_f32le',[]),('studio.flac','flac',['-ac','2','-ar','48000']),('fast.m4a','aac',['-movflags','+faststart','-ac','2']),('alac.m4a','alac',[]),('track.mp3','libmp3lame',['-ac','2','-q:a','3'])]:sample(name,codec,*extra)
def u(n):return struct.pack('<I',n)
def chunk(s,b):return s+u(len(b))+b+b'\x00'*(len(b)%2)
def wave(name,ch):
    a=(d/'basic.wav').read_bytes()
    b=a[8:12]+ch+a[12:];(d/name).write_bytes(b'RIFF'+u(len(b))+b)
wave('private.wav',chunk(b'iXML',b'<PROJECT>TEST_PRIVATE_XML</PROJECT>')+chunk(b'bext',b'TEST_PRIVATE_BWF'+b'\x00'*600)+chunk(b'JUNK',b'TEST_PRIVATE_PADDING'))
wave('review.wav',chunk(b'???X',b'TEST_PRIVATE_UNRECOGNIZED'))
def syn(n):return bytes((n>>21,(n>>14)&127,(n>>7)&127,n&127))
def frm(k,v):return k+syn(len(v))+b'\x00\x00'+v
frames=frm(b'PRIV',b'TEST_PRIVATE_ID\x00\x01')+frm(b'APIC',b'\x00image/jpeg\x00\x03\x00\xff\xd8\xff\xe1Exif\x00\x00TEST_PRIVATE_PIC\xff\xd9')+frm(b'USLT',b'\x03eng\x00TEST_PRIVATE_TEXT')
a=(d/'basic.mp3').read_bytes()
(d/'hidden.mp3').write_bytes(b'ID3\x04\x00\x00'+syn(len(frames))+frames+a)
payload=b'TEST_PRIVATE_APE'
item=u(len(payload))+u(0)+b'Label\x00'+payload
(d/'ape.mp3').write_bytes(a+item+b'APETAGEX'+u(2000)+u(len(item)+32)+u(1)+bytes(12))
(d/'review.mp3').write_bytes(a+b'\nTEST_PRIVATE_UNKNOWN')
(d/'review.flac').write_bytes((d/'basic.flac').read_bytes()+b'TEST_PRIVATE_TRAILER')
(d/'review.m4a').write_bytes((d/'basic.m4a').read_bytes()+b'\x00\x00\x00\x0cABCDtest')
for typ in ['flac','mp3','wav','m4a']:
    (d/('cut.'+typ)).write_bytes((d/('basic.'+typ)).read_bytes()[:-120])
(d/'invalid.mp3').write_bytes(b'Not an audio file')
(d/'empty.wav').write_bytes(b'')
