/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:3000';
const outputFile = path.resolve('docs/branding-ui-results.json');
const screenshotDir = path.resolve('docs/branding-ui-screenshots');
const widths = [360, 1440];
const themes = ['light', 'dark'];
const routes = [
  { name: 'landing', path: '/' },
  { name: 'login', path: '/login' },
  { name: 'privacy', path: '/privacy' },
  { name: 'publicchat', path: '/chat/kaapi-kudla' },
  { name: 'app', path: '/app' },
  { name: 'admin', path: '/admin' },
  { name: '404', path: '/branding-audit-missing-route' },
];
const attributionUrl = 'https://www.mydesignnexus.in/';

fs.mkdirSync(screenshotDir, { recursive: true });

async function waitForHealth() {
  for (let attempt = 0; attempt < 45; attempt += 1) {
    try {
      if ((await fetch(`${origin}/api/health`)).ok) return;
    } catch {
      // The managed dev server may still be starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Application did not become healthy at ${origin}`);
}

async function login(email) {
  const response = await fetch(`${origin}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify({ email, password: 'Demo@12345' }),
  });
  if (!response.ok) throw new Error(`Demo login failed for ${email} (${response.status})`);
  return response.json();
}

function emptyResult() {
  return {
    status: 'pass',
    errors: [],
    footer: { present: false, linkCount: 0, href: null, target: null, text: null },
    url: { expected: null, actual: null, normalFlow: false },
    overflow: false,
    touchTargets: { checked: 0, violations: [] },
    navClearance: { checked: 0, violations: [] },
    axe: [],
  };
}

await waitForHealth();
const owner = await login('owner@kaapikudla.demo');
const admin = await login('admin@uttara.demo');
const browser = await chromium.launch({ headless: true });
const results = [];
let guidePlayback = {
  status: 'pending',
  checked: false,
  duration: null,
  expectedDuration: 242.44,
  captionsTrack: false,
  chaptersTrack: false,
  chapterButtonsInitiallyDisabled: false,
  chapterButtonsEnabled: false,
  seek: null,
  errors: [],
};

try {
  const guideContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await guideContext.addInitScript(({ token }) => {
    sessionStorage.setItem('ut_token', token);
    localStorage.setItem('ut_theme', 'light');
  }, { token: owner.token });
  const guidePage = await guideContext.newPage();
  await guidePage.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await guidePage.locator('.review-chapter-list button').first().waitFor({ state: 'attached', timeout: 10000 });
  guidePlayback.chapterButtonsInitiallyDisabled = await guidePage.locator('.review-chapter-list button[disabled]').count() === 20;
  await guidePage.locator('.review-play').click();
  const video = guidePage.locator('.review-player video');
  await video.waitFor({ state: 'attached', timeout: 10000 });
  await guidePage.waitForFunction(() => {
    const element = document.querySelector('.review-player video');
    return element instanceof HTMLVideoElement && element.readyState >= 1;
  }, undefined, { timeout: 30000 });
  const metadata = await video.evaluate((element) => {
    const media = element;
    return {
      duration: media.duration,
      captionsTrack: Boolean(media.querySelector('track[kind="captions"]')),
      chaptersTrack: Boolean(media.querySelector('track[kind="chapters"]')),
      textTrackKinds: [...media.textTracks].map((track) => track.kind),
    };
  });
  guidePlayback = { ...guidePlayback, status: 'pass', checked: true, ...metadata, chapterButtonsEnabled: await guidePage.locator('.review-chapter-list button:not([disabled])').count() === 20 };
  const chapterButton = guidePage.locator('.review-chapter-list button').nth(1);
  await chapterButton.click();
  await guidePage.waitForTimeout(250);
  const seekTime = await video.evaluate((element) => {
    element.pause();
    return element.currentTime;
  });
  guidePlayback.seek = { requestedStart: 12.34, actual: seekTime, withinTwoSeconds: Math.abs(seekTime - 12.34) <= 2 };
  if (Math.abs(metadata.duration - 242.44) > 1) throw new Error(`Unexpected guide duration: ${metadata.duration}`);
  if (!metadata.captionsTrack || !metadata.chaptersTrack) throw new Error('Captions or chapter track is missing.');
  if (!guidePlayback.chapterButtonsEnabled || !guidePlayback.seek.withinTwoSeconds) throw new Error('Chapter buttons did not enable or seek correctly.');
  await guideContext.close();
} catch (error) {
  guidePlayback.status = 'fail';
  guidePlayback.checked = true;
  guidePlayback.errors.push(error instanceof Error ? error.message : String(error));
}

for (const width of widths) {
  for (const theme of themes) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    await context.addInitScript(({ ownerToken, adminToken, selectedTheme }) => {
      sessionStorage.setItem('ut_token', location.pathname.startsWith('/admin') ? adminToken : ownerToken);
      localStorage.setItem('ut_theme', selectedTheme);
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.classList.toggle('dark', selectedTheme === 'dark');
      }, { once: true });
    }, { ownerToken: owner.token, adminToken: admin.token, selectedTheme: theme });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    for (const route of routes) {
      const result = emptyResult();
      result.url.expected = route.path;
      await context.clearCookies();
      pageErrors.length = 0;
      try {
        const response = await page.goto(origin + route.path, { waitUntil: 'domcontentloaded', timeout: 30000 });
        if (!response?.ok()) throw new Error(`Page HTTP status: ${response?.status() ?? 'unknown'}`);
        await page.locator('h1').first().waitFor({ state: 'visible', timeout: 30000 });
        await page.locator('.skeleton-grid').waitFor({ state: 'hidden', timeout: 30000 });
        await page.waitForTimeout(200);
        result.url.actual = new URL(page.url()).pathname;
        result.url.normalFlow = result.url.actual === route.path;
        if (!result.url.normalFlow) throw new Error(`Unexpected route after navigation: ${result.url.actual}`);

        const checks = await page.evaluate((expectedAttributionUrl) => {
          const visible = (element) => {
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
          };
          const footer = document.querySelector('footer.site-attribution');
          const link = footer?.querySelector('a.site-attribution__link');
          const interactive = [...document.querySelectorAll('a, button, input, select, textarea, [role="button"]')]
            .filter((element) => visible(element))
            .filter((element) => !['checkbox', 'radio', 'range'].includes(element.getAttribute('type') || ''));
          const touchTargets = interactive.map((element) => {
            const rect = element.getBoundingClientRect();
            return { tag: element.tagName.toLowerCase(), text: (element.textContent || element.getAttribute('aria-label') || '').trim().slice(0, 80), width: Math.round(rect.width), height: Math.round(rect.height) };
          }).filter((target) => target.width < 44 || target.height < 44);
          const navLinks = [...document.querySelectorAll('header nav a, .marketing-header nav a')].filter(visible);
          const navClearance = navLinks.map((element) => {
            const rect = element.getBoundingClientRect();
            return { text: (element.textContent || '').trim().slice(0, 80), top: Math.round(rect.top), bottom: Math.round(rect.bottom), height: Math.round(rect.height) };
          }).filter((target) => target.top < -1 || target.bottom > innerHeight + 1 || target.height < 44);
          const scrollWidth = document.documentElement.scrollWidth;
          const footerRect = footer?.getBoundingClientRect();
          return {
            footer: { present: Boolean(footer), linkCount: footer?.querySelectorAll('a').length || 0, href: link?.getAttribute('href') || null, target: link?.getAttribute('target') || null, text: footer?.textContent?.trim() || null },
            overflow: scrollWidth > innerWidth + 1,
            touchTargets: { checked: interactive.length, violations: touchTargets.slice(0, 12) },
            navClearance: { checked: navLinks.length, violations: navClearance.slice(0, 12) },
            footerWithinViewport: footerRect ? footerRect.right <= innerWidth + 1 && footerRect.left >= -1 : false,
            expectedAttributionUrl,
            attributionNormalFlow: footer ? !['fixed','absolute'].includes(getComputedStyle(footer).position) : false,
            attributionTouchSafe: link ? link.getBoundingClientRect().width >= 44 && link.getBoundingClientRect().height >= 44 : false,
          };
        }, attributionUrl);
        result.footer = { ...checks.footer, normalFlow: checks.attributionNormalFlow, touchSafe: checks.attributionTouchSafe };
        if (!checks.attributionNormalFlow || !checks.attributionTouchSafe) result.errors.push('New attribution flow or touch target failed.');
        result.overflow = checks.overflow || !checks.footerWithinViewport;
        result.touchTargets = checks.touchTargets;
        result.navClearance = checks.navClearance;
        if (!checks.footer.present || checks.footer.href !== attributionUrl || checks.footer.target !== '_blank') result.errors.push('Attribution footer or exact developer URL is missing.');
        if (checks.overflow) result.errors.push('Horizontal overflow detected.');
        if (!checks.footerWithinViewport) result.errors.push('Attribution footer extends beyond the viewport.');
        if (checks.touchTargets.violations.length) result.errors.push(`${checks.touchTargets.violations.length} interactive touch target(s) are below 44px.`);
        if (checks.navClearance.violations.length) result.errors.push(`${checks.navClearance.violations.length} navigation/attribution link(s) fail clearance or 44px height.`);

        const axeResult = await new AxeBuilder({ page }).analyze();
        result.axe = axeResult.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact)).map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          count: violation.nodes.length,
          examples: violation.nodes.slice(0, 2).map((node) => node.html),
        }));
        if (result.axe.length) result.errors.push(`${result.axe.length} serious/critical axe violation type(s).`);
      } catch (error) {
        result.status = 'fail';
        result.errors.push(error instanceof Error ? error.message : String(error));
      }
      result.errors.push(...pageErrors);
      result.brandingStatus = result.footer.present && result.footer.href === attributionUrl && result.footer.normalFlow && result.footer.touchSafe && !result.overflow && !result.axe.length && !pageErrors.length ? 'pass' : 'fail';
      if (result.errors.length) result.status = 'fail';
      result.screenshot = `${route.name}-${width}-${theme}.png`;
      await page.screenshot({ path: path.join(screenshotDir, result.screenshot), fullPage: false });
      results.push({ route: route.path, name: route.name, width, theme, ...result });
      console.log(`${width} ${theme} ${route.name}: ${result.status}${result.overflow ? ' OVERFLOW' : ''}${result.axe.length ? ' AXE' : ''}${result.errors.length ? ' ERROR' : ''}`);
    }
    await context.close();
  }
}

await browser.close();
const output = {
  createdAt: new Date().toISOString(),
  origin,
  scope: 'Branding/footer audit for landing, login, privacy, public chat, app, admin and 404 at 360px and 1440px in light and dark themes.',
  attributionUrl,
  guidePlayback,
  results,
  summary: {
    cases: results.length,
    brandingFailures: results.filter((result) => result.brandingStatus !== 'pass').length,
    failures: results.filter((result) => result.status !== 'pass').length,
    overflowCases: results.filter((result) => result.overflow).length,
    axeCases: results.filter((result) => result.axe.length).length,
    touchTargetCases: results.filter((result) => result.touchTargets.violations.length).length,
    navClearanceCases: results.filter((result) => result.navClearance.violations.length).length,
  },
};
fs.writeFileSync(outputFile, JSON.stringify(output, null, 2) + '\n');
console.log(`${results.length} branding cases; ${output.summary.failures} failures. Results saved to ${outputFile}`);
if (output.summary.failures) process.exitCode = 1;
