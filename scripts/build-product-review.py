# Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged.
"""Assemble approved real UI evidence with narration, not fabricated UI/testimonials."""
import json, subprocess, pathlib, textwrap
ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/delivery'
from video_branding import footer_filter
TMP = ROOT / 'docs/product-review-source'
TMP.mkdir(exist_ok=True)
transcription = json.loads((ROOT / 'docs/product-review-narration_transcription_20261204_045344.json').read_text())
def run(*args):
    subprocess.run(args, check=True, cwd=ROOT)
def timestamp(seconds):
    ms = round(seconds * 1000)
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}.{ms%1000:03}'
cues = ['WEBVTT', '']
for i, seg in enumerate(transcription['segments'], 1):
    cues.extend([str(i), f"{timestamp(seg['start'])} --> {timestamp(seg['end'])}", textwrap.fill(seg['text'], 64), ''])
(OUT / 'product-review-short.vtt').write_text('\n'.join(cues) + '\n')
# Cuts follow actual narration timestamps; static evidence is held for reading.
shots = [('dashboard', 0, 8.18), ('inbox-kannada', 8.18, 15.46), ('live', 15.46, 25.74), ('usage', 25.74, 36.62), ('dashboard', 36.62, 43.0)]
segments = []
for i, (image, start, end) in enumerate(shots):
    target = TMP / f'shot-{i}.mp4'
    run('ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-loop', '1', '-i', str(ROOT / f'docs/delivery/{image}.png'), '-frames:v', str(round(end*25)-round(start*25)), '-vf', footer_filter(1280,720), '-r', '25', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', '-threads', '2', str(target))
    segments.append(target)
concat = TMP / 'concat.txt'
concat.write_text(''.join(f"file '{p}'\n" for p in segments))
run('ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(concat), '-i', str(ROOT / 'docs/product-review-narration.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-t', '43', '-movflags', '+faststart', str(OUT / 'product-review-short.mp4'))
run('ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(OUT / 'product-review-short.mp4'), '-frames:v', '1', str(OUT / 'product-review-short-poster.webp'))
manifest = {'duration': 43, 'resolution': '1280x720', 'source': 'Approved real demo screenshots, held for reading; not a customer testimonial or screen-action recording.', 'narration': 'AI studio voice Charon, en-IN; no music', 'shots': [{'source': f'docs/delivery/{image}.png', 'start': start, 'end': end} for image, start, end in shots], 'captions': 'English WebVTT aligned to transcription timestamps', 'limits': 'Simulated data and channels; unfinished commerce automation disclosed in narration and transcript.'}
(ROOT / 'docs/SHORT_PRODUCT_REVIEW_MANIFEST.json').write_text(json.dumps(manifest, indent=2) + '\n')
print('Product review complete:', OUT / 'product-review-short.mp4', flush=True)
