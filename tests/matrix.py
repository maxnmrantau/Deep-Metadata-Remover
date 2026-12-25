from pathlib import Path
import subprocess as sp,itertools,sys
d=Path(sys.argv[1]);d.mkdir(parents=True,exist_ok=False)
for rate,ch,typ,signal in itertools.product([8000,16000,44100,48000,96000],[1,2],['s16','s32'],['white','zero']):
 arg='anullsrc=d=0.45:r='+str(rate) if signal=='zero' else 'anoisesrc=d=0.45:r='+str(rate)+':seed=789'
 sp.run(['ffmpeg','-loglevel','error','-y','-f','lavfi','-i',arg,'-ac',str(ch),'-sample_fmt',typ,'-c:a','flac','-metadata','title=PRIVATE_TITLE',str(d/f'{rate}-{ch}-{typ}-{signal}.flac')],check=True)
