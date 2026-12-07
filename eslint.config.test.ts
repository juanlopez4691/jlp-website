import { expect, test } from "bun:test"
import { ESLint } from "eslint"

const eslint = new ESLint()

/** Counts the code-rules errors ESLint reports on `code`, as if it were `filePath`. */
const errors = async (code: string, filePath: string) => {
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages.filter(({ ruleId }) => ruleId === "local/code-rules")
    .length
}
const markup = (classes: string) => `<div class="${classes}"></div>`
const block = "src/components/blocks/Test.astro"

test("reports classes that break a code rule", async () => {
  for (const classes of [
    "2xl:px-0",
    "max-sm:hidden",
    "min-[500px]:flex",
    "slider:min-[500px]:flex",
    "md:max-[900px]:hidden",
    "[@media(min-width:400px)]:flex",
    "w-[clamp(1rem,2vw,3rem)]",
    "shadow",
    "md:shadow-lg",
    "focus:ring",
    "ring-2",
    "shadow/25",
    "[box-shadow:0_0_1px_red]",
    "bg-linear-to-r",
    "scroll-driven:animate-spin",
  ]) {
    expect([classes, await errors(markup(classes), block)]).toEqual([
      classes,
      1,
    ])
  }
})

test("allows the classes the rules allow", async () => {
  for (const classes of [
    "px-0 outline-2 min-w-[20px] max-w-6xl",
    "slider:min-[620px]:slide-half slider:min-[680px]:slide-half",
  ]) {
    expect([classes, await errors(markup(classes), block)]).toEqual([
      classes,
      0,
    ])
  }
})

test("allows sm: only in the hero", async () => {
  expect(
    await errors(markup("sm:flex-row"), "src/components/blocks/HeroBlock.astro")
  ).toBe(0)
  expect(await errors(markup("sm:flex-row"), block)).toBe(1)
})

test("reports the attributes the CSP blocks", async () => {
  for (const code of [
    '<div style="color: red"></div>',
    "<script is:inline>console.log(1)</script>",
    "<script define:vars={{ a: 1 }}>console.log(a)</script>",
  ]) {
    expect([code, await errors(code, block)]).toEqual([code, 1])
  }
})

test("reads CSS declarations and @apply", async () => {
  const sheet = "src/styles/test.css"
  expect(await errors(".a { box-shadow: 0 0 1px red; }", sheet)).toBe(1)
  expect(await errors(".a { filter: drop-shadow(0 0 1px red); }", sheet)).toBe(
    1
  )
  expect(await errors(".a { @apply shadow; }", sheet)).toBe(1)
  expect(
    await errors(".a { background: linear-gradient(red, blue); }", sheet)
  ).toBe(1)
  expect(await errors(".a { color: red; }", sheet)).toBe(0)
})

test("skips the copy in src/i18n", async () => {
  expect(
    await errors(
      'export default { a: "a ring of shadow" }',
      "src/i18n/en/test.ts"
    )
  ).toBe(0)
})
