# MyDesignNexus video branding and audio/visual alignment

## Delivered media

| Video | Duration | Picture/audio | Purpose |
|---|---:|---|---|
| `client/public/product-review.mp4` | 242.440 seconds | 1920 × 1080 H.264 / AAC | Full 20-chapter feature guide immediately after the landing hero |
| `docs/delivery/product-review-short.mp4` | 43.040 seconds | 1280 × 720 H.264 / AAC | Existing short review, branded without changing its original narration path |
| `docs/delivery/landing-scroll.webm` | 14.048 seconds | 1440 × 900 VP9 / Opus | Actual hero → Ask/Answer/Rescue/Resolve → sample Live board → hero recording, with explanatory narration |
| `docs/delivery/live-resolution.webm` | 10.568 seconds | 1440 × 900 VP9 / Opus | Actual human Resolve action and result, with an explicit non-AI-only resolution explanation |

Every final video burns `mydesignnexus` and `Designed and developed by https://www.mydesignnexus.in/` into a separate warm footer band for its entire duration. Original screen aspect ratios are preserved; branding does not cover buttons or confirmation toasts. Unbranded original recordings are private inputs outside the project, not delivery files. Temporary render chunks are excluded from the repository.

## Full-guide alignment

The canonical script is `FEATURE_GUIDE_SCRIPT.json`. Its 20 chapters follow the actual interface: landing and attribution, authentication, onboarding, dashboard, verified inbox, Live, orders, returns, customers, knowledge, agent configuration, public chat, automation configuration, analytics, usage, activity, settings, design system, platform administration, and demo limits.

Speech was generated as one ordered narration, then transcribed. `FEATURE_GUIDE_MANIFEST.json` maps chapter narration, real screen sources, and timestamps. All 20 chapter boundaries matched measured speech segment starts; **none required a within-segment chapter interpolation**. Normalized token sequence alignment matches **98.06%** of the canonical script, with natural transcription differences rather than a claim of word-perfect automatic recognition. The complete source narration is embedded in the final file.

There are **23 real-screen shots**, including the dashboard table, an actual order detail and an actual customer profile at the sentences that discuss those views. Screens are deliberately held for reading: this is a feature guide, not a fabricated recording of clicks. The verified Kannada inbox uses previously approved real demo evidence, explicitly identified in `FEATURE_GUIDE_SOURCES.json`; other screens were captured through read-only navigation. No reset or commerce mutation was performed for this guide.

Cumulative boundaries are rounded to 25-fps frame counts rather than independently rounding shot durations. Inspection of every rendered shot confirms **6,061 frames** and **maximum cumulative cut error of 0.020 seconds**, with no accumulated drift. English captions contain **58 measured cues**; the native chapter track contains **20 cues**. The frontend chapter controls and transcript use the same generated data.

## Short recording alignment

The Live recording removes the original loading interval. It holds the actually loaded board from source 4.80 seconds during the first sentence (output 0–2.88s), then retains the original uninterrupted source 4.80–8.12s action sequence during “Here, a team member marks a conversation resolved” (output 2.88–6.26s). The actual card change and “Conversation marked resolved” confirmation remain visible. The resulting frame is held during “That is human handling, not an AI-only billable resolution” (output 6.26s to the end). The action is not simulated, accelerated, or repeated against the shared database.

The landing recording follows the spoken path: loaded hero, actual scroll to the four story cards, actual read-only sample board, then return to the hero for the demo-limit statement. The cards-to-board editorial cut at **6.30s** is a word-level estimate inside the measured 2.30–9.16s sentence, not a claimed forced-aligned word timestamp. Sentence boundaries and source ranges are recorded in `RECORDING_ALIGNMENT_MANIFEST.json`.

## Audio integrity and visual checks

`MEDIA_VERIFICATION.json` records ffprobe dimensions, codecs, duration and audio presence for all four final videos. Decoded final audio was compared sample-for-sample with its canonical source at 16-kHz mono. Correlation ranges from **0.999824 to 0.999949**; the largest decoded length difference is **0.0347s** of codec tail, not missing narration. MP4 audio and video start at zero. WebM Opus reports normal −7ms codec pre-roll; decoded narration matches without a timeline offset.

The real-screen source contact sheet and representative final branded frames were inspected, including the loaded board, completed Resolve result and toast, landing sample board, and full-guide poster. Source-time ranges and frame holds preserve action-before-result order. This is a timestamp, decoded-audio and sequential-frame verification, not a claim of a human real-time listening session or perceived-speed audit of every frame.

## Honest product scope

The narration clearly separates working demo views from configuration-only or incomplete production behavior. Simulated connections send no real messages; usage is an estimate and charges nothing. Returns automation, full knowledge translation/history/suggestions, complete commerce intents and production event workflows remain unfinished. Business-hours and handoff settings have generic fallbacks. The current update is attribution and media work, **not completion of the original production specification**; see `OUTSTANDING.md` and the still-open acceptance checklist.

## Source and site credits

The linked normal-flow `SiteAttribution` component is mounted outside routed content, covering public, authenticated, admin and error pages without overlaying application controls. Source headers are non-executable project-level credits and preserve third-party notices. Non-comment formats, including JSON and the lockfile, use `ATTRIBUTION_MANIFEST.json`; `package.json` also includes project-credit metadata. Dependencies and generated bundles are not relabeled as MyDesignNexus-authored code.

Final application checks and targeted branding/playback results are recorded in `BRANDING_VALIDATION.md` and `branding-ui-results.json`. Previous nine-width responsive evidence remains scoped historical evidence; it was not represented as a new 702-case pass for this update.
