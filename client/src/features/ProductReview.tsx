/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Video, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FEATURE_GUIDE } from '@/lib/feature-guide';
import './product-review.css';

type GuideChapter = { title: string; start: number };
const guide = FEATURE_GUIDE as {
  duration: number;
  chapters: readonly GuideChapter[];
  transcript: string;
};

function formatTimestamp(seconds: number) {
  const rounded = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(rounded / 60);
  const remaining = String(rounded % 60).padStart(2, '0');
  return `${minutes}:${remaining}`;
}

export default function ProductReview() {
  const [loaded, setLoaded] = useState(false);
  const [metadataReady, setMetadataReady] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [error, setError] = useState(false);
  const player = useRef<HTMLVideoElement>(null);

  const durationLabel = useMemo(() => formatTimestamp(guide.duration), []);

  useEffect(() => {
    if (!loaded) return;
    player.current?.focus();
    void player.current?.play().catch(() => {
      // Native controls remain available if autoplay is blocked.
    });
  }, [loaded]);

  const handleTimeUpdate = () => {
    const currentTime = player.current?.currentTime ?? 0;
    const chapterIndex = guide.chapters.reduce(
      (selected, chapter, index) => (chapter.start <= currentTime ? index : selected),
      0,
    );
    setCurrentTime(currentTime);
    setActiveChapter(chapterIndex);
  };

  const seekToChapter = (start: number, index: number) => {
    const video = player.current;
    if (!video || !metadataReady) return;
    video.currentTime = start;
    setActiveChapter(index);
    video.focus();
    void video.play().catch(() => {
      // Seeking still works when a browser requires an explicit play action.
    });
  };

  return (
    <section className="marketing-section review-section" id="product-review" aria-labelledby="review-heading">
      <div className="marketing-container review-grid">
        <div className="review-copy">
          <span className="eyebrow"><Video size={16} aria-hidden="true" /> Full product guide</span>
          <h2 id="review-heading">See every working feature in context.</h2>
          <p className="review-description">
            A {durationLabel} narrated walkthrough of Uttara, following the real demo screens from authentication and onboarding through inbox, operations, analytics, administration and the documented limits.
          </p>
          <ul className="review-highlights">
            <li><span>20 chapters</span> Aligned product tour from landing to attribution</li>
            <li><span>Verified</span> Order answers grounded in stored sample facts</li>
            <li><span>Transparent</span> Human handoff, usage reasons and demo limits are called out</li>
          </ul>
          <p className="review-disclosure"><ShieldCheck size={16} aria-hidden="true" /> Real application screens, AI narration, captions and chapter navigation. No real messages or charges.</p>
          <Link className="story-link" to="/login">Explore the demo yourself <Play size={15} aria-hidden="true" /></Link>
        </div>
        <div className="review-media">
          <div className="review-player">
            {loaded ? (
              <video
                ref={player}
                controls
                playsInline
                preload="metadata"
                poster="/product-review-poster.webp"
                aria-label="Uttara full product guide and feature walkthrough"
                tabIndex={0}
                onLoadedMetadata={() => setMetadataReady(true)}
                onTimeUpdate={handleTimeUpdate}
                onError={() => setError(true)}
              >
                <source src="/product-review.mp4" type="video/mp4" />
                <track kind="captions" src="/product-review.vtt" srcLang="en" label="English captions" default />
                <track kind="chapters" src="/product-review-chapters.vtt" srcLang="en" label="Guide chapters" />
                Your browser does not support this video. <a href="/product-review.mp4">Download the full product guide</a>.
              </video>
            ) : (
              <button type="button" className="review-play" onClick={() => setLoaded(true)}>
                <img src="/product-review-poster.webp" alt="" loading="lazy" width="1280" height="720" />
                <span className="review-play-label"><span className="review-play-icon"><Play size={22} aria-hidden="true" /></span><span>Watch the full product guide<small>{durationLabel} · Narrated demo · English captions</small></span></span>
              </button>
            )}
          </div>
          {error && <p className="review-error" role="alert">The video could not load. <a href="/product-review.mp4">Download it instead</a>, or read the transcript below.</p>}
          <nav className="review-chapters" aria-label="Product guide chapters">
            <div className="review-chapters-heading">
              <h3>Jump to a chapter</h3>
              <span>{metadataReady ? `${formatTimestamp(currentTime)} / ${durationLabel}` : `${guide.chapters.length} chapters`}</span>
            </div>
            <ol className="review-chapter-list" tabIndex={0} aria-label="Scrollable product guide chapter list">
              {guide.chapters.map((chapter, index) => (
                <li key={`${chapter.title}-${chapter.start}`}>
                  <button
                    type="button"
                    className={index === activeChapter ? 'is-active' : undefined}
                    aria-current={index === activeChapter ? 'true' : undefined}
                    disabled={!metadataReady}
                    onClick={() => seekToChapter(chapter.start, index)}
                  >
                    <span className="review-chapter-time">{formatTimestamp(chapter.start)}</span>
                    <span>{chapter.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <details className="review-transcript">
            <summary>Read the aligned video transcript</summary>
            <p>{guide.transcript}</p>
          </details>
        </div>
      </div>
    </section>
  );
}
