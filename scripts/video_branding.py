# Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged.
"""Shared deterministic FFmpeg branding: separate footer band, no hidden UI controls."""
from pathlib import Path
import subprocess, json, textwrap
ROOT=Path(__file__).resolve().parents[1]
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
CREDIT='Designed and developed by https://www.mydesignnexus.in/'
def run(*args):
 subprocess.run(args,check=True,cwd=ROOT)
def duration(file):
 return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(file)],text=True))
def footer_filter(width,height):
 band=48 if width<1600 else 56
 f=max(16,round(width/80))
 # Text files avoid URL/drawtext escaping ambiguity.
 d=ROOT/'docs/branding-source';d.mkdir(exist_ok=True)
 (d/'watermark.txt').write_text('mydesignnexus\n');(d/'credit.txt').write_text(CREDIT+'\n')
 base=f'scale={width}:{height-band}:force_original_aspect_ratio=decrease,pad={width}:{height-band}:(ow-iw)/2:(oh-ih)/2:color=0xFAF8F5,pad={width}:{height}:0:0:color=0xFAF8F5,setsar=1'
 return base+f",drawtext=fontfile={FONT}:textfile={d}/credit.txt:fontcolor=0x5D6169:fontsize={f}:x=20:y=h-th-15,drawtext=fontfile={FONT}:textfile={d}/watermark.txt:fontcolor=0xB4235A:fontsize={f+4}:x=w-tw-20:y=h-th-13"
def stamp(source,target,width=1280,height=720):
 run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(source),'-vf',footer_filter(width,height),'-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-b:a','128k','-movflags','+faststart',str(target))
def timestamp(seconds):
 ms=round(seconds*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}.{ms%1000:03}'
def write_vtt(segments,path):
 lines=['WEBVTT','']
 for i,s in enumerate(segments,1):lines.extend([str(i),f"{timestamp(s['start'])} --> {timestamp(s['end'])} line:82% size:85%",textwrap.fill(s['text'],70),''])
 Path(path).write_text('\n'.join(lines)+'\n')
