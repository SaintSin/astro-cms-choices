# Claude Code Instructions — astro-cms-choices

Detects which CMS each Astro showcase site uses, published as an Astro static site at https://astro-what-cms.netlify.app. pnpm only. See `README.md` for the full command list.

## Commands

- `pnpm dev` (background: `astro dev --background`; manage with `astro dev stop|status|logs`)
- `pnpm build`
- `pnpm test` — `node:test`, in `scripts/__tests__/`
- `pnpm biome check` — run before committing
- `pnpm fmt` — oxfmt, for Markdown/MDX
- `pnpm run deploy` — Netlify production (`pnpm run deploy:draft` for a preview). Keep the `run`: bare `pnpm deploy` is a pnpm built-in

## Data

- `src/data/cms-results.json` and `public/images/social/og-*.png` are generated and not committed (`pnpm detect`, `pnpm generate:og-cards`)
- `.scan-history.db` is local only
- `pnpm detect`, `psi`, `crux` and `weekly` are slow and call external sites; run them only when asked

## CSS

- CUBE CSS with cascade layers: `reset → base → theme → components → utilities`
- Layer imports live in `src/styles/style.css`; add new files there
- **Never use `!important`** — solve specificity with layers

## Structure

- `src/components/` — `global/` (layout), `page/`, `schema/` (JSON-LD), `showcase/` (results tables)
- `scripts/` — scanner, data collection and maintenance tools
- `netlify/functions/` — serverless functions
- `@config/siteMetadata.ts` — site configuration
- Always import with the path aliases in `tsconfig.json`
- URLs use `trailingSlash: "always"`; end internal links with `/`

## Constraints

- Remove unused imports and variables
- If TypeScript is added, keep it at 6.0.3 (7.x breaks parts of Astro)
- Allow Baseline Newly Available features; no polyfills, degrade gracefully

## Git

- **Never commit or push unless explicitly instructed**
- **Never use Claude as a contributor** — commits are authored by the project owner only
