/*
 * Shoots each Home block at the widths of the Penpot boards, next to its
 * Penpot export, and writes screenshots/index.html to compare them. Runs in
 * the container: `bun run screenshots`, or `bun run screenshots work how` for
 * some blocks only (header, footer, or a block type from the Home entry).
 */
import { copyFile, mkdir, rm, writeFile } from "node:fs/promises"
import { chromium } from "playwright-core"

// The dev server's port inside the container, from rift.yaml. English, as in
// the Penpot exports.
const site = "http://localhost:4321/en"
const design = "/design/components"
const out = "screenshots"
const widths = { base: 390, md: 768, lg: 1024, xl: 1280 }

const entry = Bun.YAML.parse(
  await Bun.file("src/content/home/en.yaml").text()
) as { blocks: { type: string }[] }
const types = entry.blocks.map(({ type }) => type)
const names = [
  "Header",
  ...types.map((type) => `${type[0].toUpperCase()}${type.slice(1)}Block`),
  "Footer",
]
const keys = ["header", ...types, "footer"]
const wanted = process.argv.slice(2)
const unknown = wanted.filter((key) => !keys.includes(key))
if (unknown.length > 0) {
  throw new Error(
    `Unknown block: ${unknown.join(", ")}. Use: ${keys.join(", ")}`
  )
}
const shots = names.flatMap((name, index) =>
  wanted.length === 0 || wanted.includes(keys[index]) ? [{ name, index }] : []
)

await rm(out, { recursive: true, force: true })
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium-headless-shell",
})
// Reduced motion holds the hero claim, the reveals and the steps at rest.
const page = await browser.newPage({ reducedMotion: "reduce" })

try {
  for (const [size, width] of Object.entries(widths)) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(site, { waitUntil: "networkidle" }).catch(() => {
      throw new Error(`No site at ${site}. Start it with rift up.`)
    })
    // Lazy images below the fold would be blank in a full-page shot, and the
    // dev toolbar would sit on top of a block.
    await page.evaluate(async () => {
      document.querySelector("astro-dev-toolbar")?.remove()
      const images = [...document.images]
      for (const image of images) image.loading = "eager"
      await Promise.all(images.map((image) => image.decode().catch(() => {})))
      await document.fonts.ready
    })
    const parts = page.locator("body > header, main > section, body > footer")
    const count = await parts.count()
    if (count !== names.length) {
      throw new Error(
        `Found ${count} blocks on Home, expected ${names.length}.`
      )
    }
    for (const { name, index } of shots) {
      const box = await parts.nth(index).boundingBox()
      if (!box) throw new Error(`${name} is not rendered at ${width}px.`)
      await mkdir(`${out}/${name}`, { recursive: true })
      // A full-page shot clipped to the block, so the pinned header never covers it.
      await page.screenshot({
        path: `${out}/${name}/${size}.png`,
        fullPage: true,
        clip: box,
      })
      await copyFile(
        `${design}/${name}/${size}.png`,
        `${out}/${name}/${size}.design.png`
      ).catch(() =>
        console.warn(`No Penpot export at ${design}/${name}/${size}.png`)
      )
    }
  }
} finally {
  await browser.close()
}

const rows = shots.map(({ name }) => {
  const pairs = Object.entries(widths).map(
    ([size, width]) => `<h3>${size} · ${width}px</h3>
<div class="pair">
  <figure><img src="${name}/${size}.png" alt=""><figcaption>Site</figcaption></figure>
  <figure><img src="${name}/${size}.design.png" alt=""><figcaption>Penpot</figcaption></figure>
</div>`
  )
  return `<h2>${name}</h2>\n${pairs.join("\n")}`
})
await writeFile(
  `${out}/index.html`,
  `<!doctype html>
<meta charset="utf-8">
<title>Home blocks: site and Penpot</title>
<style>
  body { font-family: system-ui; margin: 2rem; }
  .pair { display: flex; gap: 1rem; align-items: flex-start; }
  figure { margin: 0; flex: 1; min-width: 0; }
  img { max-width: 100%; outline: 1px solid #ccc; }
</style>
${rows.join("\n")}
`
)
console.log(
  `${shots.length} blocks at ${Object.keys(widths).length} widths: ${out}/index.html`
)
