# Public blog identity and local acceptance

## Scope and source of truth

Portfolio checkout: `/home/tpang/documents/websiteProfileV2` (React/Vite). Blog checkout: `/home/tpang/documents/self-blog` (SvelteKit). Portfolio's initial local change to `vite.config.ts` was preserved. Blog started clean. No commit, push, deploy, tunnel, article, database or backend changes were made.

Existing portfolio Graphify graph (167 nodes) was queried for Home/App/navigation/copy/skills; findings were checked against `src/App.tsx`, `src/data.ts`, `src/router.ts`, `src/styles.css` and `src/home.css`. The blog had no graph; targeted file searches were used. No graph rebuild was required. The query-generated timestamp was returned to its initial tracked value.

The homepage skin, not the old archive palette, is authoritative:

| Token | Dark | Light |
| --- | --- | --- |
| Background | #111a16 | #f2f2e9 |
| Surface | #1a2720 | #e6ebe2 |
| Text | #f1eee4 | #162b20 |
| Muted | #aebdb2 | #4d6455 |
| Border | #3b5043 | #b0c0b2 |
| Accent | #8ff0ad | #225e3b |
| Accent text | #10281b | #f5f6ee |

Headings: Space Grotesk. Body: DM Sans. Technical metadata: IBM Plex Mono. Fonts are self-hosted. Copied fonts, OFL licenses and personal favicon have byte-identical SHA-256 hashes to the portfolio originals. Container uses max 1328px, 56px desktop side gutters and 20px mobile gutters. Brand is the existing `ir/` typographic mark with uppercase developer/field-notes metadata; only the slash is accented. Public navigation includes a direct absolute portfolio backlink, Journal, About and a sun/moon theme control. Navigation wraps on mobile without a blocking drawer.

## Portfolio changes

- `src/data.ts`: `BLOG_URL` and exact requested final ID/EN copy.
- `src/App.tsx`: Blog navigation in the shared desktop/mobile map; compact two-column Blog section after About/Skills (including the existing AI Tools row) and Learning Notes, before Contact. Contact numbering now 04. Hero, horizontal gallery and project index order unchanged.
- `src/router.ts`: `#/#blog` recognized as a focusable homepage section, including arrival from a project detail.
- `src/home.css`: scoped responsive Blog section; existing button, focus and reveal/reduced-motion rules reused.
- `src/blog.test.tsx`: exact external URL, bilingual text, section order, menu and hash-route tests.

The Blog CTA is exactly one native `<a href="https://blog.d3sc.my.id/">`, not a router link and not an iframe. It navigates in the current tab. The navbar link remains internal `#/#blog`.

## Blog changes

- `frontend/src/routes/+layout.svelte`: chooses public versus legacy shell.
- `frontend/src/lib/LegacyShell.svelte`: unchanged original root-shell content extracted verbatim, preserving login/admin shell and its session/logout behavior.
- `frontend/src/lib/PublicShell.svelte`: public brand, navigation, skip link, light/dark control, local favicon, portfolio backlink and footer login entry.
- `frontend/src/lib/public.css`: exclusively `.public-blog`-scoped tokens, typography, containers, list, article, focus and responsive rules. Root backgrounds/color-scheme apply only when a public shell exists. Legacy `app.css` is unchanged.
- `frontend/src/lib/site.ts`: `PORTFOLIO_URL`, `BLOG_THEME_KEY`, private-path predicate and explicit UTC date formatting to avoid SSR/client locale drift.
- `frontend/src/app.html`: small pre-paint blog-theme restoration, defaults dark, catches blocked storage. Blog preference is independent of portfolio preference across separate origins.
- Public list: chronological text-led entries with real title/excerpt/date; original pagination/loading/error/retry/empty states retained. Actual PostSummary schema has no category or cover field, and there is no existing search/filter, so no fictional fields or controls were added.
- Article: existing permalink/load/Markdown sanitizer retained, 70ch reading column, generous line-height and paragraph spacing, headings/list/quote/image/table/code styles in both themes. Code/table scrolling is local, not page-wide. Native vertical scroll retained.
- About/error pages receive scoped public styling without changing copy.
- `frontend/static/fonts/*` plus licenses, `frontend/static/assets/logo-profile.png`: standalone assets, no runtime requests to portfolio for resources.
- `frontend/tests/public-design.test.ts`: five tests for configuration, private paths, pre-paint theme, dates, and rich sanitized Markdown.
- `scripts/public-design-qa.mjs`: repeatable production-build browser smoke using an explicitly labeled, read-only in-memory UI fixture. No write endpoints or database operations.

## Actual verification

- Portfolio `npm run typecheck`: exit 0.
- Portfolio `npm run build`: exit 0 (Vite 8.3.4).
- Portfolio focused existing routing/gallery/hero + new Blog tests: 15/15 pass, exit 0; new Blog tests 3/3 pass.
- Portfolio complete `npm test -- --maxWorkers=1`: 18 pass, 5 fail (23 total), exit 1. All five failures reproduce on a separate HEAD archive, not changed source: tests expect 10 projects but source has 12, old ordered list omits Vehigo/VC, MIA images expected 1 but 2 exist, rail expects 12 images but 20 exist. Initial baseline run had a worker-start timeout for positioning; rerunning that exact baseline file reproduced its two assertion failures. No projects/screenshots or old assertions were edited merely to get green tests.
- Blog `npm run check`: exit 0, zero errors/warnings.
- Blog `npm run build`: exit 0 including adapter-node completion (Vite 6.4.5). An earlier timed run reached bundle generation but timed out before adapter completion; the later full run succeeded.
- Blog `npm test -- --maxWorkers=1`: 15 pass, 1 fail (16 total), exit 1; new public-design tests 5/5 pass. Existing gateway foreign-origin-login test expects 403, gets 502. `src/hooks.server.ts` already has the origin-rejection block commented in HEAD; source, gateway tests and auth code are unchanged. This is a pre-existing security-relevant issue, not fixed within the public-design scope.
- No lint script exists in either frontend package. Prettier was run on new/changed implementation files; `git diff --check` passes. Owner formatting/content in portfolio data/config was not rewritten.
- Asset SHA-256 comparison: seven copied font/license/favicon files all match their portfolio source.

## Browser acceptance and evidence

`node scripts/public-design-qa.mjs` returned exit 0: PASS 360, PASS 768, PASS 1440, plus normal-motion/font/asset checks. Chromium 156.0.8078.4. 360px has Chromium touch/mobile emulation; not real iOS/WebKit.

Tested on production builds:
- Project detail → shared desktop/mobile Blog menu → focused Blog section; active navbar, menu closure and ID/EN CTA text.
- Exact `https://blog.d3sc.my.id/` href AND actual click request in each locale. Request is intentionally aborted by the test because the tunnel is not active; this is not a claim that the public blog loaded.
- Light/dark portfolio section screenshots, keyboard focus outline and no horizontal overflow.
- Blog list → article permalink → scroll to end → return to list; direct article rendering and rich Markdown.
- Blog light/dark toggle persisted across reload and navigation; visible keyboard focus and Enter activation.
- Long 500-character code line contained in a horizontally scrollable code block; internal scroll changes while document has no horizontal overflow.
- Lists, headings, blockquote, table, loaded image and links render in both themes.
- Pagination forward/back; empty list; controlled API error and Retry recovery; About → logo → home.
- Legacy Admin login shell remains outside public styling, with original computed body font. No credentials submitted or writes performed.
- Reduced motion removes intro animation; normal-motion context retains the brief entrance animation. All local fonts load; favicon/font URLs HTTP 200; actual dark background matches source token.
- No JavaScript page errors during journeys. Browser errors caused by the intentionally aborted external link and explicitly simulated API failure are test scenarios, not successful external-service tests.

Results: `docs/verification/public-design/results.json`. Screenshots: same directory, `portfolio-home-*`, `portfolio-blog-*`, `blog-home-*`, `blog-article-*`. Selected desktop Blog and mobile light article screenshots were visually inspected: no overlap or clipping, matching visual identity. `failure.json` retains an earlier test-harness failure (wrong expected login heading); the final results JSON is authoritative. Earlier focus check was corrected to establish keyboard modality before asserting `:focus-visible`.

Fixture disclosure: no running blog database/backend with published articles was available. The UI fixture is labeled “Read-only UI fixture. Not a real published article.” Its base QA title follows the repository QA script, and rich Markdown exercises the renderer test patterns. These screenshots prove frontend rendering/navigation with fixtures, not live article persistence, live auth, backend integration or current production contents. No original article or database was modified. Firefox, WebKit, real mobile devices and a full WCAG/screen-reader audit were not run.

## Public URL status (separate from local acceptance)

`curl -I --max-time 15 https://d3sc.my.id/`: HTTP 200.
`curl -I --max-time 15 https://blog.d3sc.my.id/`: curl exit 6, could not resolve host from this environment. No DNS/tunnel changes made.

## Preview / repeat

Portfolio:
```
cd /home/tpang/documents/websiteProfileV2
npm run build
npm run preview -- --host 127.0.0.1 --port 4184 --strictPort
```

Blog (with your existing backend available; do not point to an unrelated service):
```
cd /home/tpang/documents/self-blog/frontend
npm run build
HOST=127.0.0.1 PORT=5185 API_INTERNAL_URL=http://YOUR_BLOG_BACKEND/api/v1 npm start
```

Without a backend, the public page intentionally shows its controlled unavailable state. To repeat fixture-only UI verification instead, keep portfolio preview on 4184, leave 5185/5186 free, and run from blog root:
```
node scripts/public-design-qa.mjs
```
The script starts/stops its own built blog server and GET-only fixture service, reuses the existing portfolio Playwright installation, writes screenshots/results, and never connects to a database. Set `PORTFOLIO_ROOT` if that checkout is not the sibling `websiteProfileV2` folder.

## Future edits

- Portfolio blog destination: `src/data.ts`, `BLOG_URL`.
- Portfolio copy: `src/data.ts`, `copy.id` / `copy.en`, `blogDescription` / `blogCta`.
- Blog return destination: `frontend/src/lib/site.ts`, `PORTFOLIO_URL`.
- Public brand markup/favicon reference: `frontend/src/lib/PublicShell.svelte`; favicon binary: `frontend/static/assets/logo-profile.png`.
- Blog colors/fonts/spacing: `frontend/src/lib/public.css`; local font binaries/licenses: `frontend/static/fonts/`.
- Portfolio identity tokens/fonts: `src/home.css` and `src/styles.css`.
