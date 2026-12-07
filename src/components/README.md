# Components

Rules for the components with moving parts. The rules for every component are
in `AGENTS.md`.

## Slider

- Rows, break and item width (`--slide`) are classes the block passes in
  `trackClass`.
- Two slides in view is the `slide-half` utility, which reads the Slider's
  `--gap` (20px; a block may set its own, as Experience does with 32px), under
  the block's break: `slider:min-[620px]:slide-half` or
  `slider:min-[680px]:slide-half`.
- The stop logic is in `src/libs/slider.ts`, tested in `slider.test.ts`.
- `Quote` also uses `slider:`, to collapse a long quote below `md`.
- A slider is a scroll container, which `view()` would follow, so below `md` it
  reveals once, on its wrapper, and its items use
  `md:motion-safe:scroll-triggered:reveal`.

## Process steps

The `<script>` in `HowBlock.astro` plays the steps with the Web Animations API,
not CSS. `relay` on each `<li>` only hides the arrow until the script draws it.

## Hero claim

The hero `h1` cycles through the sentences of its content entry with a
`<script>` in `HeroBlock.astro`. The frame logic is in `src/libs/decode.ts`,
tested in `decode.test.ts`. Each line is `text-nowrap`, so the `h1` never
changes height.
