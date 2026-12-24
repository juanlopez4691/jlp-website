# AGENTS.md

Instructions for AI agents working in this repository.

## Project

Personal portfolio of Joan López, a freelance web developer, at lojopez.dev.
Static site, in Spanish and English. Astro 7, Tailwind CSS v4, TypeScript and
Bun, served as static assets from Cloudflare Workers.

## Design source

The design is the source of truth. Do not invent layout, sizes or copy.

- Design repo: `~/Projects/personal/lojopez/website/design`. Use this path, not a
  relative one, because worktrees can live elsewhere (Orca puts them in
  `~/orca/workspaces/`). Read `README.md`, `tokens.json`, `text-styles.md` and
  `components/<Name>/README.md` before building a component.
- Penpot: V3 is the design to build, and `07 v3. Home` is the current Home.
  Only the Designer (`.agents/team/designer.md`) changes the Penpot file. Other
  agents ask it what the design says.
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

The Home page is a list of block components, in the same order as `07 v3. Home`.
Before changing a file under `src/`, read the `README.md` in its directory and
in each directory above it, up to `src/`, if there is one: it holds rules for
that area.

## Commands

Run scripts in the Docker container (see `README.md`):
`docker compose exec app bun run <script>`. Before reporting work as done, run
`lint`, `format:check`, `check` (the Astro type check), `test` and `build`.
`screenshots` shoots the Home blocks next to their Penpot exports, to compare a
block with the design; it is not a check.

`lint` also enforces the code rules a pattern can catch (`local/code-rules` in
`eslint.config.js`). An allowed exception has an `eslint-disable-next-line`
comment that says why; `HeroBlock.astro` may use `sm:` anywhere. A test is a
`*.test.ts` file next to the module it tests and uses `bun:test`. `check` does
not flag `Bun`, `process` or `Buffer` in `src/worker.ts` or client scripts,
where they do not exist at runtime.

## Code rules

- **Tailwind-native.** Use default classes and values. Add a custom value only
  when the design needs one and Tailwind has none; it goes in `theme.css`.
  A value with a single use is an arbitrary value instead, such as
  `rounded-[28px]`, with no token.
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
  Chrome triggers only the first of an element's animations, so give each
  triggered animation its own element or pseudo-element. Sliders and the
  process steps reveal differently: see `src/components/README.md`.
- **Hero claim.** Each line of a claim sentence is `text-nowrap`, so it must
  fit 296px at 56px (a 360px phone). See `src/components/README.md`.
- **Smooth scrolling.** `<html>` has `motion-safe:scroll-smooth`, so in-page
  links glide only for users who allow motion. Keep it there, not on blocks.
- **Sliders.** Below `md` a list can be a `Slider`: native scroll with scroll
  snap, and a script only for the dots. Everything that makes it a slider uses
  the `slider:` variant (below `md`, `screen` only, so print keeps the block's
  own layout). Before building or changing one, read `src/components/README.md`.
- **Page transitions.** Pages cross-fade with native cross-document view
  transitions: `@view-transition { navigation: auto; }` once in `global.css`,
  inside `@media (prefers-reduced-motion: no-preference)`, so users who prefer
  reduced motion get none. No client router (`ClientRouter` is JavaScript).
- **Breakpoints are the defaults, and four are used**: base, `md` (768), `lg`
  (1024) and `xl` (1280); between 768 and 1023px the tablet layout applies.
  `sm` and `2xl` are not used, with two exceptions: from `sm` (640) the hero
  buttons sit in a row and the hero claim grows from 56px to 72px, and the
  phone sliders may break at `min-[620px]` (services) or `min-[680px]` (the
  others), always under `slider:`. On purpose, unlike Penpot: the header links
  show from `lg`, not `xl`; the hero image shows from `lg`, where it shrinks
  and the text keeps its width; and the quote block grows from `lg`. There is
  no fluid scaling and no `clamp()`.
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
  prop from its own block order (`resolveBlocks` in
  `src/libs/blocks/resolve.ts`). Never hard-code the color inside a block.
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
- **Long-form pages** (legal pages, later the blog) are Markdown files in
  `src/content/pages/<lang>/<slug>.md`. Before changing them or the Markdown
  plugins in `src/libs/`, read `src/content/pages/README.md`.
- **Languages.** Spanish (default) and English, at `/es` and `/en`, with
  Astro's i18n routing; pages live in `src/pages/[lang]/`. Build links with
  `getRelativeLocaleUrl` from `astro:i18n`. Site-wide copy lives in
  `src/i18n/<lang>/`, one file per section, read with
  `useTranslations(locale, section)`. Blocks hold no copy: each takes its
  content as props from the page entries, `src/content/home/<lang>.yaml` and
  `src/content/not-found/<lang>.yaml`, where an entry sets a block's `id` for
  its anchor and `arrow: false` to turn its arrow off. Long-form pages are the
  one exception. "Languages" in `README.md` covers the rest, and how to add a
  language.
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

One feature or fix per worktree, one worktree per pull request. In the agent
team, `.agents/team/` says which role does each step.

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
   `Senior Dev`, `PR reviewer`, `Bug reviewer`, `Coder` or `Designer`. A PR or
   issue body an agent creates ends with `Agent: <role>` in its attribution
   line.

## Docs

`README.md` explains how to run the site. Update it when a command, a
requirement or the dev environment changes. Update the Structure tree above when
you add, move or remove a directory.
