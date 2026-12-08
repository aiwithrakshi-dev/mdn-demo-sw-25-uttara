/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {chromium} from '@playwright/test';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:3000';
const dir=path.resolve('docs/delivery');fs.mkdirSync(dir,{recursive:true});
async function req(route,body,token){const r=await fetch(origin+'/api/v1'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw new Error(route+' '+r.status+' '+JSON.stringify(data));return data;}
for(let attempt=0;attempt<45;attempt++){try{if((await fetch(origin+'/api/health')).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,1000));}
const owner=await req('/auth/login',{email:'owner@kaapikudla.demo',password:'Demo@12345'});
const verified=await req('/public/kaapi-kudla/chat',{message:'ನನ್ನ ಆರ್ಡರ್ ಎಲ್ಲಿದೆ #KK10206 560002',customerId:'org-kaapi-kudla-customer-2',language:'kn',visitorToken:crypto.randomUUID()});
if(!verified.verified||!verified.order)throw new Error('Verified order scenario must actually succeed before capturing evidence');
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await context.addInitScript(token=>{sessionStorage.setItem('ut_token',token);localStorage.setItem('ut_theme','light');},owner.token);
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
for(const [name,route]of [['landing','/'],['dashboard','/app'],['inbox-kannada','/app/inbox/'+verified.conversationId],['live','/app/live'],['usage','/app/usage'],['design-system','/app/design-system']]){await page.goto(origin+route,{waitUntil:'domcontentloaded'});if(name==='inbox-kannada')await page.getByText('Customer identity verified',{exact:true}).waitFor({timeout:30000});else await page.locator('h1').first().waitFor({timeout:30000});await page.locator('.skeleton-grid').waitFor({state:'hidden',timeout:30000});await page.waitForTimeout(500);await page.screenshot({path:path.join(dir,name+'.png'),fullPage:false});console.log('Captured '+name);}
await context.close();
async function record(name,route,action){const ctx=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:path.join(dir,'raw'),size:{width:1440,height:900}}});await ctx.addInitScript(token=>{sessionStorage.setItem('ut_token',token);localStorage.setItem('ut_theme','light');Object.defineProperty(navigator,'deviceMemory',{value:8,configurable:true});},owner.token);const p=await ctx.newPage();await p.goto(origin+route,{waitUntil:'domcontentloaded'});await p.waitForTimeout(2200);await action(p);await p.waitForTimeout(1400);const video=p.video();await ctx.close();fs.renameSync(await video.path(),path.join(dir,name+'.webm'));console.log('Recorded '+name);}
await record('landing-scroll','/',async p=>{for(let i=0;i<7;i++){await p.mouse.wheel(0,520);await p.waitForTimeout(900);}await p.mouse.wheel(0,-3600);await p.waitForTimeout(1500);});
await record('live-resolution','/app/live',async p=>{const button=p.getByRole('button',{name:/^Resolve /}).first();await button.waitFor();await button.scrollIntoViewIfNeeded();await p.waitForTimeout(700);await button.click();await p.waitForTimeout(2000);});
await browser.close();fs.writeFileSync(path.join(dir,'capture.json'),JSON.stringify({createdAt:new Date().toISOString(),conversationId:verified.conversationId,errors,notes:['Landing recording shows the implemented scroll experience, not the complete specified parcel-rescue choreography.','Live recording uses the manual Resolve control; this is not proof of an AI-only billable resolution.']},null,2)+'\n');
if(errors.length)process.exitCode=1;
