# Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged.
"""Render an honest real-interface guide with shared narration/visual chapter timing."""
import json,re,difflib,pathlib,sys,subprocess
from video_branding import ROOT,run,duration,footer_filter,write_vtt,timestamp
script=json.loads((ROOT/'docs/FEATURE_GUIDE_SCRIPT.json').read_text())
transcription_path=max((ROOT/'docs').glob('feature-guide-narration_transcription_*.json'),key=lambda p:p.stat().st_mtime)
t=json.loads(transcription_path.read_text());audio=ROOT/'docs/feature-guide-narration.wav';length=duration(audio)
def words(s):return re.findall(r'[a-z0-9]+',s.lower())
expected=[];ranges=[]
for c in script['chapters']:
 start=len(expected);expected.extend(words(c['text']));ranges.append((start,len(expected)))
observed=[];word_times=[]
for seg in t['segments']:
 tokens=words(seg['text'])
 for i,w in enumerate(tokens):
  observed.append(w);word_times.append({'time':seg['start']+(seg['end']-seg['start'])*i/max(1,len(tokens)),'segmentStart':seg['start'],'offset':i})
matcher=difflib.SequenceMatcher(None,expected,observed,autojunk=False)
matched={}
for block in matcher.get_matching_blocks():
 for i in range(block.size):matched[block.a+i]=block.b+i
coverage=len(matched)/len(expected)
assert coverage>=.90,f'Speech/script coverage too low: {coverage:.3f}'
boundaries=[];interpolated=[]
for c,(start,end) in zip(script['chapters'],ranges):
 hits=[i for i in range(start,min(start+10,end)) if i in matched];assert hits,'Unmatched chapter '+c['id']
 item=word_times[matched[hits[0]]]
 cut=item['segmentStart'] if item['offset']<=2 else item['time']
 if item['offset']>2:interpolated.append(c['id'])
 boundaries.append(cut)
boundaries[0]=0
assert all(b>a for a,b in zip(boundaries,boundaries[1:])),'Out-of-order audio chapters'
chapters=[];shots=[]
for i,c in enumerate(script['chapters']):
 start=boundaries[i];end=boundaries[i+1] if i+1<len(boundaries) else length
 assert end-start>2,'Unreadably short chapter '+c['id']
 chapter={**c,'start':round(start,3),'end':round(end,3),'image':f"docs/feature-guide-screens/{c['id']}.png"};chapters.append(chapter)
 secondary={'orders':('Open a record','orders-detail'),'customers':('Open a profile','customers-detail'),'dashboard':('Change the reporting','dashboard-table')}.get(c['id'])
 alt=next((s['start'] for s in t['segments'] if secondary and start<s['start']<end and s['text'].lower().startswith(secondary[0].lower())),None)
 if alt and (ROOT/f'docs/feature-guide-screens/{secondary[1]}.png').exists():
  shots.extend([{'id':c['id'],'start':start,'end':alt,'image':chapter['image']},{'id':c['id'],'start':alt,'end':end,'image':f'docs/feature-guide-screens/{secondary[1]}.png'}])
 else:shots.append({'id':c['id'],'start':start,'end':end,'image':chapter['image']})
manifest={'duration':length,'resolution':'1920x1080','voice':'Charon, en-IN; disclosed AI narration','source':'Real application screenshots; held for reading, not fabricated customer endorsement or fake click simulation.','watermark':'mydesignnexus','developerUrl':'https://www.mydesignnexus.in/','scriptTokenCoverage':round(coverage,4),'alignment':'Chapter cuts from measured speech segment timestamps. Any within-segment boundary is interpolated and explicitly listed.','withinSegmentInterpolations':interpolated,'chapters':chapters,'shots':shots,'frameTiming':'Cumulative boundaries rounded to 25fps frames; maximum cut quantization 20ms, no cumulative drift.','audio':str(audio.relative_to(ROOT)),'transcription':str(transcription_path.relative_to(ROOT))}
(ROOT/'docs/FEATURE_GUIDE_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n')
(ROOT/'docs/PRODUCT_REVIEW_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('Alignment:',len(chapters),'chapters;',round(coverage*100,2),'percent token coverage;',round(length,2),'seconds; interpolations:',interpolated,flush=True)
if '--alignment-only' in sys.argv:sys.exit(0)
out=ROOT/'client/public';tmp=ROOT/'docs/branding-source/guide';tmp.mkdir(parents=True,exist_ok=True)
files=[]
for i,s in enumerate(shots):
 source=ROOT/s['image'];assert source.exists(),str(source)
 target=tmp/f'shot-{i}.mp4';files.append(target)
 run('ffmpeg','-hide_banner','-loglevel','error','-y','-loop','1','-i',str(source),'-frames:v',str(round(s['end']*25)-round(s['start']*25)),'-vf',footer_filter(1920,1080),'-r','25','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-threads','2',str(target))
 print('Rendered',s['id'],flush=True)
concat=tmp/'concat.txt';concat.write_text(''.join(f"file '{p}'\n" for p in files))
run('ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(concat),'-i',str(audio),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(length),'-movflags','+faststart',str(out/'product-review.mp4'))
write_vtt(t['segments'],out/'product-review.vtt')
chapter_vtt=['WEBVTT','']
for c in chapters:chapter_vtt.extend([f"{timestamp(c['start'])} --> {timestamp(c['end'])}",c['title'],''])
(out/'product-review-chapters.vtt').write_text('\n'.join(chapter_vtt)+'\n')
run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(out/'product-review.mp4'),'-frames:v','1',str(out/'product-review-poster.webp'))
client_data={'duration':length,'chapters':[{'title':c['title'],'start':c['start']} for c in chapters],'transcript':' '.join(c['text'] for c in chapters)}
(ROOT/'client/src/lib/feature-guide.ts').write_text('export const FEATURE_GUIDE = '+json.dumps(client_data,ensure_ascii=False,indent=2)+' as const;\n')
print('Complete:',out/'product-review.mp4',flush=True)
