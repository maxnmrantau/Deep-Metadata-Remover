"""Generate exactly 100 inputs, using only prior local fixtures."""
from pathlib import Path
import sys,shutil
d=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=False)
good=['basic.mp3','basic.wav','private.wav','basic.flac','basic.m4a','basic.ogg','basic.opus','art.jpg','art.png','art.webp','rotate.jpg','basic.mp4','basic.mov','doc.pdf']
bad=['review.mp3','review.wav','review.m4a','locked.pdf','signature.pdf','cut.flac','cut.wav','cut.mp3','broken-basic.mp4','broken-art.png','broken-basic.ogg']
for i in range(7):
 folder=out/str(i+1);folder.mkdir()
 for name in (good if i<6 else good[:4]+bad):
  shutil.copyfile(d/name,folder/name)
(folder/'extra.flac').write_bytes((d/'basic.flac').read_bytes()+bytes(25))
assert len(list(out.glob('*/*')))==100
