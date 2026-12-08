# Full product guide and short review

The landing page includes a 242.44-second, 1920 × 1080 full feature guide immediately after the hero. Twenty ordered chapters explain existing demo modules and clearly disclose incomplete production behavior. Twenty-three approved real-interface screenshots, including actual order/customer detail views and the dashboard table, are held for reading. This is a narrated feature guide, not a customer testimonial or a fabricated recording of clicks.

The initial page shows a lazy WebP poster and keyboard-operable play button, without fetching the MP4 before activation. Playback supports native controls, inline mobile playback, 58 timed English caption cues and a 20-cue chapter track. Twenty chapter buttons enable after video metadata loads and seek to the measured narration boundary. A collapsible full transcript is readable without playback; errors offer download/transcript alternatives. Layout and chapter scrolling use responsive containment and existing tokens.

Every video includes `mydesignnexus` and `Designed and developed by https://www.mydesignnexus.in/` in a separate footer band, preserving the complete source aspect ratio and application controls.

## Current files

- `client/public/product-review.mp4`: full guide, H.264/AAC, fast-start, 7,014,508 bytes.
- `client/public/product-review.vtt`:58 measured English caption cues.
- `client/public/product-review-chapters.vtt`:20 measured chapters.
- `client/public/product-review-poster.webp`: actual branded landing preview.
- `client/src/lib/feature-guide.ts`: generated transcript, duration and chapter data.
- `scripts/build-feature-guide.py`: full-guide assembly from approved screens and measured narration.
- `docs/FEATURE_GUIDE_MANIFEST.json`: canonical chapter/shot timing and source mappings.
- `docs/delivery/product-review-short.mp4`: branded43.04-second previous review; its original audio/visual path is preserved.
- `scripts/build-product-review.py`: short-review builder; no longer overwrites the full landing guide.

## Verification

All 23 shot frame counts match cumulative25-fps boundaries, with at most20 ms cut quantization and no cumulative drift. The final embedded narration correlates0.999878 with the source waveform after decoding; both MP4 streams start at zero. Browser playback, metadata-gated chapters and seeking passed. See `VIDEO_ALIGNMENT_REPORT.md`, `GUIDE_TIMING_VERIFICATION.json`, `MEDIA_VERIFICATION.json`, and `branding-ui-results.json` for exact evidence and limits.

The original short-review evidence is historical. This update does not complete the original commerce automation, multilingual tooling, or full production-acceptance requirements.
