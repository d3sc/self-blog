// Real backend + PostgreSQL acceptance in disposable containers only.
// Public checks never create accounts/articles or alter passwords.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../websiteProfileV2/',import.meta.url));
const { chromium }=createRequire(`${root}/package.json`)('@playwright/test');
const out=new URL('../docs/verification/auth-admin/',import.meta.url); await mkdir(out,{recursive:true});
const publicURL='https://blog.d3sc.my.id';
const localURL='http://127.0.0.1:5190';
const prefix='blog-auth-qa-'+randomBytes(5).toString('hex');
const names={db:prefix+'-db',backend:prefix+'-backend',frontend:prefix+'-frontend'};
const results={public:[],isolated:[],limitations:[],cleanup:false};
const password=randomBytes(24).toString('hex'), dbpass=randomBytes(24).toString('hex'), secret=randomBytes(32).toString('hex');
const username='qa_'+randomBytes(5).toString('hex');
const sensitive=[password,dbpass,secret];
const redact=s=>sensitive.reduce((s,v)=>s.split(v).join('[redacted]'),String(s));
function docker(args,input){ const r=spawnSync('docker',args,{encoding:'utf8',input,timeout:120000}); if(r.status!==0)throw new Error(redact('Docker operation failed: '+(r.stderr||r.error||'unknown error')));return r.stdout.trim(); }
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function ready(url){for(let i=0;i<80;i++){try{if((await fetch(url,{signal:AbortSignal.timeout(2000)})).ok)return;}catch{}await wait(500);}throw Error('Readiness deadline exceeded');}
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--renderer-process-limit=2']});
 // Actual public Cloudflare path, with no production test credentials available.
 if(!process.env.QA_SKIP_PUBLIC) for(const width of [360,1440]){
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===360,reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(20000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(publicURL+'/login');await page.getByLabel('Username',{exact:true}).waitFor();
  for(const theme of ['dark','light']){
   if(await page.evaluate(()=>document.documentElement.dataset.blogTheme)!==theme)await page.locator('.theme-toggle').click();
   await page.evaluate(()=>document.fonts.ready);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.screenshot({path:new URL(`public-login-${width}-${theme}.png`,out).pathname,fullPage:true,scale:'css'});
  }
  await page.getByLabel('Username',{exact:true}).fill('qa_invalid_'+randomBytes(6).toString('hex'));
  await page.getByLabel('Password',{exact:true}).fill(randomBytes(18).toString('hex'));
  const responsePromise=page.waitForResponse(r=>r.url()===publicURL+'/api/v1/auth/login'&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  const response=await responsePromise;assert.equal(response.status(),401);assert.equal((await response.json()).error.code,'invalid_credentials');
  await page.getByRole('alert').filter({hasText:'invalid credentials'}).waitFor();
  await page.getByLabel('Password',{exact:true}).fill('');
  await page.keyboard.press('Tab');await page.getByLabel('Username',{exact:true}).focus();
  assert.notEqual(await page.getByLabel('Username',{exact:true}).evaluate(e=>getComputedStyle(e).outlineStyle),'none');
  const foreign=await context.request.post(publicURL+'/api/v1/auth/login',{headers:{Origin:'https://attacker.invalid','Content-Type':'application/json'},data:{}});
  assert.equal(foreign.status(),403);assert.equal((await foreign.json()).error.code,'origin_rejected');
  const validation=await context.request.post(publicURL+'/api/v1/auth/login',{headers:{Origin:publicURL,'Content-Type':'application/json'},data:{}});
  assert.equal(validation.status(),400);assert.equal((await validation.json()).error.code,'validation_error');
  await page.goto(publicURL+'/admin');await page.waitForURL(publicURL+'/login');
  assert.equal(new URL(page.url()).protocol,'https:');assert.equal(new URL(page.url()).port,'');
  const posts=await (await context.request.get(publicURL+'/api/v1/posts?page=1&limit=10')).json();
  if(posts.items.length){await page.goto(publicURL+'/'+posts.items[0].slug);await page.locator('.blog-prose').waitFor();await page.screenshot({path:new URL(`public-article-${width}.png`,out).pathname,fullPage:true,scale:'css'});}
  else results.limitations.push(`Public article ${width}px not available: no published posts returned.`);
  assert.deepEqual(errors,[]);
  results.public.push({width,status:'passed',checks:['real browser form POST → 401 invalid_credentials (not origin_denied)','trusted-origin empty request → 400 validation_error','foreign origin → 403 origin_rejected','unauthenticated admin redirects to HTTPS public login without internal port','dark/light','keyboard focus','no horizontal overflow','no page errors'],successfulLogin:'not verified: no authorized production credentials supplied'});
  await context.close();console.log('PASS public',width);
 }
 // Fully separate PostgreSQL and Go service; production volume is never mounted.
 docker(['network','create',prefix]);
 docker(['volume','create',prefix+'-data']);
 docker(['run','-d','--name',names.db,'--network',prefix,'-e','POSTGRES_USER=qa','-e','POSTGRES_DB=qa','-e','POSTGRES_PASSWORD='+dbpass,'-v',prefix+'-data:/var/lib/postgresql/data','postgres:16-alpine']);
 for(let i=0;i<80;i++){const r=spawnSync('docker',['exec',names.db,'pg_isready','-h','127.0.0.1','-U','qa','-d','qa'],{stdio:'ignore',timeout:5000});if(r.status===0)break;await wait(500);}
 docker(['run','-d','--name',names.backend,'--network',prefix,'-e',`DATABASE_URL=postgres://qa:${dbpass}@${names.db}:5432/qa?sslmode=disable`,'-e','SESSION_SECRET='+secret,'-e','COOKIE_SECURE=false','-e',`TRUSTED_ORIGINS=${localURL}`,'-e','MIGRATIONS_PATH=file:///app/migrations','blog-cms-backend:before-origin-admin']);
 let helperOK=false;
 for(let i=0;i<60;i++){const r=spawnSync('docker',['exec',names.backend,'wget','-q','-O','-','http://127.0.0.1:8080/healthz'],{stdio:'ignore',timeout:5000});if(r.status===0){helperOK=true;break;}await wait(500);}assert(helperOK,'isolated backend readiness');
 docker(['exec','-i',names.backend,'/app/create-admin','--username',username],password+'\n'+password+'\n');
 docker(['run','-d','--name',names.frontend,'--network',prefix,'-p','127.0.0.1:5190:3000','-e','PORT=3000','-e','ORIGIN='+localURL,'-e',`TRUSTED_ORIGINS=${localURL}`,'-e',`API_INTERNAL_URL=http://${names.backend}:8080/api/v1`,'blog-cms-frontend:origin-admin-v1']);
 await ready(localURL+'/login');
 let postId;
 const content='# Isolated QA article\n\nThis article exists only in the disposable test database.\n\n## Reading layout\n\n- List item\n\n1. Ordered item\n\n> Quote\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n```sh\nprintf "'+'x'.repeat(500)+'"\n```\n\n![Existing local brand asset](/assets/logo-profile.png)';
 for(const width of [360,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===360,reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(20000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(localURL+'/login');await page.getByLabel('Username',{exact:true}).fill(username);await page.getByLabel('Password',{exact:true}).fill(password);
  const responsePromise=page.waitForResponse(r=>r.url()===localURL+'/api/v1/auth/login'&&r.request().method()==='POST');await page.getByRole('button',{name:'Sign in',exact:true}).click();assert.equal((await responsePromise).status(),200);
  await page.waitForURL(localURL+'/admin');await page.getByRole('heading',{name:'Your posts.'}).waitFor();
  await page.reload();await page.getByRole('heading',{name:'Your posts.'}).waitFor();assert.equal((await context.request.get(localURL+'/api/v1/auth/me')).status(),200);
  const cookies=await context.cookies();const csrf=cookies.find(c=>c.name==='blog_csrf')?.value;assert(csrf);
  const blocked=await context.request.post(localURL+'/api/v1/auth/logout',{headers:{Origin:localURL}});assert.equal(blocked.status(),403);assert.equal((await blocked.json()).error.code,'csrf_failed');
  if(!postId){const seed=await context.request.post(localURL+'/api/v1/admin/posts',{headers:{Origin:localURL,'X-CSRF-Token':csrf},data:{title:'Isolated QA article',slug:'isolated-qa-article',excerpt:'Disposable test data, not production content.',content,status:'published'}});assert.equal(seed.status(),201);postId=(await seed.json()).id;}
  const readback=await (await context.request.get(localURL+'/api/v1/admin/posts/'+postId)).json();assert.equal(readback.content,content);
  await page.reload();await page.locator('.admin-post-row').waitFor();
  for(const theme of ['dark','light']){
   if(await page.evaluate(()=>document.documentElement.dataset.blogTheme)!==theme)await page.locator('.theme-toggle').click();
   await page.evaluate(()=>document.fonts.ready);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.screenshot({path:new URL(`isolated-dashboard-${width}-${theme}.png`,out).pathname,fullPage:true,scale:'css'});
  }
  await page.getByRole('button',{name:/^draft$/i}).click();await page.getByText('No posts found.',{exact:true}).waitFor();await page.getByRole('button',{name:/^published$/i}).click();await page.locator('.admin-post-row').waitFor();
  await page.locator('.post-actions a').first().click();await page.getByRole('heading',{name:'Edit post',exact:true}).waitFor();assert.equal(await page.getByLabel('Title',{exact:true}).inputValue(),'Isolated QA article');
  await page.getByRole('link',{name:'New post',exact:true}).click();await page.getByRole('heading',{name:'New post',exact:true}).waitFor();await page.getByLabel('Title',{exact:true}).focus();await page.keyboard.press('Tab');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(localURL+'/isolated-qa-article');await page.locator('.blog-prose pre').waitFor();
  for(const theme of ['dark','light']){
   if(await page.evaluate(()=>document.documentElement.dataset.blogTheme)!==theme)await page.locator('.theme-toggle').click();
   await page.locator('.blog-prose img').evaluate(e=>e.decode());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(await page.locator('.blog-prose pre').evaluate(e=>e.scrollWidth>e.clientWidth&&getComputedStyle(e).overflowX==='auto'));
   await page.screenshot({path:new URL(`isolated-article-${width}-${theme}.png`,out).pathname,fullPage:true,scale:'css'});
  }
  await page.locator('.article-footer a').click();await page.waitForURL(localURL+'/');await page.goto(localURL+'/admin');await page.getByRole('heading',{name:'Your posts.'}).waitFor();
  const logoutPromise=page.waitForResponse(r=>r.url()===localURL+'/api/v1/auth/logout'&&r.request().method()==='POST');await page.getByRole('button',{name:'Log out',exact:true}).click();assert.equal((await logoutPromise).status(),204);await page.waitForURL(localURL+'/login');assert.equal((await context.request.get(localURL+'/api/v1/auth/me')).status(),401);
  await page.goto(localURL+'/admin');await page.waitForURL(localURL+'/login');assert.deepEqual(errors,[]);
  results.isolated.push({width,status:'passed',checks:['real browser login 200','dashboard redirect','authenticated refresh / me 200','CSRF missing rejected 403','article seed/readback in isolated DB only','dashboard filters','open existing editor and new editor without saves','both themes','article/code/image/table','native overflow containment','return to list','real browser logout 204','me 401 and admin denied after logout','no page errors'],data:'Disposable PostgreSQL/Go account and article only; no production identity or session used'});
  await context.close();console.log('PASS isolated',width);
 }
 results.browser=await browser.version();
}catch(e){results.error=redact(e.stack||e);results.backendDiagnostic=redact(spawnSync('docker',['logs','--tail','25',names.backend],{encoding:'utf8'}).stderr||'');process.exitCode=1;console.error(redact(e.message));}
finally{
 await browser?.close();
 for(const name of [names.frontend,names.backend,names.db])spawnSync('docker',['rm','-f',name],{stdio:'ignore',timeout:30000});
 spawnSync('docker',['volume','rm',prefix+'-data'],{stdio:'ignore',timeout:30000});spawnSync('docker',['network','rm',prefix],{stdio:'ignore',timeout:30000});
 const remaining=spawnSync('docker',['ps','-a','--filter','name='+prefix,'--format','{{.Names}}'],{encoding:'utf8'});
 results.cleanup=remaining.status===0&&!remaining.stdout.trim();
 await writeFile(new URL('results.json',out),JSON.stringify(results,null,2));
}
