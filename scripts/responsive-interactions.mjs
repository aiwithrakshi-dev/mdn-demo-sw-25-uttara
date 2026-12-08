/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import fs from 'node:fs';
import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:3000';
const login = await fetch(origin+'/api/v1/auth/login', {method:'POST', headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'}, body:JSON.stringify({email:'owner@kaapikudla.demo',password:'Demo@12345'})}).then(r=>r.json());
const conversations = await fetch(origin+'/api/v1/conversations',{headers:{Authorization:'Bearer '+login.token}}).then(r=>r.json());
const c = conversations.find(c=>c.language==='kn' && c.lane==='resolved') || conversations[0];
const browser = await chromium.launch({headless:true});
const results=[];
const guide=JSON.parse(fs.readFileSync('docs/FEATURE_GUIDE_MANIFEST.json','utf8'));
const captionCount=JSON.parse(fs.readFileSync(guide.transcription,'utf8')).segments.length;
const assert=(condition,message)=>{if(!condition)throw new Error(message);};
for(const width of [360,768,1024,1440]) {
  for(const theme of ['light','dark']) {
    const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
    await context.addInitScript(({token,theme})=>{sessionStorage.setItem('ut_token',token);localStorage.setItem('ut_theme',theme);document.addEventListener('DOMContentLoaded',()=>document.documentElement.classList.toggle('dark',theme==='dark'),{once:true});},{token:login.token,theme});
    const page=await context.newPage();
    const check=async(name,fn)=>{try{await fn();results.push({width,theme,name,status:'pass'});console.log(width,theme,name,'pass');}catch(e){results.push({width,theme,name,status:'fail',error:e.message});console.log(width,theme,name,'FAIL',e.message);}};
    await check('review playback, captions, keyboard and lazy loading',async()=>{
      const requests=[];page.on('request',r=>{if(r.url().includes('product-review.mp4'))requests.push(r.url());});
      await page.goto(origin);await page.locator('#review-heading').waitFor();
      assert(await page.evaluate(()=>document.querySelector('.marketing-hero').nextElementSibling.id==='product-review'),'Review is not immediately after hero');
      const button=page.getByRole('button',{name:/Watch the product review/});await button.scrollIntoViewIfNeeded();await page.waitForTimeout(250);
      assert(requests.length===0,'Video fetched before activation');
      await page.locator('#product-review').screenshot({path:`docs/responsive-screenshots/review-${width}-${theme}.png`});
      const posterAxe=await new AxeBuilder({page}).include('#product-review').analyze();assert(!posterAxe.violations.some(v=>['serious','critical'].includes(v.impact)),'Poster button accessibility findings: '+posterAxe.violations.map(v=>v.id).join(','));
      await button.focus();await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.querySelector('video')?.currentTime>0,{},{timeout:15000});
      const video=await page.locator('video').evaluate(v=>({duration:v.duration,controls:v.controls,inline:v.playsInline,focused:document.activeElement===v,width:v.videoWidth,height:v.videoHeight,tracks:v.textTracks.length,muted:v.muted}));
      assert(Math.abs(video.duration-guide.duration)<0.2 && video.controls && video.inline && video.focused && !video.muted,'Playback/control/focus/narration check failed: '+JSON.stringify(video));
      await page.waitForFunction(()=>document.querySelector('video track')?.readyState===2,{},{timeout:15000});
      assert(await page.locator('video').evaluate(v=>v.textTracks[0]?.cues?.length)===captionCount,'Caption cue count');
      await page.locator('video').evaluate(v=>v.pause());
      const a=await new AxeBuilder({page}).include('#product-review').analyze();assert(!a.violations.some(v=>['serious','critical'].includes(v.impact)),'Player accessibility findings: '+a.violations.map(v=>v.id).join(','));
      await page.getByText('Read the video transcript',{exact:true}).focus();await page.keyboard.press('Enter');assert(await page.locator('.review-transcript').evaluate(d=>d.open),'Transcript keyboard toggle failed');
      assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'Video/transcript viewport overflow');
    });
    await check('dashboard table scroll containment',async()=>{
      await page.goto(origin+'/app');await page.getByRole('button',{name:'Show as table',exact:true}).waitFor();await page.getByRole('button',{name:'Show as table',exact:true}).click();await page.locator('.chart-box table').waitFor();
      assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'Table widens viewport');
      await page.locator('.chart-box').screenshot({path:`docs/responsive-screenshots/dashboard-table-${width}-${theme}.png`});
    });
    if(width<=900)await check('mobile navigation opening and Escape',async()=>{
      await page.getByRole('button',{name:'Open navigation',exact:true}).click();await page.locator('.sidebar.mobile-open').waitFor();
      assert(await page.locator('.sidebar').evaluate(el=>el.getBoundingClientRect().right<=innerWidth),'Navigation outside viewport');
      await page.keyboard.press('Escape');assert(await page.locator('.sidebar.mobile-open').count()===0,'Escape did not close navigation');
    });
    await check('inbox customer drawer and composer wrapping',async()=>{
      await page.goto(origin+'/app/inbox/'+c.id);await page.locator('.message').first().waitFor();
      const button=page.getByRole('button',{name:'Show customer context',exact:true});await button.click();
      const drawer=page.locator('.context-pane');await drawer.waitFor();
      const r=await drawer.boundingBox();assert(r && r.x>=-1 && r.x+r.width<=width+1,'Drawer outside viewport');
      assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'Drawer creates viewport overflow');
      await drawer.screenshot({path:`docs/responsive-screenshots/inbox-context-${width}-${theme}.png`});
      if(width<=1200) await page.getByRole('button',{name:'Close customer context',exact:true}).click();
    });
    await context.close();
  }
}
for(const theme of ['light','dark']) {
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(({token,theme})=>{sessionStorage.setItem('ut_token',token);localStorage.setItem('ut_theme',theme);},{token:login.token,theme});
  const page=await context.newPage();
  try {
    await page.goto(origin+'/app/live');await page.locator('.lane-card').first().waitFor();
    const baseline=await page.locator('.lane-card').first().evaluate(el=>getComputedStyle(el).minHeight);
    await page.goto(origin);await page.getByRole('button',{name:/Try the live demo/}).click();await page.waitForURL('**/app');
    await page.getByRole('link',{name:'Live board',exact:true}).click();await page.locator('.lane-card').first().waitFor();
    const after=await page.locator('.lane-card').first().evaluate(el=>getComputedStyle(el).minHeight);
    assert(baseline===after,'Landing CSS leaked into Live cards: '+baseline+' versus '+after);
    assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'SPA navigation causes overflow');
    results.push({width:1440,theme,name:'landing-to-Live SPA style isolation',status:'pass'});
  } catch(e) {results.push({width:1440,theme,name:'landing-to-Live SPA style isolation',status:'fail',error:e.message});}
  await context.close();
}
await browser.close();fs.writeFileSync('docs/responsive-interactions.json',JSON.stringify({createdAt:new Date().toISOString(),results},null,2)+'\n');
console.log(results.length+' targeted checks; '+results.filter(r=>r.status==='fail').length+' failures');if(results.some(r=>r.status==='fail'))process.exitCode=1;
