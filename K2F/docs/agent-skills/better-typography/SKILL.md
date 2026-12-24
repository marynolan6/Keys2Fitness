---
name: better-typography
description: Use for Keys2Fitness UI text, labels, forms, line breaks, numeric alignment, type hierarchy and large-text accessibility reviews.
license: MIT
---

# Typography for Keys2Fitness

Inspect the actual rendered font and width. Use [the shared standards](../../theme-standards.md) and `textStyles` in `@/theme`. Keep the platform fonts, with the welcome wordmark as the deliberate exception.

- Use `PageTitle` for the page, `section` for group headings, `body` for prose, `label` for controls, `meta` for supporting facts, and `metric` for comparable numbers. A smaller heading should still read as a heading. Let line height grow with the font. Use regular weight or heavier for small text and at least 16 sp for form input.
- Align labels and values on repeatable edges. Give numbers that change in place tabular figures, especially timers, percentages and counts. Keep each value next to its unit. Check the widest plausible number and missing values.
- Keep action labels on one line. Let the row stack first. Move names, counts or explanations outside the action when necessary. Keep the accessible name unambiguous. Test the pending and success labels in the same space. Never truncate an instruction or hide a required action behind a horizontal swipe.
- Let headings, errors, names and paragraphs wrap. If a preview is limited, make its full content available in the detail view. Check actual foreground/background contrast including disabled, tinted and selected states. Avoid shrinking the page or disabling system text scaling to make content fit.
- Inspect a 320 dp phone with 1.5× text, a typical phone, and a tablet. Include a long name, large value, keyboard and an error. Compare roles. Report the screen, failing width, affected text and evidence. Label subjective suggestions as such.

Adapted from [Jakub Krehel's typography skill](https://github.com/jakubkrehel/skills/blob/2c72762dbc0c87b787ee4ec3e8c9de2579e57c5a/skills/better-typography/SKILL.md). [License](../ui-skills-LICENSE.txt).
