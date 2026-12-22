# Changelog

## 2026-12-22

### Pandalytics: CLS windows, browser names, value bounds

- **CLS** is now the worst session window (1s gap, 5s cap), as Core Web Vitals defines it, not the sum of every layout shift. Long pages report lower values from this change and are not comparable with earlier ones.
- **iOS and other browsers:** Chrome, Firefox and Edge on iOS, Edge on Android and the Google app are now named. Most were being recorded as a blank "Safari".
- **Function bounds:** `netlify/functions/pandalytics.ts` stores CLS (0 to 100), duration (0 to 24h) and timings (0 to 60s) only when in range, otherwise empty. The endpoint is public.

## 2026-10-30

- **CMS column on `/themes/`** — the portal has no CMS field, so `scripts/theme-cms.ts` matches CMS names (Sanity, Contentful, Keystatic, EmDash, WordPress, Strapi and about 20 more) in each theme's title, description and body during `pnpm themes`, and stores them in `themes.cms`. Ambiguous words (Sanity, Ghost, Payload, Cosmic, Craft, Tina) need a CMS-ish suffix and are case-sensitive. 152 of 1,392 themes (11%) name a CMS; the rest show a dash, because most authors don't say. Shown in the Theme cell after the author (`Author | Sanity, Keystatic`), with an "Any CMS" filter; the search box matches CMS names too. The Astro column shows only a known version (a dash, with a tooltip, where Astro was detected but no version is published). The Agentic columns are headed "Agt" (tooltip keeps the full name) and the score columns and cell padding are tighter, so the whole table fits a ~1,320px-wide content area without sideways scrolling (narrower screens scroll). Two notes above the table: the Astro column is the version the demo runs on (some "Astro 7" themes run earlier versions), and CMS names are declared by the theme developer, not verified. The CMS dropdown uses the customizable select (`appearance: base-select`, styled picker, green checkmark, fade-in) inside `@supports`, so Firefox keeps the native control. The Demo column and demo link are gone (the theme name links to its astro.build page, which links to the demo); a `*` after the name marks themes whose blocked PSI runs were left out. The Added column now uses a 2-digit year (`26-09-26`); sorting still uses the full date. Bundles that list several CMSs show all of them. Three tests in `scripts/__tests__/theme-cms.test.ts`.
- **Blocked PSI runs left out of best-of scores** — `themes.failed_audits` now records the failed Accessibility, Best Practices and SEO audit IDs per run; a run failing `seo:http-status-code` (the host returned an error status, often 403 bot protection) is ignored for the scores, and the Demo link gets a `*` note. Five earlier runs of `astro-e-commerce` and `astrolaunch-ui` were flagged by hand (`retro-flagged`).

## 2026-10-28

- **OG card for `/themes/`** — new template `scripts/og-templates/og-card-themes.html` and `--card=themes` in `pnpm generate:og-cards` (themes, free, paid, free and paid mobile perf average, a free/paid split bar). The page now uses `og-themes.png`. The PNG is gitignored like the other cards, so regenerate it after the themes PSI run finishes (the averages come from whatever scores exist at the time) and before deploying. Also removed the bold on "Paid" in the themes table.
- **Themes PSI records Agentic Browsing; `--all` re-scores** — `pnpm themes --psi` now requests the Agentic Browsing category and stores `agentic_passed` / `agentic_applicable` (shown as passed/applicable, like `/psi/`, and left out of the / 800). The page has a mobile and desktop Agentic column. New `--all` flag re-scores every theme and adds a new row per run, so history is kept and the page shows the latest successful result; without it, themes that already have a result are skipped. Scores collected before this change (about 200 themes) have no Agentic value until re-scored.
- **Astro themes page** — new `/themes/` page and `pnpm themes` (`scripts/themes.ts`). Reads every theme in the Astro catalogue from `portal.astro.build` (1,392 themes: 568 free, 824 paid), probes each demo for the Astro version and web host, and runs PageSpeed Insights on the demo (mobile and desktop). Own tables (`themes`, `theme_psi`), not mixed with the showcase PSI data. Each row links to the theme's astro.build page and to its demo, and shows free/paid, the date added (the catalogue's `publishDate`; the 149 oldest share backfilled March 2024 dates), the demo's Astro version, the mobile and desktop Perf/A11y/BP/SEO scores and the combined / 800 (blank until all eight scores exist). Filters by free/paid and search; sorts by every column. The table scrolls horizontally on narrow screens instead of squeezing its 14 columns. Web host is collected but not shown: it comes from response headers, so a demo behind Cloudflare's proxy reads as Cloudflare. The page notes that a demo should be a theme at its best. Probe result: 1,283 demos run Astro, 96 don't, 31 return 404. All 1,392 rows are in the page HTML (50 shown at a time); if that gets heavy, move to the lazy `/psi-rows/` pattern.

## 2026-10-24

- **microCMS detection** — new `headless-cms` rule matching `images.microcms-assets.io` and `files.microcms-assets.io`. Found by fetching the 2,224 Astro sites with no CMS detected and searching their HTML for the other CMSs in Astro's CMS guide. microCMS was the only one with real evidence (4 sites). Hashnode (profile links only) and Optimizely (a bare "Episerver" string) had no usable signal, and the rest had no matches, so none of those got a rule.
- **EmDash detection** — new `headless-cms` rule in `scripts/detect-cms.ts` (high confidence): matches the CMS's own `/_emdash/` route prefix (admin, API, media files) in the HTML, or `rt.seedcheck` in the `server-timing` header. Checked by hand against `emdashcms.com`; three tests added to `scripts/__tests__/fingerprint.test.ts`. Sites that load all media from another CDN and don't expose the header would still be missed.

## 2026-10-17

- **Pandalytics client sends on page hide, skips headless browsers, sets up when idle** — `src/components/page/Analytics.astro` now matches the reference copy in `pandalytics-2`, proven on `pythonresources.com` and `historyofphuket.com`. It sends once when the page is hidden or closed (`visibilitychange`, `pagehide`, and `astro:before-swap` if view transitions are ever added), so LCP, CLS and INP are final values and `duration_ms` is real time on the page. The old 1.5s timer and the unused `fid` field are gone (the server function never stored it). It skips `navigator.webdriver` and `Headless` user agents (so Lighthouse and PageSpeed runs stop counting as visitors), sets up its observers in `requestIdleCallback` so they never count toward Total Blocking Time, and fixes two latent bugs (a deduplicated call no longer disconnects the live observers; INP keeps its max). The `site_id` still comes from `Astro.site` via `define:vars`. Tested with the real script in a harness page: one beacon on hide carrying the injected site ID, none on repeats, a second beacon after a simulated page change, and none from headless Chrome. Not verified against production. Side effects for the shared data: a pageview's `timestamp` is set by the server on receipt, so it is now when the visitor left, and per-page durations are not comparable with data from before this change. A page left within the idle window (up to 3s) before tracking starts is not counted. Not committed yet.

## 2026-10-15

### Four high-severity review fixes

- **Partial detect runs no longer overwrite the real dataset.** `--limit` (without `--resume`/`--errors-only`/`--forwarded-only`) or a non-default `--source` now skips both the `cms-results.json` write and the scan-history DB write, with a warning. Previously a `--limit 5` test run replaced the full results and became the "latest scan" every page reads from.
- **PSI retries and no longer records empty runs as success.** New `scripts/fetch-retry.mjs` (exponential backoff, honours `Retry-After`) handles 429/5xx/network errors. A 200 with no performance score is now an error, Google's 400 message is kept, and `--errors-only` also retries null-score rows.
- **DNS check needs both resolvers to agree on NXDOMAIN.** New `scripts/doh.mjs` queries Cloudflare and Google in parallel (one retry each); disagreement or a failed resolver is "inconclusive", matching what the removal PRs claim.
- **Cloudflare `cdn-cgi/challenge-platform` no longer marks live sites Blocked.** That script is embedded on normal Cloudflare pages. Only `cf-mitigated: challenge` or real interstitial markers count, and weak markers are checked after CMS rules.
- Added `pnpm test` (node:test) with tests for the retry helper, DoH agreement and the challenge detection.

### Note updated: seven more sites that left Astro

- Added an "Update, 15 October" section to "What happens to performance when a site leaves Astro?" with before/after PageSpeed for seven sites that moved to WordPress, HubSpot or Webflow (desktop: 5 of 7 lower, median −17; mobile: mixed, median −1), with the sample-size and staleness caveats. `updated` set to 2026-10-15.

### Notes: published and updated dates

- The `notes` collection gains an optional `updated` date (`date` remains the original publication date). Note pages and the notes index show "Published … · Updated …" when it's set, and the index sorts by the most recent of the two. No existing note has `updated` set yet.

### Layout shift fixes

- `/insights/`: the chart wrappers now reserve their box with `aspect-ratio` (1 for the doughnuts, 2 for the bar chart, matching Chart.js's drawn size), so the cards no longer jump when the charts render (desktop CLS 0.133 → expected ~0).
- `/insights/`: each chart is now built when its canvas scrolls within 200px of the viewport (IntersectionObserver) instead of all three at load, to cut mobile blocking time (150 ms).
- `/psi/` on mobile: the intro paragraph reflowed when the body font swapped in (CLS 0.104). IBM Plex Sans now uses `font-display: optional`, so a slow first load keeps the size-adjusted fallback rather than swapping mid-render.

### PSI and CrUX rows load from separate files

- Same approach as the homepage: `/psi/` and `/crux/` now render only page 1 of rows (~100 KB HTML each, previously several MB), and the rest come from prerendered `/psi-rows/` and `/crux-rows/` fetched when idle or on first interaction. Sort, search and paging wait for them ("Loading sites…").
- The queries moved to `src/utils/psiData.ts` / `cruxData.ts` and the row markup to `PsiRow.astro` / `CruxRow.astro`, shared by the page and its rows endpoint.

### Homepage rows load from a separate file

- The homepage HTML carried every row after page 1 inside a `<template>` (~3.9 MB raw, 267 KB gzipped). Those rows now come from a prerendered `/showcase-rows/` (`src/pages/showcase-rows/index.ts`, rendered with the same `ShowcaseRow` component via the Container API) and the page itself is ~100 KB.
- The client fetches it 3 s after load when idle, or immediately on first pointer/focus/touch in the results section. Sorting, filtering and searching before it arrives show "Loading sites…" and complete when it lands. Headline stats and the breakdown bar are still computed at build time and stay inline.
- The page's own HTML (and so the generated `.md`/llms output) now lists only page 1 of the table.

### Accessibility: contrast and landmarks

- Rating colours (`--rating-good/mid/poor`) darkened to ≥4.5:1 on their tint and on the page greys (PSI/CrUX score cells and legend chips were 2.4–3.2:1). Insights stat values reuse them.
- `/insights/` and individual note pages now wrap content in `<main>` (Lighthouse "document has no main landmark").

### Medium-severity review fixes

- **AccessGated** is no longer counted as "no longer Astro" on the homepage, OG home card, admin review queue or `db:report`.
- **CrUX**: a missing INP rating (common on low-traffic sites) no longer fails the CWV assessment; LCP and CLS are required, INP is judged only when present.
- **Homepage filters**: the Forwarded and Parked buttons can be toggled off again (`clearTypeFilters()` was resetting the state before the toggle).
- **Homepage OG alt text** is computed from live counts instead of hardcoded numbers.
- **Detect**: response bodies are read up to 3 MB instead of unbounded.
- **Pandalytics**: the edge `x-country` header now wins over the client-supplied `country_code`.
- **Meta**: Twitter tags use `name=` rather than `property=`; JSON-LD logo points at an existing file (`/icon-512.png`).
- Removed dead `astro:page-load` listeners (crux, psi, insights, Analytics); `make-removal-prs.mjs` passes the commit message via `execFileSync` instead of shell interpolation.
- **Detect**: a 4xx/5xx response (404, 503, …) with no Astro or CMS signal in the body is now recorded as `Error` (with `HTTP <status>` in `error`, retried by `--errors-only`) instead of `Unknown`, which rendered a confident "not Astro". Astro/CMS signals on an error page still count.

### HTTP 401/403/429 no longer recorded as a confident "not Astro"

- Cross-checked the ~240 sites on speedlify's `astro-showcase` group against our results: 224 were Astro in our data, 18 weren't. Checking those 18 live turned up a scanner bug rather than 18 migrations — `mrbeast.salesforce.com` is clearly Astro (hundreds of `data-astro-cid` attributes, `/_astro/` assets) but we had it as "Unknown, no Astro found". Its WAF answers our `cms-detector/1.0` User-Agent with a 403 and a 374-byte body, and a browser-style UA with the full page
- Root cause: `attemptFetch()` never looked at the HTTP status. A refusal page was fingerprinted like any other response, found nothing, and was filed as `cms: "Unknown"` — which the table renders as a confident ✗ ("No Astro fingerprint found") for a site we never actually saw. `capitalone.com/cars` and `unilever.com` had the same problem
- `fetchSite()` now retries **once** with a Safari-style User-Agent after a 401/403 and keeps the retry only if it got past the refusal. The honest bot UA stays the default; the retry is noted in `evidence` ("Scanner User-Agent was refused … fetched with a browser-style User-Agent") so it's visible when it was what got through. 429 isn't retried — a rate limit isn't UA-based
- If the response is still a 401/403/429 and nothing identified a CMS or Astro in it, `processSite()` now records `cms: "Blocked"` (the existing "reachable but unverifiable" bucket, shown as "Bot-protected", which also resets `consecutive_errors`) with `HTTP <status> — server refused the request` as evidence. If a refusal page happens to contain Astro markers, Astro still wins
- Verified from a scratch working directory so the scan row went to a throwaway DB, not `.scan-history.db`, on six sites: `mrbeast.salesforce.com` and `unilever.com` → Astro detected via the retry; `capitalone.com/cars` → Blocked (403 on both attempts); `nordvpn.com` → Blocked (Cloudflare challenge, unchanged); `agilepainrelief.com` and `roadmap.sh` controls unchanged. Real history unaffected (still scan #178, 3,219 sites)
- Worth knowing: `unilever.com` returned 403 to a plain `curl` with the same Safari UA but works from Node, so `curl` alone isn't a reliable check for these sites. Takes effect on the next full `pnpm detect` — not rerun yet

### PSI / CrUX OG cards now count the same sites as their pages

- The `/psi/` card said 2,848 mobile / 2,845 desktop tested while the page said 2,608 / 2,624. `psiStats()` in `scripts/generate-og-cards.mjs` counted every site that ever had a successful PSI result, including ones that have since left Astro; the pages only list sites still Astro-detected in the latest scan. A second, smaller gap: ~31 "success" rows have a NULL performance score, which the page excludes but the card counted
- `psiStats()` and `cruxStats()` now restrict to sites Astro-detected in the latest scan (new `latestScanId()` helper) and `psiStats()` ignores NULL-performance rows, so card and page agree (2,608 / 2,624 / 1,290 / 2,098 for PSI; 709 desktop for CrUX). The hardcoded `altOG` strings in `psi.astro` and `crux.astro` ("2,117 mobile tested", "514 desktop sites") were stale too — now built from the live counts
- Not renamed: `og-psi.png` / `og-crux.png` keep their filenames, so social platforms that cached the old cards won't refresh until they're given a new URL (as was done for the notes card)

## 2026-10-11

### Fewer fonts: dropped Exo 2, trimmed unused weights

- Scanned every route (home, insights, crux, psi, notes, the note article) for the fonts actually rendered. In use: Plex Sans (one variable file, 400-700), Plex Serif 400/600/700, Plex Mono 400 (inline `<code>` on the notes article only), and Exo 2 600, which was only the 14-character site-name wordmark but cost a 41 KB file and an extra request on every page
- Removed Exo 2 entirely (config, `<Font>` in `Basehead.astro`, the now-unused `--font-heading-alt` token). The wordmark is now Plex Sans 600, which every page already loads, so it costs nothing extra. This is the one visible design change: the wordmark's typeface
- Plex Serif weights `["300 700"]` (five static files) became `["400", "600", "700"]`, and Mono `["300", "400"]` became `["400"]`. Pages only download fonts they use, so the dropped weights never cost network bytes; the gain is fewer inlined `@font-face` rules
- Result: font files on disk 9 to 5, `@font-face` rules in each page's HTML 18 to 10, and the home page downloads 3 font files (~70 KB: Sans, Serif 400, Serif 700) instead of 4 (~111 KB). Header still a single row at 768px and 960px with the new wordmark width (checked: 73-74px, no overflow)
- Measured honestly (interleaved, cache-busted PSI mobile runs against production vs a draft; stopped early to deploy): production averaged 94.6 over 5 runs, the draft 95.8 over 4, FCP about 0.1-0.2 s faster, CLS identical at 0.028. A real but small gain, not a step change
- Still not at 100. Mobile sits at about 95-96 with LCP around 2.1-2.4 s. The biggest remaining cost is page weight: 97% of the home page's 3.9 MB HTML is the `<template>` of every table row, so loading those rows after first paint is the next lever. Left for later

### Mobile hamburger menu and font preload trim — fixes the unstable mobile Performance score

- Symptom: the live site's own mobile PSI score bounced between 85 and 96 run to run (CLS 0 → 0.04, with occasional 0.2+ spikes) after the 10 Oct restyle. Culprit: the header was `flex-wrap: wrap` with a long site name plus five links, so on a phone it wrapped to a variable number of lines and any late web-font swap re-wrapped it and pushed the whole page down (PSI blamed `p.about-lead`, `h1 > span.muted` and `section.stats-row`, the first things below it)
- Mobile header is now a fixed single row (`--header-height`) with a native `popover` hamburger menu, adapted from pythonresources.com: no JS to open/close (a tiny script only swaps the ☰/✕ icon and aria-label), Esc and click-outside close it, links inline again from 768px (the standard tablet width) up. Differences from a straight copy: the dropdown hangs off the `--header-height` variable instead of a hard-coded `top: 4rem`, and the header shows the short name "Astro Showcase" until 960px (the full name stays in the accessible text via a visually-hidden span). The 960px matters: measured at exactly 768px, the full 360px name left only 342px for the nav, so the five links wrapped onto two rows (header 85px vs 73px), which brought back the variable-height header. With the short name and `flex-wrap: nowrap` the header is a single row (73-74px) at 767, 768 and 960px with no overflow
- Written mobile first: the base rules are the phone layout and each component has a single `@media (width >= …)` override (768px for the nav, 960px for the full name), instead of separate `>=` and `<` blocks. Testing this turned up a real bug: widening the window while the menu is open left the links stuck at the top-left over the site title, because an open popover lives in the browser's top layer and a top-layer element can't be `position: static`. CSS alone can't fix that, so a small `matchMedia` listener closes the popover when the viewport crosses 768px (which also resets the ☰ icon and aria-label); an open menu followed by rotating a tablet is the case it protects
- Font preloads, same fix pythonresources.com made: IBM Plex Serif has no variable file, so `weights: ["300 700"]` expands to five static files and a bare `preload` fetched all five at top priority. Checked which faces the home page actually loads (`document.fonts`): only Serif 400 and 700 (the `h1` is 700, its `.muted` span 400). Preload is now those two plus the Sans variable file, so 6 preloaded files (~116 KB) became 3 (~70 KB). Preloading Exo 2 (header font) as well was tried and reverted: no improvement, +41 KB
- Measured on draft deploys against the live site, PSI mobile, 3 runs each: live 85 / 93 / 93 (CLS 0.21 / 0.04 / 0.04), draft 96 / 96 / 96 (CLS 0.028 every run), FCP/LCP about 0.1–0.3 s faster. Desktop unchanged at 99. Residual CLS is a small 0.028 on `p.about-lead` (Plex Sans swap)
- CSS was already fully inlined (`build.inlineStylesheets: "always"`, 0 external stylesheets), so there was nothing to change there
- Found, not changed: `_data-page.css` and `_data-table.css` reference `--font-ibm-plex` / `--font-ibm-plex-serif`, which no longer exist since the restyle renamed the font variables, so those cells fall back to Georgia/system-ui. Left alone because fixing it changes how the data pages look. Also, 97% of the home page's 3.9 MB HTML is a `<template>` of all 3,114 table rows, so page weight grows with the showcase (the slow 97 → 95 mobile drift since July); loading rows after first paint would be the proper fix

### ARD agent catalog

- Applied the same change that took pythonresources.com from 3/3 to 4/4 on Lighthouse's "Agentic Browsing" category (that site's `bdd90ac`): `/.well-known/ai-catalog.json` (what the `ard-schema` audit reads) plus an identical `/.well-known/ard.json` (the current ARD path), advertised with `<link rel="ard">` and `<link rel="ai-catalog">` in `Basehead.astro` and served with explicit content types via `netlify.toml`
- One catalog entry: an `astro-what-cms` skill (`/.well-known/agent-skills/astro-what-cms/SKILL.md`) that points agents at `llms.txt` and the per-page Markdown files (`/home.md`, `/psi.md`, `/crux.md`, `/insights.md`, `/notes.md`). The skill entry type has to be `text/markdown; profile="urn:air:agent-skills"`; `application/agent-skills+md` (as used by heade.rs) scores 0.9 on `ard-schema`, which is the exact pass cutoff
- Checked the Markdown before describing it: `home.md`, `crux.md` and `psi.md` carry the full per-site tables, but `insights.md` has only headline counts (its charts are canvas-only) and none of the `.md` files state a collection date, so the skill says so rather than promising either
- Verified locally: `pnpm build` clean, both JSON files parse and are identical, the link tags are in the built HTML. Not yet verified: the actual `ard-schema` score and the Netlify content-type headers, which only show once deployed (re-run `pnpm psi -- --url=https://astro-what-cms.netlify.app/` after deploying)

## 2026-10-10

### Restyled to match astralcoders.com

- Design tokens, reset and layout are now the astralcoders.com ones: indigo and Big Blue palette, Plex Sans/Serif/Mono plus Exo 2 for the wordmark, the dot-grid page background, and `@layer reset, base, theme, components, utilities` (previously everything sat in one `components` layer). The reset picks up its narrow-viewport hardening (`minmax(0, 1fr)` body column, `overflow-wrap: anywhere`)
- Header and footer are the gradient bars (footer reversed), with "© year Astral Coders" linking back to astralcoders.com
- Replaced the Open Props greys in the data table, toolbar, pagination, badges and the CrUX/PSI/Insights/Home pages with semantic tokens (`--color-keyline`, `--color-keyline-soft`, `--color-keyline-strong`, `--color-surface-soft`). The category and status hues (CMS badges, rating colours, Starlight violet) are unchanged, since the colour carries meaning there. Active pagination page uses the brand blue
- Font CSS variables renamed to match astralcoders.com (`--font-plex-sans`, `--font-plex-serif`) and Exo 2 and Plex Mono added
- Not changed: the Chart.js colours on Insights (checked only that the page builds)

### `crux.mjs` now only queries sites that PSI got a CWV response for

- Default site list is now confirmed Astro sites (latest scan) that have at least one successful `psi_results` row with a non-null `cwv_category` — i.e. PSI's `loadingExperience` returned CrUX field data for them. A site with no CWV response from PSI almost never has CrUX data either, so querying it just burns a rate-limited request (~500ms each, two form factors)
- Cuts the default run from ~2,645 sites to ~774 (823 sites have a PSI CWV response across all runs; 793 have CrUX data today, so the overlap is strong) — roughly 3.4× fewer requests
- Uses _any_ successful PSI result across all runs, not just the latest, so an in-progress PSI scan doesn't shrink the list; sites that gain field data in a newer PSI run join on the next CrUX run. Caveat: a site PSI has never scanned is excluded until it has — run CrUX after a PSI pass completes
- `--all-sites` bypasses the filter and queries every confirmed Astro site, as before

## 2026-09-03

### `pnpm check` cleanup — caught a real CSS bug along the way

- Ran a full `pnpm biome check --write --unsafe` pass (safe fixes were already clean from earlier in the project; only unsafe-fixable and manual-judgment items were left). Went from 11 errors/31 warnings/16 infos down to 0 errors in actual project code
- **Caught before it shipped**: the unsafe auto-fix for `lint/complexity/noImportantStyles` stripped `!important` from `.col-group-header` in `_data-table.css` — but `.data-table th` (specificity 0,1,1) beats a bare `.col-group-header` (0,1,0), so without the `!important` the centered PSI/CrUX column-group headers ("Mobile"/"Desktop"/"Phone"/"Tablet") would silently left-align. Fixed properly per the project's own no-`!important` rule instead — qualified the selector to `.data-table th.col-group-header` so it wins on specificity honestly. Verified visually in-browser on both `/psi/` and `/crux/` before keeping it
- `scripts/detect-cms.ts`, `scripts/dns-check.mjs`, `scripts/make-removal-prs.mjs`, `src/pages/crux.astro`, `src/pages/insights.astro`: mechanical unsafe-fixes (template literals, literal-key property access) — reviewed each diff, all behavior-neutral
- `scripts/admin-ui.html`: deleted 4 genuinely-empty CSS rules (`.btn-remove {}` etc. — only their `:hover`/`.active` variants ever had real styles), fixed a `forEach` callback that implicitly returned a value, added `type="button"` to 7 buttons (no `<form>` on the page, so purely an a11y fix with zero functional change)
- `scripts/detect-cms.ts`: documented the one legitimate `noNonNullAssertion` (`queue.shift()!`) with a `biome-ignore` — the preceding length check already guarantees a non-empty shift
- `src/pages/crux.astro`, `src/pages/psi.astro`: documented 5 `any`-typed raw `better-sqlite3` query rows with `biome-ignore` rather than reconstruct precise interfaces for a many-column SELECT — a wrong reconstruction risks masking real bugs, more downside than an honest, explained `any`
- `public/favicon.svg`: added a `<title>` element (a11y lint), though favicons aren't actually announced to screen readers so this is more about satisfying the linter than a real accessibility gap
- `biome.json`: bumped the `$schema` version (biome itself updated mid-session, 2.5.11 → 2.5.12 — `biome migrate --write`), and excluded `.agents/` from the lint scope — that directory is Claude Code's own skill tooling, not part of the Astro app, and its 3 lingering diagnostics were the only thing keeping `pnpm check`'s exit code non-zero after everything else was addressed
- Left 9 `noDescendingSpecificity` warnings as-is (2 in `_data-page.css`/`_data-table.css`, 7 in `admin-ui.html`) — verified each is a false positive: the selectors involved use mutually-exclusive classes (e.g. a table row is never both `.row-remove` and `.row-keep`; a `<th>` is never both `:first-child` and the second `.subheader` row), so the "descending specificity" the linter flags can never actually cause a real cascade conflict
- Full production build (`pnpm build`) verified clean after all changes

## 2026-08-26

### `recheck-blocked.ts`: importing `detect-cms.ts`'s exports triggered a full scan as a side effect, wiping `cms-results.json` down to 2 entries

- Built `scripts/recheck-blocked.ts` to re-check the `Blocked` bucket (bot-challenge/TLS-fingerprint sites) through a real Playwright/Chromium browser instead of the plain Node `fetch` client — the idea being to reuse `detect-cms.ts`'s own `fingerprint()`/`detectAstro()`/`createQueue()` rather than duplicating detection logic in a second place that could drift
- `detect-cms.ts` had `main().catch(...)` running unconditionally at module scope, with no entry-point guard. Importing its exports for reuse therefore also re-ran the _entire_ scan pipeline as a side effect of loading the module. A `--limit 2` smoke test of the new script silently kicked off a real (if tiny) `pnpm detect` run in the background
- That run wrote a legitimate-looking `scans` row (and, oddly, a duplicate — scans #147 and #148, same 2 sites, likely a double module-evaluation quirk from the mixed `import type` + value import from the same `.ts` file) that became "the latest scan" — the exact same corruption shape as the 2026-08-15 incident, just via a new trigger. Worse this time: the _output write_ wasn't additive — `cms-results.json` (2,925 sites) was fully overwritten down to the 2 sites that tiny run touched
- Repaired the DB manually: repointed `sites.last_scan_id` for the 2 affected sites (`0no.co`, `0587178899.com`) back to scan #146, deleted `scan_results` for scans #147/148, deleted the two bogus `scans` rows
- `cms-results.json` couldn't be cleanly reconstructed from the DB alone — `evidence`, `framework`, `categories`, and `dateAdded` were never persisted there, only in the YAML source + live fingerprinting (see below, fixed). Kicked off a full `pnpm detect` re-run instead of a lossy partial rebuild. The currently-_deployed_ site was unaffected throughout — `cms-results.json` is gitignored and only gets baked in at `pnpm build`/deploy time, so this was local-only damage, but it would have shipped on the next deploy if left unfixed
- Root-cause fix: `detect-cms.ts`'s `main()` call is now guarded behind `import.meta.url === pathToFileURL(process.argv[1]).href`, so importing its exports elsewhere can no longer trigger a scan as a side effect

### Scan-history DB now stores `date_added`, `categories`, and `evidence`

- Directly motivated by the incident above — these three fields used to live only in the ephemeral `cms-results.json`, which meant the DB alone could never losslessly rebuild it after a JSON-loss event
- `sites.date_added` and `sites.categories` (JSON array): static per-site metadata from the showcase YAML, doesn't vary scan-to-scan — added to `sites`, not `scan_results`, and kept fresh on every scan via `touchSite`
- `scan_results.evidence` (JSON array): per-scan, same storage pattern as the existing `astro_signals` column
- Deliberately did _not_ add `framework` — it's already effectively broken (`effectiveHit?.framework` only ever populates when there's _also_ a separate CMS hit alongside the framework match, so it's almost always `null` in practice today). Not worth persisting a broken field; revisit once that detection logic itself is fixed

### `recheck-blocked.ts`/`merge-recheck-results.ts`: cleared most of the `Blocked` bucket

- Ran the full `Blocked` sweep (122 sites) through real headless Chromium. 74 changed on the first pass, but the dry-run before merging caught a real bug: `recheckSite()` called `fingerprint()` directly, skipping the same demotion rule `processSite()` normally applies — a `"Blocked"`/`"full-site"`/`"parked"` label sitting on top of confirmed Astro content is supposed to demote to `"Unknown"`. Several sites were merging as `"Blocked (astroDetected: true)"`, which is contradictory. Fixed before anything was applied
- Built `scripts/merge-recheck-results.ts` to apply a recheck report's `changed` entries onto `cms-results.json` and the DB's current latest scan without a full re-scan — dry-run by default, recomputes the scan's aggregate counts after writing since they'd otherwise go stale
- Re-ran with the fix: 73 reclassified. 63 turned out to be genuine Astro false negatives (several with a specific CMS on top — Sanity, Storyblok, Contentful, Wix), 1 confirmed non-Astro (`cointracker.io`, Sanity-backed), 22 real errors (TLS/SSL failures, correctly left alone), 27 genuine bot walls even a headless real browser can't pass. Applied
- `Blocked` count: 122 → 49 after the headless pass

### `--headed` mode for the sites a headless browser still can't pass

- Added `--headed`/`--only-still-blocked` to `recheck-blocked.ts` — opens a real, visible Chromium window one site at a time and waits for a human to solve whatever challenge appears, then press Enter to capture
- Found a footgun while testing: any bounded run (`--headed` or `--limit`) was overwriting `blocked-recheck-report.json`, the same file `--only-still-blocked` reads its target list from — a quick test run could silently destroy the reference a real run depends on. Bounded runs now write to `blocked-recheck-report.partial.json` instead (gitignored); `merge-recheck-results.ts` gained `--report` to target it
- Manually worked through the 27-site bot-wall bucket. Found the practical ceiling of this approach: Cloudflare's stronger challenge tiers detect the CDP automation layer itself (`navigator.webdriver`, missing plugins, CDP-specific artifacts), not "is this headless" — so a few sites loop the challenge forever even in a visible, human-watched window, because the automation signal never clears regardless of who's solving it. Not a bug to keep chasing; a real limitation of browser-automation-based checking
- Found 2 new parked-registrar patterns along the way, neither caught by existing rules: **HugeDomains** (title skips the word "domain" entirely — `"FreshCleanLiving.com is for sale | HugeDomains"` — so even the loosened generic parked-title fallback misses it) and **ExpiredDomains** (its own marketplace page Cloudflare-blocks a plain fetch, so the hostname match on the redirect destination is what actually catches it, not HTML content). Added dedicated detectors for both
- Net result across the full session: `Blocked` count 122 → 41. One site (`freshcleanliving.com`) remains stuck in the Cloudflare automation-detection loop even after the new detector existed — genuinely resistant, left as `Blocked`

## 2026-08-25

### Three showcase PRs, and a fork-drift bug in `make-removal-prs.mjs`

- [#2644](https://github.com/withastro/astro.build/pull/2644): removed `aidailynews.io` — domain repurposed _in place_ (same-origin 200, no HTTP redirect) to serve WordPress-built Vietnamese gambling content. The existing cross-host "Forwarded" detection can't catch this shape at all since there's no redirect to follow; only caught by reading the actual page content. Logged as a new pattern in `REVIEW-NOTES.md`
- [#2645](https://github.com/withastro/astro.build/pull/2645): updated `url:` for 10 sites that moved domains but are still genuinely Astro (verified each destination for real signals first), removed `room-tba.uplbtools.me` as a stale duplicate of the already-separately-listed `room-tba.uplb.tools`, and explicitly flagged 7 sites redirecting to `ozgur.ca/project/*` subpages as a question for maintainers rather than deciding unilaterally — each is a substantial, individually-built page, not a stub, so whether they deserve their own listing vs. being covered by the portfolio root entry is an editorial call, not a detection one
- [#2646](https://github.com/withastro/astro.build/pull/2646): removed `aigentic.blog` and `astromade.studio` — both domains lapsed and are now Porkbun marketplace "for sale" pages
- All 16 (now 18) sites in the `Forwarded` bucket were re-verified against fresh signals before any of the above — same near-miss shape as the 14-site mistake from the last removal session (redirects to still-genuinely-Astro destinations), so nothing in that bucket was removed
- Found the reason #2644 and #2646 both opened _already conflicting_: `make-removal-prs.mjs` branches new removal PRs off `origin/main` in `.showcase-cache`, but `origin` there is the fork, which falls behind true upstream every time one of our own PRs merges. #2645 conflicted again for the same reason once #2644/#2646 merged. Fixed by having the script fetch directly from the canonical `withastro/astro.build` URL and branch off `FETCH_HEAD`, same pattern already applied to `detect-cms.ts`'s own sync logic

### New header-based detection signals

- **Express** (`x-powered-by: Express`) — added as informational-only evidence, doesn't affect `cms`/`cmsType`/`astroDetected`. Unlike WordPress/Next.js, Express is just the Node HTTP server — a totally normal Astro deploy is `express.static('dist')` serving Astro's build output, so its presence doesn't rule Astro in or out
- **WordPress `Link` header** (`rel="https://api.w.org/"`) — WP core sends this on every response by default, even when a minimal/cached theme strips the equivalent `<link>` tag from `<head>`. Real classification (full-site/high), not informational — the existing WP rules only scanned the HTML body
- **Drupal `x-drupal-cache`/`x-drupal-dynamic-cache`** — same reasoning, confirmed present on `drupal.org` itself independent of the generator meta tag
- **Porkbun parked-domain detector** — `aigentic.blog` was sitting in `Unknown` because the generic parked-page title regex required the literal phrase `"domain for sale"`, but Porkbun's title splits it with the domain name in the middle (`"The domain example.com is for sale"`). Added a dedicated Porkbun signature and loosened the generic fallback to allow arbitrary text between `"domain"` and `"is for sale"`

### Known false negative, not yet fixed: `aakashgill.in`

- Spot-checked in a real browser while investigating the `Unknown` bucket — it's genuinely Astro (pre-2.x, legacy build: `hoisted.3940198f.js` plus an `Astro`-compiled chunk name `Base.astro_astro_type_script_index_1_lang.ace9d842.js`), but `detect-cms.ts`'s `/hoisted\.js/i` regex only matches the unhashed literal filename, not the hashed variant Astro actually ships. Fix identified, not yet applied

## 2026-08-24

### `crux.mjs` no longer fetches TABLET by default

- Default form-factor list is now `PHONE, DESKTOP` — `--form-factor=TABLET` still works if needed, just no longer part of the unfiltered run

## 2026-08-14

### New `notes` content collection

- Added `@astrojs/mdx`, wired into `astro.config.mjs`. New `notes` collection in `src/content.config.ts` (glob loader over `src/content/notes/*.mdx`, schema: `title`, `description`, `date`, optional `ogImage`) — a place for write-ups on findings from the showcase data, distinct from the live dashboard pages
- New routes: `src/pages/notes/index.astro` (listing, newest first) and `src/pages/notes/[...slug]/index.astro` (article page, renders MDX `<Content />`). Added "Notes" to the header nav via `siteMetadata.menu`
- First entry: `src/content/notes/astro-vs-nextjs-migration-perf.mdx` — compares PageSpeed/CrUX scores for 3 showcase sites before/after they stopped detecting as Astro. Includes an explicit caveat that one of the three (`github.github.com/gh-stack/`) wasn't a clean migration — it flipped to `cms: Forwarded`, `cmsType: parked` rather than a confirmed framework rebuild, and the "Astro → now" comparison dates are last-known-scan dates, not precise transition dates, since scans don't run on a fixed schedule
- Custom OG card for the note: `scripts/og-templates/og-card-note-astro-vs-nextjs.html`, wired into `scripts/generate-og-cards.mjs` as a new `note-astro-vs-nextjs` card (`pnpm generate:og-cards -- --card=note-astro-vs-nextjs`). Rendered to `public/images/social/og-note-astro-vs-nextjs.png` and set via the note's new `ogImage` frontmatter field

### Removed dead CSS masquerading as `grid.css`

- `src/styles/compositions/grid.css` (imported globally in `style.css`) contained ~450 lines of property-search/price-filter form styling (`.property-search`, `.price-select`, `.filter-fieldset`, ...) that doesn't belong to this project — almost certainly copy-pasted in from the real-estate-ssr project at some point. Confirmed every selector in it was dead except a bare `.search-input` rule, which was already fully superseded by the scoped `.toolbar .search-input` rule in `_data-page.css` (verified `/crux/` and `/psi/` search boxes render identically after removal)
- Replaced the file wholesale with the clean CUBE-methodology `grid.css` (auto-grid + content-grid compositions) from the `astroInitial` reference project, which is what the file's name always implied it should contain
- Fixed the two new `/notes/` pages to use the site's existing `.wrapper` composition instead of their own centered `max-width` + `margin-inline: auto` styling, so their left edge lines up with every other page's content

### New favicon

- Replaced the placeholder favicon (literally an icon-generator default reading "favicon") with an original mark: a magnifying glass in an orange→violet gradient on the same dark navy used across the OG cards, symbolizing the site's "scanning/detecting" function. Presented 3 concepts for comparison (scan ring, bracketed "A", checkmark) — magnifying glass was picked
- Regenerated `favicon.svg`, `favicon.ico` (16px + 32px), `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` from one source SVG via `sharp` + `magick`, so all sizes stay in sync if the design changes again

### First `notes` post retracted its own headline claim

- Published "What happens to performance when a site leaves Astro?" comparing PageSpeed/CrUX before and after 3 sites stopped detecting as Astro. Led with a real-sounding finding for `github.github.com/gh-stack/`: mobile PageSpeed dropped 22 points, but its CrUX (real-user) INP improved enough to flip Core Web Vitals from failing to passing in the same window
- A Starlight project lead pushed back on Discord: fair point that a single-site "real users saw it get faster" claim reads as more general than it is. Investigating further to properly caveat it uncovered a bigger problem — `github.github.com` is a shared GitHub Pages origin, and CrUX only reports at the origin level, not per page. Every CrUX number in the post was the combined real-user experience across _every_ project hosted there, not `/gh-stack/` specifically
- Pulled the full weekly trend via CrUX's History API (`records:queryHistoryRecord` — a different endpoint to the `records:queryRecord` our regular `crux.mjs` uses, and one it doesn't currently query) to check: origin-wide mobile INP peaks at 233ms on 2026-07-18, two weeks _before_ the migration, then falls to 147ms by 2026-08-08 — neither point tracks the framework change, it's noise from whatever else shares that origin
- Rewrote the post to walk through what went wrong rather than silently edit it; PageSpeed section is unaffected (Lighthouse always audits the exact URL, no shared-origin issue there). Renamed the OG card image twice (`-v2`, `-v3`) as content changed, since social platforms cache `og:image` by URL and won't otherwise pick up a corrected card
- Lesson for `crux.mjs`: CrUX is only trustworthy at the granularity it's actually collected at — fine for single-owner domains, meaningless for a page on a shared multi-tenant origin

### Removal PR follow-through: missing images, conflicts, and a kept exception

- **Missing screenshots**: `make-removal-prs.mjs` deleted each site's `.yml` but never its `.webp` screenshot (sparse-checkout only included `*.yml`) — three already-open PRs (#2617–#2619) had to be amended after the fact to add the image deletions. Confirmed via `git show --stat` on prior merged PRs that every precedent removal PR _did_ include the image; this was a genuine gap, not a style choice, and should have been caught by checking file lists rather than just commit-message wording up front
- **Verify-link accuracy**: for redirect-based removals, the PR table's "verify" link tested the original (redirecting) hostname rather than the actual destination — technically correct since `isastro.pages.dev` follows redirects, but confusing for a reviewer double-checking the claim. Changed to link the destination hostname directly
- **Wrongly included 14 sites**: of the 20 sites originally flagged as "Forwarded", 14 actually redirect to destinations that are still genuinely Astro (7 to one author's `ozgur.ca` portfolio, plus 6 others individually verified via `data-astro-` scoped-CSS attributes, generator meta, and `/_astro/` asset paths) — removing those would have deleted legitimate showcase entries. Narrowed that PR to the 6 confirmed non-Astro redirects; the 14 are intentionally left alone for now, not resubmitted as URL updates
- **Kept a site on request**: a maintainer asked to keep `github.github.com/gh-stack/` despite it no longer being Astro, since it's referenced in Astro's April blog post — restored it and shrank that PR from 2 sites to 1
- **Cross-PR conflicts**: once #2618 and #2619 merged upstream, the still-open #2617 repeatedly conflicted on the same `blockedOrigins` region in `scripts/update-showcase.mjs` — rebased twice as upstream moved. First rebase resolution briefly deleted an already-merged entry it shouldn't have touched; caught it in the diff review before pushing and re-resolved keeping both blocks
- Separately, `.showcase-cache`'s `origin/main` (the fork) had drifted from `upstream/main` with a stray pre-fix commit, which broke `pnpm detect`'s `git pull --ff-only`. Force-synced the fork to upstream and fast-forwarded local `main` to match; left the cache checked out on `main` afterward rather than a feature branch, so the same failure doesn't recur

## 2026-08-15

### New `AccessGated` classification for Cloudflare Access login walls

- `sandbox.cloudflare.com` (Cloudflare's own "Sandbox SDK" page) was classified `cms: Forwarded`, `cmsType: parked` — the scanner followed its redirect to a Cloudflare Access SSO login wall (`cdn-cgi/access/login/...`) and treated that the same as a genuine cross-host redirect or parked domain. A login wall says nothing about whether the underlying site is still Astro; the site is very likely still live, just gated from unauthenticated scanners
- Added a check in `detect-cms.ts` for `/cdn-cgi/access/login/` in the redirect target, ahead of the generic cross-host "Forwarded" fallback — classifies as `cms: "AccessGated"`, `cmsType: "unknown"` instead. Only 1 site hit this pattern across the full dataset today, but it's the same failure shape as the Forwarded/still-Astro mistake above: a scanner-side "can't see it" getting recorded as if it were evidence
- `ShowcaseRow.astro`: `AccessGated` now renders a yellow "Access-gated" badge and is treated like `Blocked`/`Error` for the astro-detected indicator (shows "—" not a confident "✗")
- Verified by rerunning `detect-cms.ts` scoped to an isolated one-file source directory (not a full ~2,900-site rescan) and merging the corrected single entry back into `src/data/cms-results.json`

### Second removal PR — 5 sites, images included from the start

- Sites spotted across several different CMS-groupings while browsing (not from one bucket like last time): `chrisnowicki.io` (WordPress, redirects to a gambling domain), `webehindthis.com` (Prismic), `slickhornranch.com` (Shopify), `vbridge.eu` (DatoCMS, redirects to `acagroup.be`), `octopus.com/devops/` (Storyblok)
- Fixed `make-removal-prs.mjs` properly this time instead of patching after the fact: it now reads each YAML's `image:` field directly (filenames don't reliably match the URL/hostname — e.g. `web.koyu.space`'s entry is `koyu.yml`/`koyu.webp`) and deletes the matching `.webp` in the same commit as the `.yml`, always. Sparse-checkout now always includes `*.webp`, re-asserted on every run rather than only when missing
- Verified all 5 live via `isastro.pages.dev` (real browser render, not a raw HTML regex) before pushing anything, including both cross-host redirect destinations and a root-vs-subpage check for `octopus.com/devops/`. Caught and dropped a false "redirect" on `slickhornranch.com` (a trailing-slash string mismatch against its own hostname, not a real cross-host redirect) before it reached the PR body
- Inspected the actual `git show --stat` commit diff before opening the PR, not just the dry-run preview — [PR #2624](https://github.com/withastro/astro.build/pull/2624), mergeable, images included

### `.scan-history.db` "latest scan" corruption from an ad-hoc test run

- Deployed site (manual `netlify deploy`, no CI) and localhost both stopped showing any CrUX/PSI data, despite both having run recently. Root cause: the isolated single-site rerun used to verify the `AccessGated` fix above called `detect-cms.ts` with `--source`/`--output` pointed at scratch paths, but the script _unconditionally_ writes a `scans` row via `writeScanToDb` regardless of `--output` — so a 1-site, 0-Astro-confirmed test run became the new "latest scan". `crux.astro`, `psi.astro`, `insights.astro`, and the homepage all join against "the latest scan" to determine which sites currently count as Astro-confirmed, so every one of them silently went to ~0 results
- Fixed by deleting the erroneous scan row and its `scan_results`, after first repointing the one `sites.last_scan_id` foreign key it had claimed back to the last real full scan (FK constraint blocked a direct delete otherwise). Also synced that one site's `scan_results` row for the real scan to match the code fix, since the real scan had run _before_ the `AccessGated` change and still carried the old classification
- Worth a proper fix later: `detect-cms.ts` probably shouldn't write to the shared scan history at all for scoped/ad-hoc `--source` runs, only for full showcase scans — noted here rather than fixed, since the immediate data was more urgent than the tooling

## 2026-07-23

### Fixed false-positive HubSpot CMS detection

- Netlify's own showcase entry (netlify.com) was flagged `cms: HubSpot` despite being a real Astro v5.18.2 site — confirmed by fetching the live HTML: it has `<meta name="generator" content="Astro v5.18.2">` and no HubSpot generator tag or `hub-spot-id` meta, but does load `js.hs-scripts.com` and `js.hsforms.net` (a HubSpot contact form embed)
- Root cause: a second `HubSpot` rule in `scripts/detect-cms.ts` matched purely on the presence of those tracking/forms scripts, conflating "embeds a HubSpot form" with "built on HubSpot CMS." Checked the DB: 9 sites were misclassified this way, including obvious non-HubSpot doc sites (`docs.arcjet.com`, `docs.duendesoftware.com`, `developers.netlify.com`)
- Fixed by removing that rule — the remaining `HubSpot` rule (generator tag or `hub-spot-id` meta) is the only reliable "this site is actually on HubSpot" signal

### Fixed a real scanner bug: `fetchSite()` had no HTTP fallback

- Set out to design a policy for handling `dns-check.mjs`'s non-`gone` results (`dead-server`, `broken`, `alive`, `dns-error` — only `gone` had any downstream action via `make-removal-prs.mjs`). Investigating the `alive` bucket (30 sites, DNS+HTTP fine per `dns-check`) turned up something bigger than a policy question: every single one had `consecutive_errors = 64` — failing _every_ detect scan on record despite being reachable
- Root cause: `fetchSite()` in `scripts/detect-cms.ts` had no fallback to plain HTTP when HTTPS failed — `dns-check.mjs` already had this exact fallback, `detect-cms.ts` never did. Reproduced directly: `corsfix.com` over HTTPS throws `SSL alert number 49: access_denied` — a TLS ClientHello-level rejection (WAF/bot-mitigation fingerprinting Node's TLS stack, not an HTTP-layer block — changing headers or User-Agent doesn't help), while plain HTTP succeeds with a 301 to the HTTPS version
- Fixed by extracting the fetch logic into `attemptFetch()` and wrapping it in `fetchSite()`, which retries over `http://` when an `https://` attempt throws, mirroring `dns-check.mjs`'s existing pattern
- Verified against 4 of the 30 affected sites: 3 now fetch successfully over the HTTP fallback (`buyelica.ru` → serves over plain HTTP only; `planx.site` → redirects to `forsale.dynadot.com`, a domain-marketplace parking page). The 4th, `www.mordecai-law.com`, correctly still fails — its HTTP response is itself a 308 redirect back to the same TLS-blocked HTTPS endpoint, so there's genuinely no way to reach real content without a full browser TLS stack
- **Follow-up correction**: `corsfix.com`'s plain-HTTP fallback redirects to an unrelated `tescomobile.com` page — confirmed via `dig`/`curl` that this is a genuine response from corsfix.com's own Cloudflare zone (not ISP hijacking), and separately confirmed in Safari that the real HTTPS site works fine. So the HTTP-fallback body is **not** reliable evidence of the real site's content — a site's plain-HTTP and HTTPS endpoints can serve entirely unrelated things. Fixed by adding a `viaHttpFallback` flag: `processSite()` now short-circuits sites reached only via the fallback to `cms: "Blocked"` (reusing the existing "reachable but unverifiable" bucket) instead of fingerprinting the fallback body as real content
- Found a third domain-broker brand in the process: added `makeParkedDetector("Dynadot", /forsale\.dynadot\.com/i, ...)` following the same pattern as GoDaddy/Sedo/Dan.com/Afternic/Aftermarket
- Net effect: a chunk of the "ambiguous, unhandled" dns-check backlog wasn't actually ambiguous — it was our own scanner giving up too early. Re-running `pnpm detect` should reclassify most of the 30 `alive` sites as either confirmed-not-Astro (movable to a removal PR), a real CMS/parked result, or (for TLS-blocked sites like corsfix.com) an honest `Blocked` instead of perpetual `Error`. The remaining `dead-server` (41) and `broken` (7) buckets are still genuinely unhandled and worth a policy once fresh numbers come in post-fix
- Verified the fix's ground truth using the Safari (Technology Preview) MCP: real WebKit isn't blocked by the WAF's TLS fingerprint check, so it can load sites our Node scanner can't. Confirmed corsfix.com is a genuine live Astro v5.18.1 site (`meta[name=generator]`, 6 `<astro-island>` elements, 13 `/_astro/` asset paths, read via `evaluate_javascript`) and that its HTTP-only fallback really does land on an unrelated tescomobile.com page from the same infra. Spot-checked 7 more sites from the 121-site `Blocked` bucket (77 new TLS-fallback cases, 44 old bot-challenge cases) this way: some (`talale.it`, `agileit.com`, `bachitter.dev`) load completely fine in a real browser and are only blocked for the scanner's fetch signature; others (`herisdia.me`, `alexrybin.tech`) have genuine cert/TLS problems for everyone; `alternateoss.com` looks parked/monetized via a JS ad-network redirect chain. Enough signal to justify scripting a full Safari-MCP sweep of the `Blocked` bucket later — not run yet, deferred to a future session. One gotcha: `navigate_to_url` calls must run strictly sequentially — firing two before the first resolves races on the shared tab and returns a stale page

## 2026-07-22

### `.showcase-cache` remote/sync fixup

- `origin` and `upstream` were backwards in `.showcase-cache` (a separate git clone from the main working directory, used to read/edit showcase YAMLs) — `origin` pointed at `withastro/astro.build` and a separately-named `fork` remote held the actual fork. `scripts/make-removal-prs.mjs` hardcodes `git push origin ...`, so as configured it would have tried to push branches directly to the upstream org repo. Renamed via `git remote rename` (preserves the `blob:none` partial-clone filter) to match the convention already used in the main working clone: `origin` = fork, `upstream` = canonical
- Fork's `main` was 70 commits behind `upstream/main` — `make-removal-prs.mjs` branches new removal batches off `origin/main`, so any new branch would've started from a stale snapshot. Fast-forwarded and pushed to the fork; now within 1 commit of upstream
- Verified sparse-checkout scope (`src/content/showcase/*.yml` + `scripts/update-showcase.mjs`) is intentional, not drift — the removal-PR script edits `blockedOrigins` from within this cache

### CMS detection — Aftermarket domain marketplace

- `bizneswizytowka.pl` (and likely others) redirect-in-place to a GoDaddy-family domain marketplace localized per-TLD (`aftermarket.pl`, `.eu`, `.com`, ...) — previously undetected, since there's no actual HTTP redirect (200 OK, same origin) for detect-cms.ts's existing cross-host `Forwarded` fallback to catch; the parking page's branding is embedded in the HTML itself
- Added `makeParkedDetector("Aftermarket", ...)` following the exact pattern already used for GoDaddy/Sedo/Dan.com/Afternic — named specifically rather than falling through to the generic `cms: "Parked"` catch-all rule
- Verified live: page title is `Aftermarket.pl :: domena bizneswizytowka.pl`, regex matches the fetched HTML. Checked for false-positive risk against all ~2,700 sites' stored titles/finalUrls (only the target site matched) and ruled out an incidental "Wordpress" text match on the same page (a hidden honeypot link, not a real generator tag — confirmed no WordPress rule fires first)

### Persistent fetch-failure streak per site

- Investigated whether `pnpm detect` logs a total count of attempts against unreachable domains — it didn't: no run-end summary, and no cumulative counter anywhere. The only prior visibility was `db:report --errors`, which only looks at a rolling window (default last 5 scans), not lifetime history
- Ad-hoc query against the 59 scans on file turned up 818 domains with at least one error, 14,237 total wasted fetch attempts across them, and 189 domains that have errored in _every_ scan they've ever appeared in (some 57/57)
- Added a real `consecutive_errors` column on `sites` (`scripts/db-utils.ts`) — increments on every `Error` result, resets to 0 on any success. One-time backfill computes each site's actual current streak from existing scan history on migration, so long-dead domains start accurately (e.g. 57) instead of at 0 and needing another 57 scans to "catch up"
- Verified the write-time logic with a synthetic test against a throwaway DB copy (not the real one): simulated one more error (57 → 58), then a success (→ 0) — confirmed the increment/reset behaves exactly as intended, without needing a full multi-thousand-site `pnpm detect` run just to exercise two lines of logic
- New `pnpm db:report -- --fail-streak` (`--min` to raise the threshold, default 5) lists sites currently failing every attempt since their last success, with the streak length, last error message, and last-checked date

## 2026-07-16

### PSI — Agentic Browsing category support

- Google's PageSpeed Insights API added a new Lighthouse category, `AGENTIC_BROWSING` (confirmed live via the `$discovery/rest?version=v5` doc and a direct API call) — covers `agent-accessibility-tree`, three `webmcp-*` audits, `cumulative-layout-shift`, and `llms-txt`
- `scripts/psi.mjs`: added `agentic-browsing` to the requested categories; new `agenticBrowsing()` parser counts passed vs. applicable audits (Lighthouse's own ≥0.9 "green" threshold), skipping `notApplicable` ones (most sites won't implement WebMCP forms, so those 3 audits are usually N/A). New columns `agentic_score`, `agentic_passed`, `agentic_applicable` on `psi_results`, migration-safe via the existing `ALTER TABLE` try/catch pattern
- Displayed as `passed/applicable` (e.g. `2/2`, `1/3`) rather than a 0-100 score — matches how PSI's own UI shows this category, since most of its audits are conditionally not-applicable and a percentage would be misleading. `src/pages/psi.astro` gets a new sortable "Agentic" column in both the Mobile and Desktop groups, colour-coded the same as the other score columns; intentionally excluded from the existing `/800` total (it's not a comparable 0-100 score)
- Verified live against `astro-what-cms.netlify.app`: `2/2` on both strategies, green, sorts correctly; historical rows correctly show `—` until re-scanned

### PSI — concurrent fetching (was ~1 day for a full run)

- Root cause: `psi.mjs` fetched sites strictly sequentially. A single PSI request blocks for the full remote Lighthouse run (~22s observed) — the 700ms inter-request delay was never the bottleneck, sequential execution was (~4,600 jobs × 22s ≈ a full day, matching the reported runtime)
- Added `--concurrency=<N>` (default 2): jobs are split into one queue per strategy, each strategy gets its own pool of `N` workers pulling from that queue, so mobile and desktop always run in parallel rather than one strategy idling once the other's queue empties. Default is 2 workers × 2 strategies = 4 concurrent requests, matching what was asked for
- better-sqlite3 is synchronous and Node is single-threaded, so the concurrent workers never race on the shared `insertResult` statement — each `.run()` call completes atomically before the next worker's turn. Verified via a live 6-site test run: 12 jobs, visibly interleaved completion order (proof of real concurrency, not relabeled sequential output), 12/12 rows written with zero collisions, 1.3 min vs. the ~4.4 min the old sequential estimate would predict
- Startup banner now prints `Concurrency: N workers × M strategies = total`, and the time estimate accounts for the per-strategy queue length divided by worker count rather than the flat job count
- README: full-run estimate corrected from ~100 min (sequential) to ~25 min (default 4-way concurrency)

### `astro-llms-md` added

- Installed `astro-llms-md@2.2.2` and wired it into `astro.config.mjs`, configured the same way as the `historyofphuket.com-astro` reference project (`llmsTxt({ generateMarkdown: true })`, positioned between `sitemap()` and `robotsTxt()`)
- Verified via `pnpm build`: generates `dist/llms.txt`, `dist/llms-full.txt`, and one `.md` per page (index, insights, crux, psi — 404 excluded by the integration's default excludes) with no build-time issues despite the large PSI table
- Fixed a stale site-count while in there: `index.astro`'s meta description and OG alt text said "2,600+" / "2,633 scanned, 2,133 confirmed" — corrected to the current "2,700+" / "2,732 scanned, 2,282 confirmed"

### OG cards — Agentic Browsing, live stats, and a real generation script

- `og-card-psi.html`: added a 5th pill and subtitle mention for Agentic Browsing (cyan, matching the colour already used for framework/agentic badges elsewhere), refreshed all four stat numbers and the bar-strip
- `psi.astro`'s lead paragraph now links "Agentic Browsing" to `developer.chrome.com/docs/lighthouse/agentic-browsing/scoring`
- Regenerating the actual PNG used to be a fully manual process (no script existed — the CHANGES.md history says the originals were "generated via Playwright screenshot" as a one-off). Built `scripts/generate-og-cards.mjs` to make this repeatable:
  - All three `og-card*.html` files tokenized with `{{TOKEN}}` placeholders in place of hardcoded numbers (stat values and bar-strip `flex` values)
  - The script computes live stats from `cms-results.json` (home card) and `.scan-history.db` (CrUX and PSI cards — reusing the same "latest run per site per strategy/form-factor" query pattern already established in `db-report.ts` and the page components), substitutes them into the HTML in memory, and renders with Playwright (`page.setContent()` + screenshot — no dev server needed) at the templates' native 1200×630
  - Installed `playwright` as a proper devDependency (previously only ever pulled ad-hoc via `npx`) plus the Chromium browser binary
  - Found and fixed a real bug while building it: the token substitution applied `.toLocaleString()` (comma-formatting) unconditionally, including inside `flex: {{TOKEN}}` CSS — `flex: 1,902` is invalid CSS and silently drops the flex-basis, which broke the PSI card's bar-strip (only the third/remainder segment rendered). Fixed with a first substitution pass targeting `flex: {{TOKEN}}` specifically (raw integer), before the general pass that comma-formats everything else (visible stat text)
  - `pnpm generate:og-cards` (optionally `-- --card=home|crux|psi`) regenerates all three; verified visually — all three cards render correctly with current live numbers
- Moved the three templates out of `public/` into `scripts/og-templates/`: they were being copied verbatim into `dist/` (Astro ships everything under `public/` as-is) and were publicly reachable at e.g. `/og-card-psi.html`, despite never being served over HTTP by anything — the generator script reads them directly via `readFileSync` + `page.setContent()`, not by navigating to a URL. `biome.json`'s `files.includes` updated with a `!scripts/og-templates` exclusion, since the `{{TOKEN}}` placeholder syntax isn't valid HTML and fails Biome's parser outright — a per-file `linter.enabled: false` override wasn't enough, since parse errors are reported before overrides apply; only a full `files.includes` exclusion skips parsing entirely. Verified: `pnpm build` no longer emits `og-card*.html` into `dist/`, `pnpm check` is clean, generator still works from the new path

## 2026-07-12

### Detection — attribute-order bugs ported back from `astralcoders.com`

- `scripts/detect-cms.ts`'s rule engine was ported into `astralcoders.com` as a live single-URL checker; two bugs found and fixed there are now ported back so the next `pnpm detect` scan picks them up
- Fixed 20 generator-meta-tag rules (WordPress, Ghost, Drupal, Joomla, Craft CMS, Kirby, TYPO3, Statamic, Webflow, Squarespace, Wix, HubSpot, Starlight, Hugo, Eleventy, Jekyll, Gatsby, Hexo, VitePress, Umbraco) that used an attribute-order-sensitive regex (`/<meta[^>]+generator[^>]*NAME/i`) requiring `generator` to appear before the CMS name — failed on any site whose HTML has `content` before `name` (e.g. webflow.com ships `<meta content="Webflow" name="generator"/>`). Switched all of them to the existing order-agnostic `hasGeneratorTag()` helper, previously only used by Astro/Starlight detection. HubSpot's compound rule split into `hasGeneratorTag(html, /HubSpot/i) || /name="hub-spot-id"/i.test(html)`
- Fixed Webflow's `wf-page`/`wf-site` rule: was checking for a meta tag (`/<meta[^>]+name="wf-(?:page|site)"/i`) that Webflow doesn't emit — it actually sets `data-wf-page`/`data-wf-site` as attributes on `<html>`. Now `/data-wf-(?:page|site)=/i`
- Verified against live sites while building the original fix: `webflow.com` (was `Unknown`, now correctly `Webflow`/`page-builder`/`high`), `wordpress.org` (unaffected — already had a non-meta fallback path), `astralcoders.com` and `curryphuket.com` (both correctly Astro, no CMS)

## 2026-07-09

### Home page performance — PSI 80 → 100/100/100/100 (desktop), 98 mobile

- Root cause: `ShowcaseTable.astro` rendered all 2,732 results into the live DOM on every load, and the client filter/sort script (`index.astro`) re-`appendChild`'d all 2,732 rows plus toggled `hidden` on all 2,732 rows on every `applyView()` call — forced reflow, ~1.7s of Style & Layout work, and a ~3s LCP element render delay that had nothing to do with fonts or network
- Extracted per-row markup into `ShowcaseRow.astro` (Astro scopes `<style>` per-component, so this was required before splitting the markup) — only `results.slice(0, pageSize)` (50 rows) renders into the live `<tbody>`; the remaining ~2,682 rows sit inside a `<template id="all-rows-template">`, parsed but never laid out or style-computed by the browser until JS moves rows out of it
- `applyView()` rewritten: `allRows` is now built once from both the live tbody and the template's inert content; the old reorder-loop + per-row `hidden` toggle is replaced with a single `tbody.replaceChildren(...pageRows)` per view update
- Confirmed in-browser: 50 live rows / 2,682 inert / 904 total DOM nodes on initial load (was ~15–20k); pagination, sort, and search all verified working against the new structure
- `astro.config.mjs`: added `build: { inlineStylesheets: "always" }` — the two small render-blocking stylesheets (2.6 + 4.7 KiB) are now inlined into `<head>` instead of separate blocking requests (`"auto"` wasn't enough — `BaseLayout.css` at 4.7 KiB sits just above the default 4 KB auto-inline threshold)
- Removed the dead `document.addEventListener("astro:page-load", initDetector)` — `ClientRouter` was removed from the project (replaced with native CSS `@view-transition { navigation: auto; }`), so that event no longer fires; the plain top-level `initDetector()` call is sufficient since navigations are full page loads again
- Mobile (98/100, Slow 4G): remaining gap is ~220 KiB of inert-template markup that still costs network transfer time even though it costs zero layout/CPU — 99.3% of the built `index.html` (3.27 of 3.29 MiB uncompressed) is that `<template>` block. Fixing this fully would mean moving rows 51+ to a lazy-fetched JSON endpoint instead of embedding them; decided not to do this — 98/100 under an artificially harsh throttling profile is a strong real-world result and the added architecture (JSON endpoint, client-side row rendering duplicating `ShowcaseRow.astro`, losing instant offline search across all sites) isn't worth it for 2 points on a synthetic benchmark

### Home page: fixed false "redirect" indicator

- `ShowcaseTable.astro` showed a `↳ hostname` redirect hint whenever `r.finalUrl` was set at all, with no comparison to the original hostname — a bare trailing-slash normalization (e.g. `aureliendossantos.com` → `aureliendossantos.com/`) was enough to trigger it, wrongly implying the site had moved off its own domain
- Added the same hostname comparison (`www.` stripped) already used by the admin queue's `renderRow`, so the hint only appears for genuine cross-domain redirects

### `db:report` — `--lost-astro` report

- New report: finds sites whose latest scan shows `astro_detected = 0` but had an earlier scan with `astro_detected = 1` — catches migrations across any scan gap, not just the last two scans (unlike the existing `--changes` report)
- For each, compares mobile PSI performance from the last scan while still Astro against the most recent PSI run, so a platform switch's before/after performance impact is visible in one pass
- Folded into `--all`
- Fixed a false-positive comparison bug: the PSI lookup originally joined on `psi_runs.scan_id`, but a PSI run's `scan_id` only records which scan _triggered_ it — the actual fetch (`fetched_at`) can lag hours behind, long enough for a site to migrate off Astro in between. Switched the "before" cutoff to compare against the real `fetched_at` timestamp vs. the last-Astro scan's `scanned_at` instead

### Showcase PRs — astro.build fork

- **PR #2510** — removed 11 sites confirmed migrated to Next.js (`/_next/static/`, `__NEXT_DATA__` on all 11), same format as the merged Framer PR (#2494): YAML + webp deleted, domains added to `blockedOrigins`
- **PR #2460** — resolved a merge conflict in `scripts/update-showcase.mjs` after syncing the fork with upstream (which had merged both PR #2459 and #2494's `blockedOrigins` entries in the interim); rebased with all entry sets preserved and force-pushed

### Insights page — Starlight version legend

- Recency bands were hardcoded assuming v0.39 was latest; Starlight is now on v0.41.3 — shifted all bands up by the same two-version offset: `v0.39–v0.41 (recent)`, `v0.34–v0.38`, `v0.30–v0.33`, `v0.27–v0.29`, `v0.26 and older`

## 2026-06-26

### Framework secondary detection + CMS false-positive fixes

- Added `framework` field to `CmsResult`, populated when a JS framework (Next.js, SvelteKit, etc.) is detected alongside a primary CMS — shown as a secondary badge in `ShowcaseTable.astro`; "JS Frameworks" filter count now includes sites with `framework` set as well as `cmsType === "framework"`
- Fixed parked-demotion logic to not suppress `Forwarded` entries (was incorrectly grouped with parked/for-sale pages)
- Fixed false GoDaddy-parked classification for real Astro sites that happened to mention GoDaddy in page content
- Tightened detection rules that were matching on bare domain mentions in body text rather than actual platform signals:
  - Builder.io, Kontent.ai: now require CDN/API/SDK-specific URLs, not a bare domain mention (was flagging sites like docs.astro.build and our own site)
  - Hygraph, Crystallize, Wix, Ghost, Caisy: CDN-only matches
  - Strapi, Tina CMS, Keystatic: platform-specific globals/paths only
  - WordPress `/uploads/` rule: same-origin only (was matching partner logo URLs in unrelated JSON-LD)
  - DatoCMS: dropped the `dato-cms` class-name match
  - Drupal (medium confidence): added `Drupal.settings` as an alternative signal
- Demoted `full-site` CMS classifications (not just `parked`) when Astro is confirmed — fixes false WordPress-full-site hits on Astro sites that are _about_ WordPress migration (e.g. a WP→Astro conversion tool)

### Showcase PRs — astro.build fork

- **PR #2494** — removed 7 sites confirmed migrated to Framer (`/_framer/` asset path, `__framer_*` globals), submitted and merged

## 2026-06-12 (continued)

### SEO, site naming, and layout

- Renamed site to "Astro Showcase — What CMS? How Fast?" across siteMetadata, all page titles, and meta descriptions
- Fixed `.wrapper` max-width token: `compositions/wrapper.css` had a hardcoded `80rem` cap in its `clamp()` that ignored `--max-content-width`; updated to use `var(--max-content-width, 80rem)` so the token in `_tokens.css` takes effect
- Insights page: fixed charts not rendering after view transition — wrapped Chart.js init in a function called on both load and `astro:page-load`, with `Chart.getChart().destroy()` before re-creating

## 2026-06-12

### Data refresh — scan #11, CrUX and PSI updated

- Switched `.showcase-cache` back to upstream `withastro/astro.build` `main` (was on PR branch `update-redirected-showcase-urls`) — data now reflects the live showcase, not our unmerged changes
- Pulled 2 upstream commits: 6 sites removed from showcase (alexliesenfeld.github.io, antstack, internetoflife.org, offerte.be, portfolio-yuri.vercel.app, rodydavis.github.io)
- Re-ran `pnpm detect` (scan #11): 2,624 sites processed, 72 newly confirmed Astro, 39 dropped, 36 new showcase additions
- Fixed `crux.mjs --new-only` bug: was skipping only sites fetched _today_ (date-based filter) rather than sites with _any_ existing result — rewrote to query `SELECT DISTINCT site_id, form_factor FROM crux_results` with no date filter; matches the correct behaviour already in `psi.mjs`
- Fixed corrupted entry in `cms-results.json`: "Hischool" record had `astroVersion`, `starlightVersion`, and `astroSignals` fields truncated mid-write; manually repaired and validated
- Ran `pnpm crux --new-only` and `pnpm psi -- --new-only` to collect data for newly detected sites
- CrUX page query rewritten to use `MAX(run_id)` CTE per site × form_factor (same pattern as PSI) instead of filtering to a single `run_id` — fixes page showing only 2 entries after an incremental CrUX run
- PSI page: added two new stat cards — `Score ≥ 720 / 800` and `Perfect 800 / 800`
- CrUX page: widened CLS column to `7ch`, trimmed CWV to `5ch`

## 2026-06-11 (continued)

### UI polish — stat cards, toolbar, footer, social cards

- Added CSS rating tokens `--rating-good/mid/poor` and `*-bg` variants to `_tokens.css`; updated `.score`, `.metric`, and `.legend` classes in `_data-table.css` and `_data-page.css` to use them
- Added `.page-lead` style to `_data-page.css` (`step-0`, full text colour) alongside existing `.page-desc`; applied to CrUX, PSI, and insights pages
- Stat cards made consistent across all pages (index, insights, CrUX, PSI) via shared `_data-page.css` styles — removed local overrides on index and insights pages
- `stat-card--pass` simplified to colour the stat value green via `--rating-good`
- Footer: added Netlify and Astro badges (flex row, `height="45"`) before the GitHub link
- ShowcaseTable: reduced `.col-site` from `auto` to `35ch` to stop pushing the Conf column right
- ShowcaseToolbar: moved search input onto its own line, left-aligned; fixed `align-items` bleed-through from shared layer
- Fixed broken column sort on the home page table (removed stale `.sort-icon` querySelector calls)
- OG social cards: updated home card stats (2,633 sites, 2,133 Astro confirmed); created new dark-theme cards for CrUX (`og-crux.png`) and PSI (`og-psi.png`) pages; images generated via Playwright screenshot

## 2026-06-11

### Run duration tracking

- Added `finished_at` and `duration_ms` columns to `psi_runs` and `crux_runs` tables, matching the pattern already used by `scans`
- Both scripts capture `Date.now()` before the fetch loop and UPDATE the run row on completion
- Migration is automatic: `ALTER TABLE ADD COLUMN` wrapped in try/catch runs on every startup so existing DBs are upgraded silently
- Duration is printed in the completion summary line: `Duration: N.N min`
- Fixed PSI estimated time: was based on delay-only (700ms/job); now uses 22s/job derived from actual run 3 & 4 data (PSI runs Lighthouse remotely — response time dominates)

### PSI `--errors-only` flag

- `pnpm psi -- --errors-only` retries only site × strategy combos with `status = 'error'` in `psi_results`
- `--new-only` already skipped errors (treated them as done) — `--errors-only` is the complement
- Updated `--new-only` description in usage comment to clarify it skips both successes and errors
- README updated with new flag

### README & scripts

- Commands table now includes all scripts: `dns-check`, `make-prs`, `db:init`, `db:report`, `preview`, `deploy`, `deploy:draft`, `clean`, `purge`
- Added `### pnpm db:init` section documenting the idempotent DB initialisation
- Corrected `make-prs` description: prepares branches and saves PR body for manual submission (does not auto-create PRs)

### PR #2460 — showcase URL updates

- Applied delucis's suggested title change: `eva.town.yml` `title: Eva Decker` → `title: Ky Decker`
- Resolved merge conflict with PR #2459 (both inserted into `blockedOrigins` at the same point); rebased onto main with both entry sets preserved
- Pushed updated branch to fork

## 2026-06-10 (continued 3)

### CrUX page — Astro-only filter

- Restricted CrUX results to sites where `astro_detected = 1` in the latest scan — 528 → 514 sites (14 removed that had CrUX data but no confirmed Astro fingerprint)
- Changed `LEFT JOIN scan_results` to `INNER JOIN` now that the filter requires a matching scan row

### Pagination refactor

- Extracted `renderPagination` into `ShowcasePagination.astro` as an `is:inline` script with signature `(container, total, page, pageSize, onPageChange)` — removes ~80 lines of duplicate CSS and ~30 lines of duplicate JS from `crux.astro`
- `ShowcasePagination` now accepts an `id` prop (default `"pagination"`) so the CrUX page can use `id="crux-pagination"` without a separate component

### README

- Added dedicated sections for `pnpm detect`, `pnpm crux`, `pnpm psi`, and `pnpm db:report` with all flags and options documented

## 2026-06-10 (continued 2)

### CrUX page — table layout polish

- Added `<colgroup>` with explicit `<col>` width elements so `table-layout: fixed` distributes all three device groups identically — previously the colspan group headers caused uneven distribution, making Tablet wider than Desktop and Phone
- Switched to IBM Plex Sans (`var(--font-ibm-plex)`) on the CrUX table; added `table-layout: fixed` to prevent layout shift on sort
- Replaced `min-width`/`max-width` pixel values with `ch`-unit fixed widths (`col-site: 28ch`, `col-ver: 8ch`, metric columns: `col-lcp: 6ch`, `col-inp: 7ch`, `col-cls: 6ch`, `col-cwv: 6ch`)
- Set explicit `width: 25ch` on `.col-group-header` (sum of 4 metric cols) so group headers span exactly their columns
- CWV column: widened to `6ch`, added `padding-inline-end` breathing room before the next group's rule, `font-size: var(--step--2)` to keep ✓/✗ symbols compact
- Removed background colours from metric cells — rating now shown via text colour only (green/amber/red)
- Added `col-lcp`, `col-inp`, `col-cls`, `col-cwv` classes to subheader `<th>` and data `<td>` elements for consistent width application

## 2026-06-10 (continued)

### CrUX page

- Added `/crux/` page showing Chrome UX Report field data for 528 confirmed Astro sites
  - Columns: site, Astro version, Desktop/Phone/Tablet — LCP, INP, CLS, CWV pass
  - Metric cells colour-coded by rating (green/amber/red)
  - Sortable columns: all metrics sort no-data rows to the bottom regardless of direction; CWV sorts pass → fail → no-data
  - Search filter by site name or URL
  - Pagination at 50 per page, matching home page style
  - Note explaining sparse tablet data: iPad + Safari dominance means CrUX tablet coverage reflects Chrome-on-Android usage only
  - Zebra-stripe rows, `border-top` row rules and `2px` column group separators matching home page table style
- Added "CrUX CWV" link to site nav

### UI

- Fixed Astro version column sort: sites with no Astro detected now always group at the bottom regardless of sort direction (ascending or descending)
  - Previously, negating the comparison for descending order also flipped the null-handling, scattering no-version rows to the top
  - Fix uses an explicit rank (0 = detected + version, 1 = detected + no version, 2 = not detected) applied before the directional comparison, using `data-astro` to distinguish "detected but no version" from "not detected at all"

### PSI & CrUX data collection

- Added `scripts/psi.mjs` — PageSpeed Insights script for all confirmed Astro sites from the latest scan
  - Fetches Lighthouse scores (performance, accessibility, best-practices, SEO) for both mobile and desktop strategies
  - Captures lab metrics (LCP, CLS, TBT) and field data from `loadingExperience` (LCP, INP, CLS p75 + CWV category)
  - Writes to new `psi_runs` + `psi_results` tables in `.scan-history.db`
  - Rate-limited at 700ms between requests (~85/min); estimated ~100 min for full run (~2,100 sites × 2 strategies)
  - `--new-only` flag skips already-tested site × strategy combos for safe resume after interruption
  - `--strategy=mobile|desktop`, `--limit=N`, `--dry-run` flags
- Added `scripts/crux.mjs` — Chrome UX Report script for all confirmed Astro sites from the latest scan
  - Fetches 28-day real-user field data (LCP, CLS, INP, FCP, TTFB) at origin level for PHONE, DESKTOP, TABLET
  - Tries bare domain first; falls back to `www.` prefix on 404 (genuine low-traffic sites recorded as `no-data`)
  - Writes to new `crux_runs` + `crux_results` tables in `.scan-history.db`
  - Rate-limited at 500ms between requests (~120/min, safely under 150/min CrUX quota); estimated ~53 min for full run
  - `--new-only` skips site × form_factor combos already fetched today
  - `--form-factor=PHONE|DESKTOP|TABLET`, `--limit=N`, `--dry-run` flags
- Added `pnpm psi` and `pnpm crux` scripts to `package.json`
- Added `.env` with `PAGESPEED_API_KEY` and `CRUX_API_KEY` (gitignored)

### Admin review UI — middleware fix

- Fixed `/admin/api/*` routes returning Astro's 404 page in the local dev server
  - Root cause: Astro's `trailingSlashMiddleware` uses `stack.unshift()` to position itself before all Vite connect middleware; with `trailingSlash: "always"`, it rejects paths without a trailing slash (e.g. `/admin/api/queue`) before our middleware could run
  - Fix: on the `'listening'` event, steal the HTTP server's `'request'` event — capture connect's listeners, remove them, re-register a dispatcher that routes `/admin*` directly to our handler and passes everything else to connect unchanged
  - This bypasses the entire Vite/Astro connect stack for admin routes, making it independent of middleware ordering
- Removed `enforce: "pre"` from the plugin (no longer needed with the HTTP-level intercept)

## 2026-06-10

### Code cleanup

- Deleted unused `src/components/global/Link.astro` (not imported anywhere)
- Removed `astro-icon` from `package.json` (unused dependency)
- Added `.fallowrc.json` — suppresses `@astrojs/compiler-rs` false positive (Astro internal peer dep, not directly imported)

### Refactor (`scripts/detect-cms.ts`)

- Extracted `makeParkedDetector(cms, htmlPattern, hostnamePattern)` helper — eliminates repeated parked-domain detector structure across GoDaddy, Sedo, Dan.com, and Afternic entries
- Split 297-line `main()` into four focused helpers:
  - `ensureShowcaseCache()` — git clone/pull logic for the `.showcase-cache/` directory
  - `processSite()` — per-site fetch, fingerprint, and result assembly (was a complex anonymous arrow in the queue)
  - `printSummary()` — CMS frequency table printed after each run
  - `printChanges()` — diff report comparing current run against previous results

## 2026-05-27 (continued)

### Scan history database

- Added local SQLite scan-history database (`.scan-history.db`, gitignored, never deployed)
- Installed `better-sqlite3` as a dev dependency; approved native build in `pnpm-workspace.yaml`
- New scripts:
  - `scripts/db-utils.ts` — shared `openDb()` / `writeScanToDb()` helpers; auto-creates schema on first use
  - `scripts/db-init.ts` — one-time setup and health check (`pnpm db:init`)
  - `scripts/db-report.ts` — query CLI (`pnpm db:report`)
- `detect-cms.ts` now writes every completed scan to the DB automatically (non-fatal — a DB error never breaks a scan)
- Three tables: `scans` (one row per run), `sites` (stable site registry), `scan_results` (one row per site per scan)
- `pnpm db:report` — default shows scan history table
- `pnpm db:report --errors` — sites that errored in 3+ of the last 5 scans (configurable via `--min` and `--scans`)
- `pnpm db:report --changes` — CMS / Astro changes between the last two scans
- `pnpm db:report --decay` — Astro sites grouped by major version, flags v1–v3 specifically
- `pnpm db:report --site <hostname>` — full per-scan history for one site
- `pnpm db:report --all` — runs all reports in sequence
- Existing `cms-results.json` backfilled as scan #1 on first run

### Sort fix

- Fixed Astro version sort (and all column sorts) in the deployed site: `applyView` now reorders rows in the DOM via `tbody.appendChild` in sorted order before applying show/hide, so visible rows appear in correct sequence rather than original JSON insertion order

## 2026-05-27

### Detection (second pass)

- Added Substack detection via `substackcdn.com` and `substack.com/publish` (`full-site`, high confidence) — catches sites that have redirected their custom domain to a Substack publication
- Type column in results table now shows "Redirected domain" vs "Parked domain" separately — previously both labelled "Parked / Forwarded"

### Detection (first pass)

- Fixed Blocked + Astro version contradiction: when `astroDetected` is true, a "Blocked" CMS label (from a Cloudflare challenge overlay on top of real HTML) is now demoted to Unknown. Previously the fix only applied when `astroVersion` was present — updated to use `astro.detected` so sites with signals but no version number (e.g. 1vps.com) are also corrected. Blocked sites dropped from 179 → 39 across the dataset
- Fixed SvelteKit false positive: `\bsveltekit\b` was matching the word in marketing copy. Removed the bare-word match; SvelteKit is now detected only via `__sveltekit_`, `data-sveltekit-`, and `svelte-announcer`
- Added VitePress detection via `<meta name="generator" content="VitePress ...">` (`static-gen` type)

### UI

- CMS column now shows meaningful status badges instead of internal labels:
  - "Blocked" → **Bot-protected** (yellow) — Cloudflare or similar challenge detected
  - "Error" → **Fetch error** (grey) — site unreachable at scan time
  - "Forwarded" → **Redirected** (blue) — domain redirects to a different hostname
  - Unknown and parked entries show nothing
- Breakdown list now filters to actual CMS/framework types only (`headless-cms`, `page-builder`, `full-site`, `framework`, `static-gen`) — Forwarded, Parked, and Unknown entries no longer appear
- Toolbar: split single "Parked" button into two distinct filters:
  - **Redirected domains** (blue) — filters by `cms === "Forwarded"`
  - **Parked domains** (yellow) — filters genuinely parked/expired domains only

### PR workflow (withastro/astro.build)

- First PR merged: [#2409](https://github.com/withastro/astro.build/pull/2409) — removed 77 sites no longer running Astro (76 confirmed migrations + jak2k.schwanenberg.name per issue #2408)
- All removed domains added to `blockedOrigins` in `scripts/update-showcase.mjs` so weekly CI skips re-checking them
- PR process documented in `REVIEW-NOTES.md`

## 2026-05-20

### Detection

- Broadened Astro signals from 5 to 8, drawing on patterns from [isAstro](https://github.com/OliverSpeir/isAstro) by Oliver Speir:
  - `data-astro-*` attributes (previously only `data-astro-cid-*`)
  - `:where(.astro-*)` CSS selector blocks
  - `astro-` prefixed scoped class names on elements
- Expanded bot-challenge detection beyond Cloudflare: `cdn-cgi/challenge-platform`, `_cf_chl_opt`, `cf-spinner`, sgcaptcha redirect patterns
- Added cookie-collection redirect handling: sites that issue cookies on the initial redirect are now fetched in two passes (manual → collect cookies → follow with cookies), rescuing sites previously seen as bot-blocked
- Added `starlightVersion` extraction from generator meta tag — scraped for all Starlight sites
- Scan diff report: after each full run, prints newly detected Astro sites, sites no longer detected, version changes, and CMS changes compared to the previous results file

### Insights page

- Added Starlight version distribution doughnut chart — groups 241 Starlight sites into recency bands:
  - v1+ / v0.37–v0.39 (recent) / v0.32–v0.36 / v0.28–v0.31 / v0.25–v0.27 / v0.24 and older
- Renamed "No version" label to "unknown" throughout
- Fixed stacked bar chart title: "Submission year vs Astro version in use" (was "vs current version", which implied the latest Astro release)
- Doughnut tooltips now show percentage alongside count
- Switched to single-column chart layout (was two-column grid)
- Consistent frontmatter structure (`meta` object, `Layout` alias) matching `index.astro`

### UI

- Per-row isAstro test link in results table: hovering any row reveals a `test ↗` link that opens `isastro.pages.dev/?url=<hostname>` in a new tab
- Table bottom-border fix: switched `td` from `border-bottom` to `border-top` so the last visible row on any paginated page never shows a trailing rule
- Table key added below results explaining the orange full-site row highlight
- Homepage About section: brief description of what the site does, link to submit to the Astro Showcase, and expandable "About this data" details block

### Bug fixes

- Fixed SvelteKit false positive: `\bsveltekit\b` was matching the word in marketing copy on non-SvelteKit sites (e.g. "deploy SvelteKit apps with ease"). Removed the bare word match; SvelteKit is now detected only via `__sveltekit_`, `data-sveltekit-`, and `svelte-announcer` — all runtime-injected signals that don't appear in body text
- Added VitePress detection (`<meta name="generator" content="VitePress ...">`) as `static-gen` type

### Acknowledgements

- Astro detection logic informed by [isAstro](https://github.com/OliverSpeir/isAstro) — Oliver Speir's standalone Astro detector

## 2026-05-17

### Deployment

- Site live at [astro-what-cms.netlify.app](https://astro-what-cms.netlify.app)

### Detection

- Added JS framework detection: Next.js (Pages Router `__NEXT_DATA__` and App Router `__next_f`, `/_next/static/`), Nuxt (`id="__nuxt"`, `__NUXT_DATA__`, `/_nuxt/`), SvelteKit (`__sveltekit_`, `data-sveltekit-`, `svelte-announcer`), Remix (`__remixContext`, `/_build/entry.client.`)
- Added `framework` CMS type to taxonomy alongside `headless-cms`, `page-builder`, `full-site`, `static-gen`
- Added Starlight as a detected CMS (`static-gen` type); Starlight generator tag now also counts as an Astro signal
- Fixed generator meta tag matching for minified HTML where `content` attribute appears before `name` (e.g. `<meta content="Astro v5" name=generator>`) — replaced regex with `hasGeneratorTag()` using `matchAll`
- Fixed WordPress detection: `wp-content/uploads/` alone no longer triggers `full-site`; only `wp-content/themes/`, `wp-content/plugins/`, and `wp-includes/` confirm a full WordPress render
- Added Cloudflare challenge detection (`cf-mitigated: challenge`, `cf_chl_opt`, "Just a moment" title + `cf-ray` header)

### Astro detection signals

Five independent signals used to confirm Astro:

1. Generator meta tag (`<meta name="generator" content="Astro ...">`)
2. Starlight generator tag (Starlight is Astro-native)
3. `data-astro-cid-*` scoped CSS attributes
4. `/_astro/` asset paths
5. `<astro-island>` element

### Showcase data management

- `pnpm detect` now auto-clones `withastro/astro.build` as a sparse checkout into `.showcase-cache/` on first run; subsequent runs do a `git pull` to pick up new entries
- Sparse checkout scoped to `src/content/showcase/*.yml` only — skips the ~2,600 webp screenshots, halving download size
- Default source path changed from `/tmp/astro-build-showcase` (lost on reboot) to `.showcase-cache/` inside the repo (gitignored, persistent)

### Bug fixes

- Fixed `docs.astro.build` not detected as Astro: the site serves a `<meta http-equiv="refresh">` client-side redirect to `/en/getting-started/` rather than an HTTP redirect. `fetchSite()` now detects meta-refresh tags and follows them with a second request, exposing the real page content

### UI

- Stats cards: total scanned, Astro confirmed, Astro not detected, sites with CMS detected, fetch errors
- Breakdown bar chart showing all identified CMSs (Unknown/Error/Blocked excluded)
- Clickable bar chart rows filter the results table
- Toolbar quick-filters: Starlight, JS Frameworks (filters all `framework` type), Parked, Astro not detected
- Column sorting on Site, Astro version, CMS, and Type columns
- Pagination (50 sites per page, configurable via `showcasePageSize` in `src/config/siteMetadata.ts`)
- Search by site title or URL
- CMS type badges colour-coded by category (blue = headless, purple = page builder, red = full-site, cyan = framework, green = static gen, yellow = parked)
- Orange row highlight for `full-site` rows (sites no longer running Astro)
- "Sites with CMS detected" stat label (was "CMS identified" — ambiguous)
- Removed Categories column from results table

### Refactor

- Decomposed monolithic `index.astro` into three focused components: `ShowcaseTable`, `ShowcaseToolbar`, `ShowcasePagination`
- Shared types extracted to `src/types/index.ts` (`CmsResult`, `ResultsFile`, `CMS_TYPE_LABELS`)
- Pagination styling adapted from real-estate project design system (violet active page, uppercase prev/next)

### Assets

- Added Open Graph social card image (`public/images/social/generic-social-1200x630.png`) — dark background, violet gradient, stats row, CMS type bar strip and category pills
- Source HTML for the card kept at `public/og-card.html` for future regeneration

### Data

- `src/data/cms-results.json` moved to `.gitignore` — it is a generated artefact; run `pnpm detect` to produce it locally
- `sourceDir` field in `cms-results.json` now stored as a project-relative path (e.g. `.showcase-cache/src/content/showcase`) rather than an absolute filesystem path

### Insights page

- New `/insights` page with Chart.js visualisations:
  - Doughnut chart: Astro major version distribution across all detected sites
  - Stacked bar chart: submission year vs current Astro version — shows which cohorts have kept up to date
  - Summary stats: sites on v5+, on v6/v7 (current), still on v1–v3, no version detected
- Chart.js installed as a dependency; data passed server-side via `<script type="application/json">` to avoid `define:vars` encoding issues

### Navigation

- Header uncommented and wired up with site name link and nav
- `HeaderNav` now driven from `siteMetadata.menu` — single source of truth for navigation links
- Astro version column sort updated to use proper semver comparison (fixes `4.9.0` vs `4.10.0` ordering)
- Table column widths fixed with `ch` units and `table-layout: fixed` — no more layout shift when sorting
- Sortable columns show `⇅` indicator by default, switching to `▲`/`▼` when active
- Footer: GitHub repo link and icon aligned right; copyright left

### Analytics

- Added Pandalytics analytics (`netlify/functions/pandalytics.ts`) — tracks Core Web Vitals to Turso via Netlify function
- `Analytics.astro` component added to `BaseLayout`
- Site linked to Netlify CLI for `netlify deploy` with function support
