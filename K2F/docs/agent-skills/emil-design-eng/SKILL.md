---
name: emil-design-eng
description: Use when building or reviewing Keys2Fitness screens, shared controls, gestures, transitions, shadows or interaction feedback on native and web.
license: MIT
---

# Design engineering for Keys2Fitness

1. Start with the action a client or coach needs to take. Inspect the running screen at rest, then find the component that owns that action. Check its callers in both roles. Follow [the shared UI standard](../../theme-standards.md).
2. Align titles and cards on `pageContent`. Use `card` or `featuredCard` from `@/surfaces` for standalone groups. A row inside a group rarely needs another shadow. Reserve the hover lift for cards whose entire area opens one destination. Verify corners and shadows in a scrolling list.
3. Use `ActionButton` and `ActionRow` for actions. Keep the hit area stable. Scale the visible face on press, never on mere focus, and restore it on release, cancellation or disable. Keep the tint inside the shape. Use `PulsePressable` for other controls. Navigation has its own steady pressed state.
4. Give each animation a purpose. Prefer immediate feedback for frequent actions, ease out on entry, and exit faster than entry. A menu should appear from its trigger. A dialog should retain its center. Prefer transforms and opacity; measure expandable content at its real width before animating height. Reverse interrupted motions from the current position. Avoid a chain of timers or per-frame React state updates.
5. Try a quick tap, long hold, drag off, repeated activation, keyboard activation, and turning reduced motion on during use. Confirm focus, selection, pending state, cancellation and recovery from errors. Measure frame intervals on the target device using the [motion checks](../../theme-standards.md#motion-and-feedback). State what you measured and what remains untested.

For reviews, show the observed behavior, proposed change and reason. Use a before/after capture when the difference is visual. Ask which interaction to inspect if no target is given.

Adapted for React Native from [Emil Kowalski's design engineering skill](https://github.com/emilkowalski/skills/blob/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/emil-design-eng/SKILL.md). [License](../ui-skills-LICENSE.txt).
