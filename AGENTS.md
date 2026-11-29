# AGENTS.md

Instructions for AI agents working in this repository.

## Project

Personal portfolio of Joan López, a freelance web developer, at lojopez.dev.
Static site, in Spanish and English. Astro 7, Tailwind CSS v4, TypeScript and
Bun, served as static assets from Cloudflare Workers.

## Design source

The design is the source of truth. Do not invent layout, sizes or copy.

- Design repo: `~/Projects/personal/jlp-website-design`. Use this path, not a
  relative one, because worktrees can live elsewhere (Orca puts them in
  `~/orca/workspaces/`). Read `README.md`, `tokens.json` and
  `components/<Name>/README.md` before building a component.
- Penpot file: pages `00 Foundations`, `01 v1. Components`, `02 v1. Home`,
  `03 Content`, `04 v2. Components` and `05 v2. Home`. V2 is the design to
  build: its components are in the asset folder `V2`, and `05 v2. Home` is the
  current Home. The V1 pages are kept for reference and for the components V2
  reuses as they are.
- The Penpot MCP server is `penpot`, in the user config of Claude Code. It
  only works while the Penpot MCP plugin is connected to the file in a browser
  tab that is not suspended. If a call answers "No Penpot instance connected",
  ask Joan to reconnect the plugin.
- If the Penpot MCP tools are not loaded in your session, use
  `/Users/joanlopez/Projects/personal/scripts/penpot.sh` on the host (not in Docker).
  Run it without arguments for usage. Read `high_level_overview` first, then
  send Plugin API code with `penpot.sh code <file.js | ->`. Each call is a new
  session, so `storage` does not persist between calls.
- The design direction is "Color blocks".
- Words matter: a full-width section of the page is a **block**, never a
  "band". Components are grouped as atoms (single elements), molecules (small
  groups with one job) and blocks.

## Structure

```
src/
├── components/   atoms/, molecules/, blocks/ (PascalCase, same name as the design)
├── content/      page entries in home/ and not-found/ (YAML, one per
│                 language), and long-form pages in pages/<lang>/<slug>.md
├── layouts/      Main.astro, the HTML shell, and NotFound.astro, the 404 page
├── i18n/         site-wide copy (header, footer, navigation, language
│                 switcher, slider, quote, meta) and the labels of long-form pages
├── libs/         helpers, such as cn() in utils.ts
├── pages/        routes; [lang]/ holds the localized pages
├── styles/       global.css, theme.css (Tailwind theme) and article.css (long-form text)
├── assets/       images processed by Astro
└── worker.ts     Cloudflare Worker: redirects `/` to the browser language,
                  answers 404 on the 404 page's own paths
public/_headers   response headers, including the CSP
```

The Home page is a list of block components, in the same order as `05 v2. Home`.

## Commands

Prefer the Docker environment (see `README.md`); run scripts in the container:

```bash
docker compose exec app bun run lint
docker compose exec app bun run format:check
docker compose exec app bun run check
docker compose exec app bun run test
docker compose exec app bun run build
```

Without Docker: `bun install`, `bun run dev` (<http://localhost:4321>).

Run `lint`, `format:check`, `check` (the Astro type check), `test` and `build`
before reporting work as done. `lint` also checks the CSS and enforces some of
the code rules below with `local/code-rules` in `eslint.config.js`: the
breakpoints, `clamp()`, shadows and rings, gradients, `animate-*` on scroll
animations, and the `style` and `is:inline` attributes the CSP blocks. An
allowed exception has an `eslint-disable-next-line` comment that says why. `build` runs the tests first and stops if one
fails, so `preview`, `deploy` and CI run them too. A test is a `*.test.ts` file
next to the module it tests and uses `bun:test`, typed by `@types/bun`.
Those types apply to the whole project (`types` in `tsconfig.json`), so `check`
also accepts `Bun`, `process` and `Buffer` in `src/worker.ts` and client
scripts, where they do not exist at runtime.
CI (`.github/workflows/ci.yml`) runs the same checks on every pull request and
on pushes to `main`, and the Bun version lives in `packageManager` in
`package.json` and the Dockerfile's `FROM`, which must match.

## Code rules

- **Tailwind-native.** Use default classes and values. Add a custom value only
  when the design needs one and Tailwind has none; it goes in `theme.css`.
  A value with a single use is an arbitrary value instead, with no token: the
  two radii with no class, 28px and 48px, are `rounded-[28px]` and
  `rounded-[48px]`, the hero claim is `text-[3.5rem]` and `xl:text-[5rem]`,
  and the 404 title is `lg:text-[12.5rem]`.
- **Scroll-driven animations.** Their `@keyframes` go in `theme.css`, outside
  `@theme`, because Tailwind drops theme keyframes that no `--animate-*` uses.
  Gate them with the `scroll-driven:` variant and use the `scroll-linked`
  utility for the shared longhands. Never use an `animate-*` utility or the
  `animation` shorthand with them.
- **Scroll-triggered animations.** A time-based animation that plays once
  when an element scrolls into view uses the `reveal` utility (a
  `timeline-trigger` on `view()`, not `scroll-linked`). Gate it with
  `motion-safe:scroll-triggered:`, never `scroll-driven:`: Chrome 115–144 has
  scroll-driven animations but no triggers, and the variant also skips print.
  On a grid list, stagger the items with `reveal-stagger-2`, `-3` or `-4` (the
  column count at `lg`) on the list. Its `@keyframes` follow the rule above.
  A slider is a scroll container, which `view()` would follow, so below `md`
  it reveals once, on its wrapper, and its items use
  `md:motion-safe:scroll-triggered:reveal`.
  The process steps are played by a `<script>` in `HowBlock.astro` (Web
  Animations API), not by CSS: each number rises out of its rule with its
  step's reveal, then in order each step draws its arrow and lifts once it is
  in view; a step above the viewport is shown at rest. `relay` on each `<li>`
  only hides the arrow until the script draws it. Once a step has played,
  hovering it replays it (the number dips into the rule) and leaving eases the
  lift back.
  Chrome triggers only the first of an element's animations, so give each
  triggered animation its own element or pseudo-element.
- **Hero claim.** The hero `h1` cycles through the sentences of its content
  entry with a `<script>` in `HeroBlock.astro`; the frame logic is in
  `src/libs/decode.ts`, tested in `decode.test.ts`. Each claim line is
  `text-nowrap`, so the `h1` never changes height, and every line of a new
  sentence must fit 296px at 56px (a 360px phone).
- **Smooth scrolling.** `<html>` has `motion-safe:scroll-smooth`, so in-page
  links glide only for users who allow motion. Keep it there, not on blocks.
- **Sliders.** Below `md` a list can be a `Slider`: native scroll with scroll
  snap, and a script only for the dots. Everything that makes it a slider
  uses the `slider:` variant, which is below `md` and `screen` only, so print
  keeps the block's own layout. Rows, break and item width (`--slide`) are
  classes the block passes in `trackClass`. Two slides in view is the
  `slide-half` utility, which reads the Slider's `--gap` (20px; a block may
  set its own, as Experience does with 32px), under the block's break
  (`slider:min-[620px]:slide-half` or `slider:min-[680px]:slide-half`). The stop logic is in
  `src/libs/slider.ts`, tested in `slider.test.ts`. `Quote` also uses `slider:`,
  to collapse a long quote below `md`.
- **Page transitions.** Pages cross-fade with native cross-document view
  transitions: `@view-transition { navigation: auto; }` once in `global.css`,
  inside `@media (prefers-reduced-motion: no-preference)`, so users who prefer
  reduced motion get none. No client router (`ClientRouter` is JavaScript).
- **Breakpoints are the defaults, and four are used**: base, `md` (768), `lg`
  (1024) and `xl` (1280). Do not use `sm` or `2xl`, with two exceptions, on
  purpose: from `sm` (640) the hero buttons sit in a row and the hero claim
  grows from 56px to 72px. The second is the phone sliders: their columns in
  view may break at `min-[620px]` (services) and `min-[680px]` (the others),
  always under `slider:`. Between 768 and 1023px
  the tablet layout applies. The header links show from `lg`, not from the `xl`
  of its Penpot variant, and the hero image from `lg`, where it shrinks and the
  text keeps its width. The quote block grows from `lg`: its marks are 224px
  wide (192 on tablet, 288 on desktop) and its text column 768px (640 on
  tablet, 896 on desktop). There is no fluid scaling and no `clamp()`.
- **Layout.** Blocks are full width. The inner container is
  `max-w-6xl mx-auto` (1152px), with `px-8` below `xl` and `xl:px-0` from `xl`.
  At 1280 the container is exactly 1152 wide, and the margin is the space
  around it. Each block sets its own top padding; the hero's is `pt-6`.
- **Cards.** In every card the last part is pinned to the bottom, whatever the
  length of the content: the pills of a work card (also the secondary ones) and
  the author name and role of a recommendation. Cards in a row share the
  height of the tallest (`h-full`); the card is `flex flex-col` and the text
  above the pinned part is `flex-1` (or the pinned part has `mt-auto`).
- **Buttons.** A light fill (saffron, mint) gets an ink border only where it
  would blend into the block behind it; on a dark block it has none. Keyboard
  focus is `:focus-visible` only: a 2px gap and a 2px outline outside the
  border, mint gap and ink ring on light blocks, ink gap and saffron ring on
  dark blocks. A scroller that touches the screen edges is not a button: its
  outline is inset, or its sides would be off screen. No `box-shadow` or
  `ring-*`, so the focus stays visible in forced-colors mode.
- **Colors and fonts** come from `theme.css`: saffron, coral, teal, mint, navy
  and ink; Familjen Grotesk for display, Figtree for text. Ink is the dark
  text, outline and button color and the footer background; navy is only for
  the facts and stack blocks, the featured quote card, and code blocks and focus
  in long-form text. No gradients, except the scroll fade of long-form
  tables and code blocks, and no emoji. The only shadow is the pinned
  header's, which shows only once the page has scrolled.
- **Text style.** Descriptions in cards and blocks (service card, work card,
  step, principle, job row, regular quote, hero lead) are `text-lg` (18px),
  `leading-normal`; the work card body keeps `leading-relaxed`. The company
  line of a job row is `text-base leading-tight`. Paragraphs inside a quote
  are 16px apart (`space-y-4`).
- **Components.** One Astro file per component, named like the design. Variant
  properties in Penpot become props (`Button` and `WorkCard` take `type`, `Pill`
  takes `kind` and `tone`). Merge classes with `cn()` so callers can override
  them. Text
  comes in as props or slots; components hold no copy.
- **Section arrow.** A block that has the arrow takes the color of the block
  above it as a prop (`arrow`: `saffron`, `coral`, `teal`, `mint` or `navy`; no
  prop means no arrow), so the block can follow any other. The page sets the
  prop from its own block order. Never hard-code the color inside a block.
  Tailwind only sees complete class names, so map each color to its class in a
  lookup object and do not build class names from strings. A block's background
  is `blockBackground(<type>)`, never a hand-written `bg-<color>`. Its text,
  buttons and focus colors still assume that color, so changing a color constant
  means checking them too.
- **Accessibility.** Semantic HTML, a visible focus state, alt text on images,
  and the `jsx-a11y` lint rules must pass.
- **CSP.** The policy in `public/_headers` allows only same-origin styles,
  images and fonts. No inline `<style>` or `<script>`, no external hosts, no
  third-party scripts. `astro.config.mjs` keeps stylesheets as separate files
  for this reason. The one exception is the Cloudflare Web Analytics beacon,
  which Cloudflare injects: `script-src` allows
  `https://static.cloudflareinsights.com`, and `connect-src 'self'` lets it
  report to `/cdn-cgi/rum`.
- **Long-form pages** (legal pages, later the blog) are the one exception to
  copy living in `src/i18n/`: each is a Markdown file in
  `src/content/pages/<lang>/<slug>.md`, with `title` and `updated` in the
  frontmatter (and `noindex: true` to keep a page out of search engines after
  launch, as the `content-test` reference pages do), and `src/pages/[lang]/[slug].astro`
  renders it inside `Content`.
  Pages that translate each other share a `translationKey` in the frontmatter,
  which gives them their `alternate` links and the target of the language
  switcher.
  The h1 and the "last updated" line come from the frontmatter, so the body
  has no h1. It starts at the first h2, or at an intro paragraph above it.
  What Markdown cannot write (definition lists, table and figure captions, a
  blockquote attribution) is raw HTML in the file.
  Three plugins handle Markdown, and none sees raw HTML.
  `src/libs/markdownScrollable.ts` wraps tables in `.table-scroll`, adds
  `tabindex` to tables and code blocks, and moves column alignment to classes,
  so a raw table needs its own wrapper and a raw `pre` its own `tabindex`.
  `src/libs/markdownLanguage.ts` gives external Markdown links a new tab and the
  `navigation.newTab` hint, and translates the footnote labels, so a raw external
  link needs its own `target`, `rel` and hint.
  `src/libs/markdownHeadingIds.ts` gives each heading an accent-free id, in the
  style of a WordPress slug, so a raw heading needs its own unique id. Its test
  runs with `bun run test` and on every build.
  `article.css` draws the icon of the `IconExternalLink` atom on any link with
  `target="_blank"`. Syntax
  highlighting stays off for the CSP. The page copy is `contentPage`, because
  the title comes from the frontmatter. Astro
  caches rendered content: after changing a plugin, delete
  `.astro/data-store.json` and `node_modules/.astro/data-store.json`.
- **Languages.** Spanish (default) and English, at `/es` and `/en`, with
  Astro's i18n routing. `/` and the 404 page's own paths (`/404`, `/es/404`,
  `/en/404`) run the Worker (`src/worker.ts`), set in `run_worker_first`. `/`
  redirects with a 302 to the first language in the browser's
  `Accept-Language` that the site has (Catalan reads Spanish), otherwise to
  `/en`. The three 404 paths are served from `dist/` through the `ASSETS`
  binding with status 404, because the built `404.html` files are otherwise
  reachable with a 200. Any other missing path never reaches the Worker:
  `not_found_handling: "404-page"` in `wrangler.jsonc` serves the nearest
  `404.html` with status 404, so `/es/<missing>` gets `src/pages/[lang]/404.astro`
  in Spanish and `/en/<missing>` in English. A path with no language prefix gets
  the root `404.html`, built from `src/pages/404.astro` in English. Both pages
  render the `src/layouts/NotFound.astro` template. Cloudflare only finds a flat
  `<lang>/404.html`, which is why `astro.config.mjs` sets
  `build.format: "preserve"`. In `bun run dev` no Worker runs, `/` goes to
  `/es`, and `src/pages/404.astro` answers every missing path, so
  `/es/<missing>` shows the English 404 there too. Pages live in
  `src/pages/[lang]/`.
  Only site-wide copy lives in `src/i18n/es/` and `src/i18n/en/`, one file per
  section (header, footer, navigation, language switcher, slider, quote, meta
  and `contentPage`), and each `en/` file is typed against its `es/` counterpart,
  so keys cannot drift: the `es/` file exports its shape as `<Name>Copy`
  (`HeaderCopy`) and the `en/` file uses it. `useTranslations(locale, section)`
  returns one section. The `copySections` map in `eslint.config.js` keeps it to
  the section each file may read, plus `navigation` for the shared links.
  Blocks hold no copy: each takes its content as props.
  Block copy and page copy live in the page entries,
  `src/content/home/<lang>.yaml` and `src/content/not-found/<lang>.yaml`, with
  the title, the description and the ordered blocks with their full copy. Each
  block type has a Zod schema in `src/libs/blocks/`, one file per block, and
  they are strict, so a missing, misspelled or unknown field fails the build.
  `getHomePage(lang)` in `src/libs/home.ts` reads the entry and checks that each
  `navigation.sections` key matches a block id on Home. `resolveBlocks` in
  `src/libs/blocks/resolve.ts` computes the arrow of each block from the block
  order. An entry sets a block's `id` for its anchor, and `arrow: false` to
  turn its arrow off.
  `getNotFoundPage(lang)` reads the 404 entry.
  Build links with `getRelativeLocaleUrl` from `astro:i18n`. Adding a language
  means updating `astro.config.mjs`, `src/i18n/index.ts` and `pickLocale` in
  `src/worker.ts`, creating its folders with the same files, here and in
  `src/content/pages/`, adding `src/content/home/<lang>.yaml` and
  `src/content/not-found/<lang>.yaml`, and adding it to
  `src/libs/markdownLanguage.ts`.
- **Comments.** Only where the code cannot explain itself, and then why, not
  what or how. In scripts and TypeScript, a comment inside code is `//` on
  each line, however many lines it takes. A doc comment on a declaration is
  `/** */`, and a note that opens a script may be a `/* */` block. CSS and
  Astro markup have only block comments.
- **Tests.** A test must fail when the code it covers is broken. Check it by
  breaking the code. Code that no test and no caller needs is removed, not
  tested.

## Git

- Agents may commit, on their own branch in their own worktree. Use the
  `git-commit` skill. Never commit to `main` or merge into it. Rebasing your
  own branch onto `origin/main` is fine.
- Conventional commits, enforced by commitlint: no scope, and the extra types
  `ai` and `content` exist.
- One topic per commit. Concise, human-readable message, no "and", no body.
- The hooks (Husky) run inside the checkout's Docker container. If it is not
  running, start it with `rift up`. Never use `--no-verify`; if a hook
  fails, fix the cause or report it.
- Do not touch `.env`, `bun.lock` or `dist/` by hand.

## Workflow

One feature or fix per worktree, one worktree per pull request.

1. **Worktree.** From the main checkout, unless you are already in a worktree
   that is not `main`:

   ```bash
   git worktree add ../jlp-website-<topic> -b <type>/<topic>
   cd ../jlp-website-<topic>
   rift setup
   ```

   `<type>` is a commit type (`feat`, `fix`, `docs`, `ai`, ...) and `<topic>` is
   short and in kebab-case, such as `feat/header`. The site runs at
   `https://<topic>.lojopez.test`, because the directory name drops the
   `jlp-website-` prefix.

2. **Work and commit** as described above.
3. **Pull request.** When the checks pass, push the branch and open a draft PR
   against `main` with `gh`:

   ```bash
   git push -u origin <type>/<topic>
   gh pr create --draft --base main --title "<type>: <subject>" --body-file <file>
   ```

   The title follows the commit rules. The body is short: what changed, how
   you checked it (the commands and the breakpoints you compared with Penpot),
   and open questions or decisions the spec did not cover. End it with the
   agent attribution line. Never merge the PR, and report its URL.

   Agents post under Joan's `gh` login, so what an agent writes on GitHub must
   be told apart from what Joan writes. Every comment, review and reply starts
   with the line `**Agent: <role>**` and a blank line, where `<role>` is
   `Senior Dev`, `PR reviewer` or `Coder`. A PR or issue body an agent creates
   ends with `Agent: <role>` in its attribution line.

## Docs

`README.md` explains how to run the site. Update it when a command, a
requirement or the dev environment changes.
