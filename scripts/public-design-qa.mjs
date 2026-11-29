// Read-only UI acceptance. In-memory fixtures only; no database or article writes.
// Requires the portfolio checkout's existing Playwright installation.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const portfolioRoot = process.env.PORTFOLIO_ROOT || fileURLToPath(new URL('../../websiteProfileV2/', import.meta.url));
const require = createRequire(`${portfolioRoot}/package.json`);
const { chromium } = require('@playwright/test');
const out = new URL('../docs/verification/public-design/', import.meta.url);
await mkdir(out, { recursive: true });
const post = { id: 'qa-ui-only', title: 'QA published', slug: 'qa-published', excerpt: 'Read-only UI fixture. Not a real published article.', status: 'published', createdAt: '2026-11-29T00:00:00Z', updatedAt: '2026-11-29T00:00:00Z', publishedAt: '2026-11-29T00:00:00Z', content: '# Heading\n\n**Strong** and [a link](https://d3sc.my.id/).\n\n## Subheading\n\n- Item\n- Second item\n\n1. First\n2. Second\n\n> Quote\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n```ts\nconst code = "' + 'x'.repeat(500) + '";\n```\n\n![UI fixture image](/assets/logo-profile.png)\n\nEnd of the read-only UI fixture.' };
let mode = 'normal';
const api = createServer((req, res) => {
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  res.setHeader('Content-Type', 'application/json');
  const u = new URL(req.url, 'http://127.0.0.1');
  if (u.pathname === '/api/v1/posts') {
    if (mode === 'error') { res.writeHead(503).end('{}'); return; }
    const page = Number(u.searchParams.get('page') || 1);
    res.end(JSON.stringify({ items: mode === 'empty' ? [] : [post], pagination: { page, limit: 10, total: mode === 'empty' ? 0 : 11, totalPages: mode === 'empty' ? 0 : 2 } }));
  } else if (u.pathname === '/api/v1/posts/qa-published') res.end(JSON.stringify(post));
  else { res.writeHead(404).end('{}'); }
});
await new Promise(resolve => api.listen(5186, '127.0.0.1', resolve));
const server = spawn(process.execPath, ['build'], { cwd: new URL('../frontend/', import.meta.url), env: { ...process.env, HOST: '127.0.0.1', PORT: '5185', ORIGIN: 'http://127.0.0.1:5185', API_INTERNAL_URL: 'http://127.0.0.1:5186/api/v1' }, stdio: ['ignore','pipe','pipe'] });
let serverLog = ''; server.stdout.on('data', d => serverLog += d); server.stderr.on('data', d => serverLog += d);
const results = []; let browser;
try {
  for (let i = 0; i < 30; i++) { try { if ((await fetch('http://127.0.0.1:5185/')).ok) break; } catch {} await new Promise(r=>setTimeout(r,300)); }
  browser = await chromium.launch({ headless: true, args: ['--disable-dev-shm-usage', '--no-sandbox', '--renderer-process-limit=2'] });
  for (const width of [360,768,1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', isMobile: width === 360, hasTouch: width === 360 });
    const page = await context.newPage(); page.setDefaultTimeout(20000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const overflow = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
    await page.goto('http://127.0.0.1:4184/#/projects/vps-manager');
    for (const locale of ['id','en']) {
      await page.evaluate(l=>localStorage.setItem('portfolio-locale',l),locale); await page.reload();
      if (await page.locator('.menu-toggle').isVisible()) await page.locator('.menu-toggle').click();
      await page.locator('.nav a[href="#/#blog"]').click();
      await page.waitForURL('**/#/#blog');
      const cta = page.locator('#blog a');
      await cta.waitFor({state:'visible'});
      assert.equal(await cta.getAttribute('href'),'https://blog.d3sc.my.id/');
      assert.equal(await cta.innerText(),locale==='id'?'Baca blog ↗':'Read the blog ↗');
      assert.equal(await page.locator('.nav a[href="#/#blog"]').getAttribute('aria-current'),'page');
      await overflow();
      await page.keyboard.press('Tab'); await cta.focus(); assert(await cta.evaluate(e=>e===document.activeElement));
      assert.notEqual(await cta.evaluate(e=>getComputedStyle(e).outlineStyle),'none');
      for (const theme of ['dark','light']) {
        await page.evaluate(t=>{document.documentElement.dataset.theme=t;localStorage.setItem('portfolio-theme',t)},theme);
        await page.locator('#blog').screenshot({path:new URL(`portfolio-blog-${width}-${locale}-${theme}.png`,out).pathname});
      }
      // Actually activate the external anchor, without assuming the unconfigured tunnel works.
      const request = page.waitForRequest('https://blog.d3sc.my.id/');
      await page.route('https://blog.d3sc.my.id/',r=>r.abort());
      await cta.click({noWaitAfter:true}); assert.equal((await request).url(),'https://blog.d3sc.my.id/');
      await page.goto('http://127.0.0.1:4184/#/projects/vps-manager');
    }
    await page.goto('http://127.0.0.1:4184/'); await page.evaluate(()=>document.fonts.ready); await page.locator('.hero-panel.is-active img').evaluate(e=>e.decode()); await page.screenshot({path:new URL(`portfolio-home-${width}.png`,out).pathname});
    await page.goto('http://127.0.0.1:5185/');
    await page.locator('.note-card').waitFor();
    assert.equal(await page.locator('.blog-brand').getAttribute('href'),'/');
    assert.equal(await page.locator('.blog-links a').filter({hasText:'Portfolio'}).getAttribute('href'),'https://d3sc.my.id/');
    for (const theme of ['dark','light']) {
      const current = await page.evaluate(()=>document.documentElement.dataset.blogTheme);
      if (current !== theme) await page.locator('.theme-toggle').click();
      await page.reload(); await page.locator('.note-card').waitFor(); await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.evaluate(()=>document.documentElement.dataset.blogTheme),theme);
      await overflow();
      await page.screenshot({path:new URL(`blog-home-${width}-${theme}.png`,out).pathname,fullPage:true,scale:'css'});
      await page.locator('.read-note').first().click(); await page.waitForURL('**/qa-published');
      await page.locator('.blog-prose pre').waitFor();
      for(const tag of ['h1','h2','ul','ol','blockquote','table','pre','code','img']) assert(await page.locator('.blog-prose '+tag).count()>0,tag);
      assert(await page.locator('.blog-prose img').evaluate(e=>e.complete&&e.naturalWidth>0));
      assert(await page.locator('.blog-prose pre').evaluate(e=>e.scrollWidth>e.clientWidth&&getComputedStyle(e).overflowX==='auto'));
      await page.locator('.blog-prose pre').evaluate(e=>e.scrollLeft=100); assert(await page.locator('.blog-prose pre').evaluate(e=>e.scrollLeft>0));
      await overflow();
      await page.screenshot({path:new URL(`blog-article-${width}-${theme}.png`,out).pathname,fullPage:true,scale:'css'});
      await page.locator('.article-footer a').scrollIntoViewIfNeeded(); await page.locator('.article-footer a').click(); await page.waitForURL('http://127.0.0.1:5185/');
    }
    await page.locator('.blog-pagination a').filter({hasText:'Older'}).click(); await page.waitForURL('**/?page=2');
    assert.match(await page.locator('.blog-pagination').innerText(),/Page 2 of 2/);
    await page.locator('.blog-pagination a').filter({hasText:'Newer'}).click(); await page.waitForURL('http://127.0.0.1:5185/?page=1');
    await page.goto('http://127.0.0.1:5185/about');
    await page.locator('.blog-brand').click(); await page.waitForURL('http://127.0.0.1:5185/');
    await page.locator('.theme-toggle').focus(); await page.keyboard.press('Enter');
    assert.notEqual(await page.locator('.theme-toggle').evaluate(e=>getComputedStyle(e).outlineStyle),'none');
    assert.equal(await page.locator('.journal-intro').evaluate(e=>getComputedStyle(e).animationName),'none');
    mode='empty'; await page.reload(); await page.getByText('No published posts yet.').waitFor();
    mode='error'; await page.reload(); await page.locator('[role="alert"]').waitFor(); mode='normal'; await page.getByRole('button',{name:'Retry'}).click(); await page.locator('.note-card').waitFor();
    await page.goto('http://127.0.0.1:5185/login'); assert.equal(await page.locator('.public-blog').count(),0); await page.getByRole('heading',{name:'Admin login'}).waitFor();
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).fontFamily),'ui-sans-serif, system-ui, sans-serif');
    assert.deepEqual(errors,[]);
    results.push({width,status:'passed',checks:['portfolio detail → Blog in ID/EN','exact external href + click request','active nav','focus outline','light/dark screenshots','blog list → article → end → list','theme persisted on reload','native code scrolling','no horizontal overflow','pagination','logo/home','portfolio backlink','empty/error/retry','legacy login shell','reduced motion','no page errors'],data:'Explicit in-memory UI fixture, no live article/database touched'});
    await context.close(); console.log('PASS',width);
  }
  const normal = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const normalPage = await normal.newPage();
  await normalPage.goto('http://127.0.0.1:5185/'); await normalPage.evaluate(()=>document.fonts.ready);
  assert.equal(await normalPage.locator('.journal-intro').evaluate(e=>getComputedStyle(e).animationName),'blog-enter');
  assert(await normalPage.evaluate(()=>document.fonts.check('16px "DM Sans"') && document.fonts.check('16px "Space Grotesk"') && document.fonts.check('12px "IBM Plex Mono"')));
  assert.equal(await normalPage.locator('.public-blog').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(17, 26, 22)');
  for(const path of ['/assets/logo-profile.png','/fonts/dm-sans-latin.woff2','/fonts/space-grotesk-latin.woff2','/fonts/ibm-plex-mono-400.woff2']) assert.equal((await normalPage.request.get('http://127.0.0.1:5185'+path)).status(),200);
  results.push({status:'passed',checks:['normal motion entrance enabled','all three local fonts loaded','actual homepage dark background matched','favicon and font assets HTTP 200']});
  await normal.close();
  await writeFile(new URL('results.json',out),JSON.stringify({browser:await browser.version(),results,serverLog},null,2));
} catch(e) { await writeFile(new URL('failure.json',out),JSON.stringify({message:e.message,stack:e.stack,results,serverLog},null,2)); throw e; }
finally { await browser?.close(); server.kill(); api.close(); }
