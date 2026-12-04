# [reesbomgardner.dev](https://reesbomgardner.dev)

A personal portfolio built with Next.js. All of the copy, projects, experience and links live in typed data files, so the site can be updated without touching a component.

**Stack:** Next.js 16 (App Router), React 19 with the React Compiler, TypeScript, Tailwind CSS v4, Motion, and a hand-written WebGL scene on the home page. Linting and formatting use Biome.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the built site the way Cloudflare does (Wrangler) |
| `npm run typecheck` | Type-check the project |
| `npm run lint` | Lint and check formatting (Biome) |
| `npm run format` | Format all files (Biome) |
| `npm test` | Build, serve and test the production site (Playwright: accessibility, layout, screenshots and interactions at five window sizes, metadata; plus the checks that need no browser) |
| `npm run test:unit` | Only the checks that need no browser (content, project lookups, the pond's simulation); a second or two |
| `npm run test:visual:update` | Save new screenshots after an intended visual change (look at the diff in the report first) |
| `npm run test:mutation` | Mutation testing (StrykerJS) on `lib/` and the pond's simulation: breaks the code on purpose and reports any break no test catches; report in `reports/mutation/` |
| `npm run test:ui` | Watch the tests run, step by step |
| `npm run lighthouse` | Lighthouse (mobile) on the main pages of a running production build; reports in `.lighthouse/` |

## Testing

Screenshots are saved per window size and per system (`tests/visual.spec.ts-snapshots/`), so the ones made on a Mac only compare against a Mac. Before changing how something works, add a test that pins down what it does now, then change it.

## Editing the content

Everything a visitor reads comes from `src/content`. Each file is typed, so the editor will flag a missing or misspelled field, and a project named elsewhere (featured, Working on, a timeline link) must be a real slug. The rest is checked when the site builds or starts (`src/lib/validateContent.ts`), which stops with a plain message if something doesn't add up.

| File | What it controls |
| --- | --- |
| `contact/data.ts` | Name, role, email, location, availability, the contact block's wording, your local time zone (shown in every footer) and `SITE_URL` (used for metadata, the sitemap and canonical links) |
| `socials.ts` | Social links shown in the menu, footer and contact section |
| `home/data.ts` | Home page: hero (statement, availability), the featured projects, About, Working on (keep its month current) and section titles |
| `layout/nav.ts` | Navigation labels and routes; link wording used on several pages (`linkLabels`) |
| `layout/meta.ts` | Each page's title and description for search results and link previews |
| `layout/controls.ts`, `layout/errors.ts` | Spoken labels for shared controls; 404 and error page wording |
| `projects/page.ts` | Projects page title, filter groups and UI labels |
| `projects/data.ts` | The projects themselves |
| `projects/caseStudy.ts` | Wording on every case study page (each case study's content is the project's `caseStudy` block in `data.ts`; projects without one have no page) |
| `background/experience.ts` | Experience timeline entries and section labels |
| `background/education.ts` | Education deck entries and section labels |
| `gallery/*.ts` | Images, captions and descriptions for project and experience galleries |

Images live in `public/` (`public/projects/<project>/`, `public/experience/<id>/`, `public/home/`) and are referenced from the content files by path. `public/og-image.png` is the social preview image (1200×630).

## Project structure

```
src/
  app/          routes, metadata, sitemap, robots, global styles
  content/      all site content (see above)
  components/
    layout/     shell, navbar, footer, theme toggle, page transition
    contact/    the contact block (Home and every footer) and your local time
    errors/     404 and error page parts
    home/ projects/ background/ gallery/ pond/   page-specific components
    ui/         shared primitives (buttons, TextLink, section headers, reveal)
  hooks/        React hooks shared by several components
  lib/          non-React helpers (theme, keyboard, swipe, motion presets,
                entrances, project lookups, content checks)
  fonts/        General Sans and Castoro, loaded with next/font/local
```

Design tokens (colours, radii, shadows), the shared utilities (`page-width`, `page-gutter`, `chip`, the hover rules `link-internal` / `link-external` / `control`, and the `rise` / `reveal` entrance animations) and Castoro's italic stand-in are defined in `src/app/globals.css`. Both themes follow the system setting and can be toggled from the navbar; every animation respects reduced motion.

Moving between pages, the page shrinks into a sheet, is swapped for the next under a cover, and grows back (`src/components/layout/page-transition/`). Back/forward and reduced motion skip it.

## Deploying

The site is built as static files (`npm run build` writes `out/`) and served by Cloudflare Workers (`wrangler.jsonc`). `public/_headers` sets the security headers and `public/_redirects` sends projects without a case study to the Projects page. `npm start` serves `out/` locally the same way Cloudflare does, and the tests run against it. Every push to `main` deploys through Cloudflare's GitHub integration; `npm run deploy` deploys by hand.

## License

All rights reserved. The code is public to read, but the code, writing, photos and designs are not licensed for reuse.
