/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
export const SITE_ATTRIBUTION_NAME = 'MyDesignNexus';
export const SITE_ATTRIBUTION_URL = 'https://www.mydesignnexus.in/';
export const SITE_ATTRIBUTION_TEXT = 'Designed and developed by';

export default function SiteAttribution() {
  return (
    <footer className="site-attribution" aria-label="Site attribution">
      <p>
        <span>{SITE_ATTRIBUTION_TEXT} </span>
        <a
          className="site-attribution__link"
          href={SITE_ATTRIBUTION_URL}
          title={SITE_ATTRIBUTION_NAME}
          target="_blank"
          rel="noreferrer"
        >
          {SITE_ATTRIBUTION_URL}
        </a>
      </p>
    </footer>
  );
}
