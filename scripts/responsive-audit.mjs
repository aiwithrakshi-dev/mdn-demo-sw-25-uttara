/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:3000';
const output = path.resolve('docs/responsive-screenshots');
const resultFile = 'docs/responsive-results.json';
fs.mkdirSync(output, { recursive: true });
async function request(route, body, token) {
  const response = await fetch(origin + '/api/v1' + route, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) throw new Error(`${route}: ${response.status}`);
  return response.json();
}
const owner = await request('/auth/login', { email: 'owner@kaapikudla.demo', password: 'Demo@12345' });
const admin = await request('/auth/login', { email: 'admin@uttara.demo', password: 'Demo@12345' });
const orders = await request('/orders', null, owner.token);
const customers = await request('/customers', null, owner.token);
const conversations = await request('/conversations', null, owner.token);
const automations = await request('/automations', null, owner.token);
const selected = conversations.find(c => c.language === 'kn' && c.lane === 'resolved') || conversations[0];
const manifest = JSON.parse(fs.readFileSync('client/public/manus-routes.json', 'utf8'));
const routes = manifest.routes.map(r => ({ pattern: r.path, route: r.path.replace(':brandSlug', 'kaapi-kudla').replace(':conversationId', selected.id).replace(':token', 'invalid-demo-token').replace(':id', r.path.includes('customers') ? customers[0].id : r.path.includes('orders') ? orders[0].id : automations[0]?.id || 'sample') }));
const widths = (process.env.WIDTHS || '360,390,480,640,768,1024,1280,1440,1920').split(',').map(Number);
const only = process.env.ROUTES?.split(',');
const browser = await chromium.launch({ headless: true });
const results = process.env.RESUME && fs.existsSync(resultFile) ? JSON.parse(fs.readFileSync(resultFile, 'utf8')).results : [];
const started = new Date().toISOString();
const save = () => fs.writeFileSync(resultFile, JSON.stringify({ createdAt: started, origin, routePatterns: routes.length, widths: [...new Set(results.map(r => r.width))].sort((a,b) => a-b), themes: ['light', 'dark'], scope: 'Seeded demo; invalid invitation/reset token; reduced motion. Business-hours/handoff are existing generic settings fallbacks, not dedicated implementations.', results }, null, 2) + '\n');
async function runPair(width, theme) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    await context.addInitScript(({ ownerToken, adminToken, theme }) => {
      sessionStorage.setItem('ut_token', location.pathname.startsWith('/admin') ? adminToken : ownerToken);
      localStorage.setItem('ut_theme', theme);
      document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.toggle('dark', theme === 'dark'), { once: true });
    }, { ownerToken: owner.token, adminToken: admin.token, theme });
    const page = await context.newPage();
    let errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const { pattern, route } of routes) {
      if (only && !only.includes(pattern)) continue;
      if (process.env.RESUME && results.some(r => r.route === route && r.width === width && r.theme === theme && r.status === 'pass' && !r.overflow && !r.errors.length && !r.axe.length && !r.loadError)) continue;
      await context.clearCookies(); errors = [];
      let status = 'pass', axe = [], ready = false;
      try {
        const response = await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
        if (!response?.ok()) throw new Error('Page HTTP status: ' + response?.status());
        if (pattern.startsWith('/app/inbox')) await page.locator('.inbox-layout').waitFor({ timeout: 30000 });
        else await page.locator('h1').first().waitFor({ timeout: 30000 });
        await page.locator('.skeleton-grid').waitFor({ state: 'hidden', timeout: 30000 });
        await page.waitForTimeout(250);
        if (pattern.includes(':conversationId')) await page.locator('.message').first().waitFor({ timeout: 15000 });
        ready = true;
      } catch (error) { status = 'fail'; errors.push(error.message); }
      const geometry = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > innerWidth + 1;
        const offenders = overflow ? [...document.querySelectorAll('main *')].filter(el => {
          const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !el.closest('.lane-columns,.live-lanes,.data-table-wrap,.table-wrap,.table-scroll,.conversation-list');
        }).slice(0, 8).map(el => ({ tag: el.tagName, className: String(el.className), right: Math.round(el.getBoundingClientRect().right), text: el.textContent?.slice(0, 60) })) : [];
        return { overflow, offenders };
      });
      const loadError = await page.getByText("We couldn't load this view", { exact: true }).count();
      if ([360, 1440].includes(width)) {
        try { const a = await new AxeBuilder({ page }).analyze(); axe = a.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length, examples: v.nodes.slice(0, 2).map(n => n.html) })); }
        catch (error) { errors.push('axe: ' + error.message); }
      }
      const filename = (route === '/' ? 'landing' : route.slice(1).replaceAll('/', '-')) + `-${width}-${theme}.png`;
      await page.screenshot({ path: path.join(output, filename), fullPage: false });
      const item = { pattern, route, width, theme, status, ready, ...geometry, loadError, errors: [...errors], axe, axeChecked: [360, 1440].includes(width), screenshot: filename };
      const old = results.findIndex(r => r.route === route && r.width === width && r.theme === theme);
      if (old >= 0) results[old] = item; else results.push(item);
      save();
      console.log(`${width} ${theme} ${pattern}: ${status}${geometry.overflow ? ' OVERFLOW' : ''}${errors.length ? ' ERROR' : ''}${axe.length ? ' AXE' : ''}${loadError ? ' LOAD_ERROR' : ''}`);
    }
    await context.close();
}
const pairs = widths.flatMap(width => ['light','dark'].map(theme => ({width,theme})));
let cursor = 0;
await Promise.all(Array.from({length: 3}, async () => {
  while(cursor < pairs.length) { const pair = pairs[cursor++]; await runPair(pair.width, pair.theme); }
}));
await browser.close(); save();
const failures = results.filter(r => r.status !== 'pass' || r.errors.length || r.overflow || r.loadError || r.axe.length);
console.log(`${results.length} responsive cases; ${failures.length} failures.`);
if (failures.length) process.exitCode = 1;
