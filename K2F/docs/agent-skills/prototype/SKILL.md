---
name: prototype
description: Use when asked to prototype or compare genuinely different UI directions for one Keys2Fitness component or interaction before choosing one.
license: MIT
disable-model-invocation: true
---

# Compare UI variants

1. Name the user, task, one component and decision. Ask for a target if missing. For a review-only request, describe options without editing files.
2. Inspect the current flow, [UI standards](../../theme-standards.md), screenshots and shared components. Define a measurable success criterion such as reaching the Save button above the keyboard or finding the next review without scrolling.
3. Keep the current design as a baseline. Unless the user specifies a count, build three distinct alternatives. Name the difference in each: information order, grouping, density or input method. A color change alone does not count.
4. Use disposable demo data and an isolated preview outside the production route tree. Show one full-size variant at a time in the same surrounding screen. Provide a labeled, keyboard-accessible picker and instant switching. Keep the fixture, scroll position and test action comparable. Avoid writing to live services or shared user storage.
5. Try each variant on narrow and standard phones, tablet, large text and reduced motion. Check empty data, failure, Back, focus and repeated interactions. Report how to open and switch previews, the tradeoff for each, and actual measurements. Do not claim a selection the user has not made.
6. After selection, move only the chosen behavior into the shared component, remove the temporary picker and unused variants, and repeat the [project checks](../../../AGENTS.md). Update current captures for affected roles.

Adapted from [Emil Kowalski's prototype skill](https://github.com/emilkowalski/skills/blob/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/prototype/SKILL.md) for mobile previews. [License](../ui-skills-LICENSE.txt).
