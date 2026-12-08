# Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged.
"""Brand approved recordings, remove loading, and retain real actions in spoken order."""
import json,sys
from pathlib import Path
from video_branding import ROOT,run,duration,footer_filter,write_vtt
ORIGINAL=Path('/home/ubuntu/uttara-media-originals')
TMP=ROOT/'docs/branding-source/recordings';TMP.mkdir(parents=True,exist_ok=True)
plans={
 'live-resolution':[
  {'start':0,'end':2.88,'sourceStart':4.8,'still':True,'meaning':'Loaded four-lane board while status grouping is explained'},
  {'start':2.88,'end':6.26,'sourceStart':4.8,'sourceEnd':8.12,'meaning':'Original uninterrupted human Resolve click, card change and confirmation toast'},
  {'start':6.26,'end':10.56,'sourceStart':8.0,'still':True,'meaning':'Actual completed result held while human/non-billable distinction is explained'}],
 'landing-scroll':[
  {'start':0,'end':2.3,'sourceStart':1,'still':True,'meaning':'Actual loaded hero while Uttara is introduced'},
  {'start':2.3,'end':6.3,'sourceStart':3,'sourceEnd':5,'meaning':'Original scroll into Ask, Answer, Rescue, Resolve cards, final frame held for reading'},
  {'start':6.3,'end':9.16,'sourceStart':7,'sourceEnd':8,'meaning':'Original read-only sample Live board, final frame held for inspection'},
  {'start':9.16,'end':14.04,'sourceStart':11,'sourceEnd':12.3,'meaning':'Return to actual hero while limits of the demo presentation are stated'}]
}
manifest={'credit':'Designed and developed by https://www.mydesignnexus.in/','watermark':'mydesignnexus','method':'Real recorded pixels only. Loading removed; start/result frames held. No UI action simulated and no database write repeated. Cumulative 25fps boundaries avoid drift.','recordings':{}}
for name,shots in plans.items():
 source=ORIGINAL/f'{name}.webm';audio=ROOT/f'docs/{name}-narration.wav';transcript=max((ROOT/'docs').glob(f'{name}-narration_transcription_*.json'),key=lambda p:p.stat().st_mtime)
 segments=json.loads(transcript.read_text())['segments'];length=duration(audio);shots[-1]['end']=length;files=[]
 for i,s in enumerate(shots):
  target=TMP/f'{name}-{i}.mp4';files.append(target);frames=round(s['end']*25)-round(s['start']*25)
  if s.get('still'):
   image=TMP/f'{name}-{i}.png';run('ffmpeg','-v','error','-y','-ss',str(s['sourceStart']),'-i',str(source),'-frames:v','1',str(image))
   inp=['-loop','1','-i',str(image)];filt=footer_filter(1440,900)
  else:
   inp=['-ss',str(s['sourceStart']),'-t',str(s['sourceEnd']-s['sourceStart']),'-i',str(source)];filt=footer_filter(1440,900)+f",tpad=stop_mode=clone:stop_duration={length}"
  run('ffmpeg','-v','error','-y',*inp,'-an','-vf',filt,'-r','25','-frames:v',str(frames),'-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-threads','2',str(target))
 concat=TMP/f'{name}.txt';concat.write_text(''.join(f"file '{p}'\n" for p in files));out=ROOT/f'docs/delivery/{name}.webm'
 run('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(concat),'-i',str(audio),'-map','0:v','-map','1:a','-c:v','libvpx-vp9','-deadline','good','-cpu-used','4','-crf','32','-b:v','0','-threads','2','-c:a','libopus','-b:a','128k','-t',str(length),str(out))
 write_vtt(segments,ROOT/f'docs/delivery/{name}.vtt')
 manifest['recordings'][name]={'duration':length,'resolution':'1440x900','codecs':'VP9/Opus','shots':shots,'narration':str(audio.relative_to(ROOT)),'captionSegments':segments,'withinSentenceVisualCut':'Landing cards-to-board cut at 6.30s is an editorial word-level estimate inside measured 2.30–9.16s sentence; source path and spoken feature order are preserved.' if name=='landing-scroll' else 'Every cut follows measured sentence boundaries; actual action runs at original speed.'}
 print('Branded narrated recording:',out,flush=True)
(ROOT/'docs/RECORDING_ALIGNMENT_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n')
