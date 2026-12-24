# jlp-website

Source for the personal website of Joan López, a freelance web developer, at
[lojopez.dev](https://lojopez.dev). In Spanish and English.

## Tech stack

- [Astro](https://astro.build/) 7, built as a static site
- [Tailwind CSS](https://tailwindcss.com/) v4
- [TypeScript](https://www.typescriptlang.org/)
- [Bun](https://bun.sh/) for packages and scripts
- [Cloudflare Workers](https://workers.cloudflare.com/) to serve the static
  files

## Design

The design is "Color blocks". It lives in a separate repository,
[jlp-website-design](https://github.com/juanlopez4691/jlp-website-design),
together with the design tokens and a spec for every component. The Penpot file
is the visual reference. Components here keep the names used in the design.

## Project structure

```text
src/
├── assets/       images processed by Astro
├── components/   atoms/, molecules/ and blocks/, named like the design
├── content/      page entries in home/ and not-found/ (YAML, one per
│                 language), and long-form pages in pages/<lang>/<slug>.md
├── i18n/         site-wide copy, one file per section in es/ and en/
├── layouts/      the HTML shell
├── libs/         helpers, such as the class merge utility
├── pages/        routes; [lang]/ holds the localized pages
├── styles/       global.css, theme.css (Tailwind theme) and article.css
└── worker.ts     Cloudflare Worker: redirects `/` to the browser language,
                  answers 404 on the 404 page's own paths
public/
├── _headers      response headers, including the CSP
└── robots.txt    crawler rules and the sitemap URL
rift.yaml         dev environment config for rift
```

## Running this site locally

There are two ways to run it: with [Docker](https://docs.docker.com/get-started/),
or directly with [Bun](https://bun.sh/docs) installed on your system.

### Option A: with Docker

1. Install [Docker](https://docs.docker.com/get-started/) (or
   [OrbStack](https://docs.orbstack.dev/) on macOS) and make sure it's running.
2. Clone the repository:

   ```bash
   git clone git@github.com:juanlopez4691/jlp-website.git && cd jlp-website
   ```

3. Make `.test` domains resolve to your machine, for example with
   [dnsmasq](https://formulae.brew.sh/formula/dnsmasq).
4. Install [rift](https://github.com/LucaPipolo/rift), which runs every
   checkout behind one shared HTTPS router:

   ```bash
   brew install lucapipolo/rift/rift
   ```

5. Set up this checkout:

   ```bash
   rift setup
   ```

6. Visit **<https://lojopez.test>**.

The dev server runs with hot reload, so changes show up straight away.

> [!NOTE]
> On the first run, macOS asks for your password once, to trust the local SSL
> certificate.

#### Commands

| Command       | What it does                                      |
| ------------- | ------------------------------------------------- |
| `rift up`     | Start this checkout                               |
| `rift down`   | Stop it, leaving other checkouts serving          |
| `rift setup`  | Rewrite `.env`, then start. Safe to run any time  |
| `rift status` | Everything the router serves, across all projects |
| `rift doctor` | Check the machine, and offer to fix what it finds |

`rift.yaml` holds the project settings: the name, the `lojopez.test` domain,
the `app` service and its port 4321.

#### Running project scripts

The scripts in `package.json` run inside the `app` container, from the
checkout's root. The form is `docker compose exec app <command>`: `app` is the
service name from `compose.yaml`, and the command goes after it.

```bash
docker compose exec app bun run lint
```

| Script         | Run it                | What it does                                       |
| -------------- | --------------------- | -------------------------------------------------- |
| `dev`          | Starts by itself      | The dev server. The container runs it on start     |
| `build`        | In the container      | Run the tests, then build the site into `dist/`    |
| `lint`         | In the container      | Run ESLint                                         |
| `format`       | In the container      | Format the code with Prettier                      |
| `format:check` | In the container      | Check the formatting without changing files        |
| `check`        | In the container      | Type-check the `.astro` and TypeScript files       |
| `test`         | In the container      | Run the tests with `bun test`                      |
| `astro`        | In the container      | The Astro CLI, for example `bun run astro add`     |
| `screenshots`  | In the container      | Shoot the Home blocks next to their Penpot exports |
| `preview`      | On your machine       | Build, then serve `dist/` with Wrangler            |
| `deploy`       | On your machine       | Build and deploy to Cloudflare                     |
| `prepare`      | Runs on `bun install` | Sets up the git hooks. You never run it by hand    |

`preview` and `deploy` start Wrangler. `deploy` needs your Cloudflare login, and
the container only publishes the dev server's port, so run both with Bun on your
machine (see Option B). Run `bun install` there first. Wrangler does not work in
the container either: `node` there is a symlink to Bun, and under Bun it answers
503 to every request. These two scripts are the only ones that need Node on your
machine: `.node-version` sets the version, and fnm reads it.

`screenshots` writes `screenshots/index.html`: each Home block in English at
390, 768, 1024 and 1280 wide, next to its Penpot export from the design repo.
Name blocks to shoot only those, as in
`docker compose exec app bun run screenshots work how`. It needs the dev server
running and the design repo at `~/Projects/personal/lojopez/website/design`,
which `compose.yaml` mounts read-only at `/design`.

GitHub Actions runs these checks too: `.github/workflows/ci.yml` runs `lint`,
`format:check`, `check` and `build` on every pull request to `main` and every
push to `main`, with the Bun version from `packageManager` in `package.json`.
`build` runs the tests first, so CI runs them once.

#### How it works

`rift setup` does the following, and `rift up` repeats the steps that are
still missing:

1. Writes `.env` from `.env.example` (a worktree copies the main checkout's).
   The file is git-ignored and rift rewrites its keys, so don't edit them by
   hand.
2. Creates one Docker network and one shared [Caddy](https://caddyserver.com/)
   container, the router, shared by every rift project on the machine. It
   listens on ports 80 and 443 and serves HTTPS for `lojopez.test` and its
   subdomains with its own certificate. If something else already uses those
   ports, rift says what and stops.
3. Adds the router's certificate to the macOS keychain, once. That's the
   password prompt on the first run.
4. Starts this checkout's `app` container. Every time it starts, it runs
   `bun install --frozen-lockfile` and then the dev server on port 4321.

The container installs its own dependencies in a Docker volume, apart from the
`node_modules` on your machine. You don't need `bun install` on the host to use
Docker.

#### Day to day

- **Logs:** `docker compose logs -f app`
- **Restart:** run `docker compose restart app` after you change
  `package.json`, `bun.lock` or `astro.config.mjs`. The restart installs the
  dependencies again, and the dev server reads the config again. Astro reloads
  its config by itself, but the file change doesn't always reach the container.
- **Commits:** the git hooks run inside the app container, so it has to be
  running. If it isn't, the commit aborts and tells you to run `rift up`.

#### Troubleshooting

| Problem                                                             | What to do                                               |
| ------------------------------------------------------------------- | -------------------------------------------------------- |
| `run rift setup first` from Docker                                  | `.env` is missing. Run `rift setup`                      |
| `Commit aborted. The app container ... not running`                 | Run `rift up`, then commit again                         |
| The page shows an error about a missing module or a disabled option | Restart the container, see above                         |
| `rift up` stops and names what uses port 80 or 443                  | Stop that program, then run `rift up` again              |
| Browser warns about the certificate                                 | Run `rift up`, it trusts the certificate again if needed |
| `lojopez.test` doesn't resolve                                      | Check the `.test` DNS step, or run `rift doctor`         |

#### Git worktrees

Each [git worktree](https://git-scm.com/docs/git-worktree) gets its own
containers, port and domain, so several can run at the same time:

```bash
git worktree add ../jlp-website-my-feature
cd ../jlp-website-my-feature
rift setup
```

That checkout is served at **<https://my-feature.lojopez.test>**, next to
`lojopez.test`: rift drops the `jlp-website-` prefix from the directory name.
A single shared [Caddy](https://caddyserver.com/) router handles HTTPS for all
of them, and `rift down` never stops it (`rift router stop` does).

This lets several AI agents work side by side, each in its own worktree with
its own running instance.

#### Orca

I use [Orca](https://www.onorca.dev/) and create a worktree there for each
feature. Pointing its setup and archive scripts at rift gives every new
worktree a running Docker environment, with no manual step:

| Orca setting                                     | Value                                   |
| ------------------------------------------------ | --------------------------------------- |
| Setup script                                     | The script below                        |
| When to run                                      | Run by default                          |
| Wait for setup to complete before starting agent | On                                      |
| Archive script                                   | `cd "$ORCA_WORKTREE_PATH" && rift down` |

```sh
cd "$ORCA_WORKTREE_PATH" && rift setup && mkdir -p public/downloads &&
  cp -c "$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"/public/downloads/*.pdf public/downloads/
```

Setup starts the worktree's containers before the agent gets to work and copies
the CV PDFs from the main checkout (`cp -c` makes an APFS clone, which takes no
extra space); archive stops them once the worktree is gone. If the main checkout
has no CV PDFs, the copy fails and so does the setup: put them there first.

### Option B: without Docker

1. Install the Bun version in the `packageManager` field of `package.json`.
   Bumping it means bumping the `FROM` of `.docker/bun/Dockerfile` too: CI
   fails when the two differ.
2. Clone the repository and start the dev server:

   ```bash
   git clone git@github.com:juanlopez4691/jlp-website.git && cd jlp-website
   bun install && bun run dev
   ```

The site is served at `http://localhost:4321`, without HTTPS.

> [!CAUTION]
> The git hooks run inside the Docker container, so without it running you'll
> need `git commit --no-verify` to commit.

#### Commands

| Command                | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `bun install`          | Install dependencies                            |
| `bun run dev`          | Dev server at `http://localhost:4321`           |
| `bun run build`        | Run the tests, then build the site into `dist/` |
| `bun run preview`      | Build, then serve `dist/` with Wrangler         |
| `bun run deploy`       | Build and deploy to Cloudflare                  |
| `bun run lint`         | Run ESLint                                      |
| `bun run format`       | Format the code with Prettier                   |
| `bun run format:check` | Check the formatting without changing files     |
| `bun run check`        | Type-check the `.astro` and TS files            |
| `bun run test`         | Run the tests with `bun test`                   |

## Languages

The site is in Spanish (`/es`, the default) and English (`/en`), using
[Astro's i18n routing](https://docs.astro.build/en/guides/internationalization/).
The root `/` redirects to `/es` or `/en`, following the browser language
(always `/es` in `bun run dev`). Any other missing path gets the nearest
`404.html` from Cloudflare (`not_found_handling` in `wrangler.jsonc`), and both
404 pages render `src/layouts/NotFound.astro`.

Only site-wide copy lives in `src/i18n/es/` and `src/i18n/en/`, one file per
section: the header, the footer, the navigation, the language switcher, the meta
tags and the labels of long-form pages. Each `en/` file is typed against its
`es/` counterpart, so a missing or extra key fails the type check.
`useTranslations(locale, section)` returns one section, and the `copySections`
map in `eslint.config.js` keeps each file to its own section plus `navigation`.

Block copy and page copy live in the page entries: each language defines Home
in `src/content/home/<lang>.yaml` and the 404 in
`src/content/not-found/<lang>.yaml`, with the page title, its description and
the ordered blocks with their full copy. The block schemas live in
`src/libs/blocks/`, one file per block, and are strict, so a missing,
misspelled or unknown field fails the build. Blocks take their content as props
and hold no copy.

To add a language, add its code to `i18n.locales` in `astro.config.mjs`, to
`locales` in `src/i18n/index.ts` and to `pickLocale` in `src/worker.ts`, create
its folders with the same files as `src/i18n/es/` and `src/content/pages/es/`,
add `src/content/home/<lang>.yaml` and `src/content/not-found/<lang>.yaml`, and
add it to `src/libs/markdownLanguage.ts`.

## Content pages

Long-form pages, such as the legal pages, are Markdown files in
`src/content/pages/<lang>/<slug>.md`, rendered by
`src/pages/[lang]/[slug].astro`. The frontmatter holds the `title` and the
`updated` date. Pages that translate each other share a `translationKey`, which
links them for the language switcher and the `hreflang` alternates.

## Search engines

`/sitemap.xml` lists every page in both languages, with their translations.
`public/robots.txt` lets search engines crawl everything and blocks AI training
crawlers. To keep a content page out of search results, add `noindex: true` to
its frontmatter: it gets a `noindex` meta tag and leaves the sitemap.

## Security headers

`public/_headers` sets the security headers: a Content-Security-Policy, HSTS
(one year, subdomains included, preload), a Permissions-Policy that turns off
the browser features the site does not use, the usual `nosniff`, referrer and
frame rules, and the cross-origin ones: `Cross-Origin-Opener-Policy` and
`Cross-Origin-Resource-Policy` set to `same-origin`,
`Cross-Origin-Embedder-Policy: require-corp` (the Cloudflare beacon sends
`Cross-Origin-Resource-Policy: cross-origin`, so it still loads), and
`X-Permitted-Cross-Domain-Policies: none`. The deployed HSTS header comes from
Cloudflare's HSTS setting for the zone, and `_headers` mirrors it so
`bun run preview` matches. Check them at <https://securityheaders.com>.

It also caches `/_astro/*` for a year as `immutable`: Astro puts a content hash
in those file names, so a change gets a new URL. Everything else, HTML
included, keeps Cloudflare's default (`max-age=0, must-revalidate`) and is
revalidated on each visit.

Headers from `_headers` apply to the deployed site and to `bun run preview`,
not to `bun run dev`. The `/` redirect, which the Worker builds, copies them
from the page it points to, so `_headers` is the only place that lists them.

## Deployment

The site is built into `dist/` and served as static assets by a Cloudflare
Worker, configured in `wrangler.jsonc`. It uses the custom domain `lojopez.dev`.
`/` and the 404 page's own paths run the Worker (`run_worker_first`);
everything else is served from `dist/`. `/` redirects to the browser language,
and `/404`, `/es/404` and `/en/404` answer the 404 page with status 404. A
missing path gets the 404 page of its language, `/es/…` in Spanish and
`/en/…` in English.

The CV PDFs (`cv-joan_lopez-es.pdf` and `cv-joan_lopez-en.pdf`) are not in git.
Put them in `public/downloads/`, in every checkout and worktree (the Orca setup
script copies them), or `build` (and so `preview` and `deploy`) fails and names
the missing file. The file names come from the CV links in
`src/i18n/<lang>/navigation.ts`. CI sets `ALLOW_MISSING_DOWNLOADS=1` to build
without them and only warns; `deploy` always checks.

```bash
bun run deploy
```

This needs [Wrangler](https://developers.cloudflare.com/workers/wrangler/) to be
logged in to the Cloudflare account that owns the domain.

## AI agents

The repo is set up so AI agents can work on it, each in its own git worktree
(see [Git worktrees](#git-worktrees)).

- `AGENTS.md` holds the project rules for agents: the design source, code
  conventions and git rules. `CLAUDE.md` points to it.
- `.claude/skills/git-commit` is a skill that commits finished work, one topic
  per commit, following the commit rules below.

Commits follow [Conventional Commits](https://www.conventionalcommits.org/),
with no scope, and two extra types: `content` for site copy and `ai` for agent
instructions. [commitlint](https://commitlint.js.org/) checks every message.

### Agent team

Issues are worked by a small team of agents, coordinated through
[Orca](https://www.onorca.dev/):

- **Senior Dev** (Claude Code) writes the spec, checks the work against it and
  opens a draft pull request.
- **Coder** (Pi) implements the spec and commits.
- **PR reviewer** (Claude Code) reviews the pull request cold.
- **Bug reviewer** (Pi) hunts for bugs in risky pull requests.
- **Designer** (Claude Code) answers what the design says and makes the design
  changes in Penpot.

Joan approves the spec and merges the pull request. Roles, work files and the
full flow are in [`.agents/team/README.md`](./.agents/team/README.md).

## License

[MIT](./LICENSE)
