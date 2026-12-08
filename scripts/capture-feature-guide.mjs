/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import fs from 'node:fs';
import {chromium} from '@playwright/test';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:3000';
const script=JSON.parse(fs.readFileSync('docs/FEATURE_GUIDE_SCRIPT.json','utf8'));
const out='docs/feature-guide-screens';fs.mkdirSync(out,{recursive:true});
async function req(route,body,token){const r=await fetch(origin+'/api/v1'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error(route+': '+r.status);return r.json();}
const owner=await req('/auth/login',{email:'owner@kaapikudla.demo',password:'Demo@12345'});
const admin=await req('/auth/login',{email:'admin@uttara.demo',password:'Demo@12345'});
const convs=await req('/conversations',null,owner.token);
const verified=convs.find(c=>c.verified && c.language==='kn');
const orders=await req('/orders',null,owner.token), customers=await req('/customers',null,owner.token);
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await context.addInitScript(({owner,admin})=>{sessionStorage.setItem('ut_token',location.pathname.startsWith('/admin')?admin:owner);localStorage.setItem('ut_theme','light');},{owner:owner.token,admin:admin.token});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const sources=[];
for(const c of script.chapters){
 const target=`${out}/${c.id}.png`;
 if(c.id==='inbox'&&!verified){fs.copyFileSync('docs/delivery/inbox-kannada.png',target);sources.push({id:c.id,source:'approved existing verified-order screenshot',path:target});continue;}
 const route=c.route==='VERIFIED_INBOX'?'/app/inbox/'+verified.id:c.route;
 await context.clearCookies();await page.goto(origin+route,{waitUntil:'domcontentloaded'});
 if(c.id==='inbox')await page.locator('.message').first().waitFor({timeout:30000});else await page.locator('h1').first().waitFor({timeout:30000});
 await page.locator('.skeleton-grid').waitFor({state:'hidden',timeout:30000});await page.waitForTimeout(350);
 await page.screenshot({path:target});sources.push({id:c.id,route,path:target});console.log('Captured '+c.id);
 if(c.id==='orders'||c.id==='customers'){
   const detail=route+'/'+(c.id==='orders'?orders[0].id:customers[0].id);await page.goto(origin+detail);await page.locator('h1').first().waitFor({timeout:30000});await page.locator('.skeleton-grid').waitFor({state:'hidden',timeout:30000});await page.waitForTimeout(350);await page.screenshot({path:`${out}/${c.id}-detail.png`});
 }
 if(c.id==='dashboard'){
   await page.getByRole('button',{name:'Show as table',exact:true}).click();await page.locator('.chart-box table').waitFor();await page.screenshot({path:`${out}/dashboard-table.png`});
 }
}
await browser.close();fs.writeFileSync('docs/FEATURE_GUIDE_SOURCES.json',JSON.stringify({createdAt:new Date().toISOString(),sources,errors,notes:'Read-only navigation and demo login only; no shared data reset or commerce mutation.'},null,2)+'\n');if(errors.length)process.exitCode=1;
