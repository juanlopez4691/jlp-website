import css from "@eslint/css"
import js from "@eslint/js"
import astro from "eslint-plugin-astro"
import globals from "globals"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"

/** The one site-wide copy section each file may read, besides `navigation`. */
const copySections = {
  "src/layouts/Main.astro": "meta",
  "src/pages/[lang]/[slug].astro": "contentPage",
  "src/components/atoms/NavLang.astro": "navLang",
  "src/components/blocks/Header.astro": "header",
  "src/components/blocks/Footer.astro": "footer",
  "src/components/molecules/Quote.astro": "quote",
  "src/components/molecules/Slider.astro": "slider",
}

/**
 * Keeps `useTranslations` to a string literal section, and to the sections a
 * file may read: its own, plus `navigation` for the shared links.
 *
 * @param section - The section of the file, or none for the base rule.
 */
const copyRule = (section) => {
  const allowed = section ? [section, "navigation"] : ["navigation"]

  return {
    "no-restricted-syntax": [
      "error",
      {
        selector:
          "CallExpression[callee.name='useTranslations'][arguments.1.type!='Literal']",
        message: "useTranslations: the section must be a string literal.",
      },
      {
        // esquery cannot take a regex inside `:not()`, so this chains one
        // `!=` per allowed section.
        selector: [
          "CallExpression[callee.name='useTranslations']",
          "[arguments.1.type='Literal']",
          ...allowed.map((name) => `[arguments.1.value!='${name}']`),
        ].join(""),
        message: `useTranslations: this file may read only ${allowed
          .map((name) => `"${name}"`)
          .join(" or ")}; the shared links live in "navigation".${
          section ? "" : " Add the file to copySections in eslint.config.js."
        }`,
      },
      {
        selector:
          "ImportSpecifier[imported.name='useTranslations'][local.name!='useTranslations']",
        message: "useTranslations: import it under its own name.",
      },
      {
        selector:
          "ImportDeclaration[source.value='@/i18n'] > ImportNamespaceSpecifier",
        message:
          'useTranslations: import from "@/i18n" by name, not as a namespace.',
      },
    ],
  }
}

/**
 * Class and CSS patterns that break the code rules in AGENTS.md, by name, so a
 * file can allow one.
 */
const forbidden = {
  "2xl": [/(^|[\s:-])2xl:/, "Breakpoints: 2xl is not used."],
  sm: [/(^|[\s:-])sm:/, "Breakpoints: sm is only for the hero."],
  breakpoint: [
    /(?<![\w-])(?!(?<=slider:)min-\[(620|680)px\]:)(min|max)-\[[^\]]*\]:|\[@media/,
    "Breakpoints: the only arbitrary breakpoints are slider:min-[620px] and slider:min-[680px].",
  ],
  clamp: [/clamp\(/i, "Breakpoints: no fluid scaling, so no clamp()."],
  shadow: [
    /(^|[\s:!-])(shadow|ring)([-!\s(:/]|$)/,
    "Colors and fonts: the only shadow is the pinned header's, and focus is an outline, not a ring.",
  ],
  gradient: [
    /(^|[\s:!-])bg-(linear|radial|conic)(-|!|\s|$)|gradient\(/i,
    "Colors and fonts: no gradients.",
  ],
  animate: [
    /scroll-(driven|triggered):\S*(animate-|\[animation:)/,
    "Scroll animations: use scroll-linked or reveal, never animate-* or the animation shorthand.",
  ],
}

/**
 * Reports the patterns in `forbidden` in strings, `@apply` and CSS
 * declarations, and the attributes the CSP blocks. Its option lists the names
 * a file may use.
 */
const codeRules = {
  meta: {
    type: "problem",
    schema: [{ type: "array", items: { enum: Object.keys(forbidden) } }],
  },
  create(context) {
    const allowed = context.options[0] ?? []
    const check = (node, value) => {
      for (const [name, [pattern, message]] of Object.entries(forbidden)) {
        if (!allowed.includes(name) && pattern.test(value)) {
          context.report({ node, message: `${message} See AGENTS.md.` })
        }
      }
    }
    const text = (node) => context.sourceCode.getText(node)

    return {
      Literal: (node) =>
        typeof node.value === "string" && check(node, node.value),
      TemplateElement: (node) => check(node, node.value.raw),
      // The property is read as a class, box-shadow as shadow-, because its
      // colon would make --breakpoint-sm read as the sm variant.
      Declaration: (node) => {
        check(node, `${node.property}-`)
        check(node, text(node.value))
      },
      "Atrule[name='apply']": (node) =>
        node.prelude && check(node, text(node.prelude)),
      JSXAttribute: (node) => {
        const name = text(node.name)
        if (["style", "is:inline", "define:vars"].includes(name)) {
          context.report({
            node,
            message: `CSP: ${name} puts inline code in the page, which the policy blocks. See AGENTS.md.`,
          })
        }
      },
    }
  },
}

const local = { rules: { "code-rules": codeRules } }

/**
 * Escapes a path for the `files` globs, so the brackets of `[lang]` are
 * literal and do not become a character class.
 *
 * @param path - The repository-relative path of the file.
 */
const globPath = (path) => path.replaceAll("[", "\\[").replaceAll("]", "\\]")

export default defineConfig([
  globalIgnores(["dist", ".astro", ".wrangler"]),
  {
    files: ["**/*.{ts,astro}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      globals: globals.browser,
    },
  },
  astro.configs.recommended,
  astro.configs["jsx-a11y-recommended"],
  {
    files: ["src/**/*.astro"],
    rules: copyRule(),
  },
  ...Object.entries(copySections).map(([path, section]) => ({
    files: [globPath(path)],
    rules: copyRule(section),
  })),
  {
    files: ["src/**/*.{ts,astro}"],
    // Copy, not classes: its plain words would read as classes.
    ignores: ["src/i18n/**"],
    plugins: { local },
    rules: { "local/code-rules": "error" },
  },
  {
    files: ["src/components/blocks/HeroBlock.astro"],
    rules: { "local/code-rules": ["error", ["sm"]] },
  },
  {
    files: ["src/**/*.css"],
    plugins: { css, local },
    language: "css/css",
    // Without it, Tailwind's at-rules and variants are parsing errors.
    languageOptions: { tolerant: true },
    rules: { "local/code-rules": "error" },
  },
])
