# Long-form pages

Each page is `<lang>/<slug>.md`, rendered inside `Content` by
`src/pages/[lang]/[slug].astro`. They are the one exception to copy living in
`src/i18n/` and the page entries.

- **Frontmatter:** `title` and `updated`; a `translationKey` shared by pages
  that translate each other (their `alternate` links and the language
  switcher's target); `noindex: true` keeps a page out of search engines, as the
  `content-test` pages do.
- **Body:** the h1 and the "last updated" line come from the frontmatter, so the
  body starts at the first h2, or at an intro paragraph above it.
- **Raw HTML:** what Markdown cannot write (definition lists, table and figure
  captions, a blockquote attribution) is raw HTML, which the Markdown plugins in
  `src/libs/` do not see. A raw table needs its own `.table-scroll` wrapper, a
  raw `pre` its own `tabindex`, a raw external link its own `target`, `rel` and
  `navigation.newTab` hint, and a raw heading its own unique id.
- **Highlighting:** syntax highlighting stays off for the CSP.
- **Cache:** Astro caches rendered content. After changing a plugin, delete
  `.astro/data-store.json` and `node_modules/.astro/data-store.json`.
