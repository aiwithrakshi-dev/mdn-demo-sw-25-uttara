# Site attribution UI

The global attribution is implemented in `client/src/components/SiteAttribution.tsx` and mounted once from `client/src/App.tsx`, outside the route tree's error boundary. This keeps the credit present on landing, auth, legal, public chat, workspace, admin, Suspense loading, and render-error states.

The credit uses the centralized values exported by `SiteAttribution.tsx`:

- Copy: `Designed and developed by`
- Website label: `MyDesignNexus`
- Destination: `https://www.mydesignnexus.in/`

`client/src/styles/attribution.css` keeps the footer in normal document flow. It uses the existing warm semantic tokens, wraps safely at narrow widths, exposes a 44px keyboard-focusable link target, and adds bottom breathing room on mobile so the existing fixed mobile navigation does not cover the footer. No existing route or feature stylesheet was changed.
