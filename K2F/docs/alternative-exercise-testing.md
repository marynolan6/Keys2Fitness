# Alternative exercise (K2F-75)

Subtasks: K2F-109 (selection button), K2F-112 (alternative list), K2F-281 (completion state).

## Behavior

- The coach sets one optional alternative per exercise in the workout editor (existing `alternative` field).
- On the client workout screen, an exercise with an alternative shows "Alternative available: <name>" and an **Alternatives** button. Exercises without one show neither.
- **Alternatives** opens a sheet listing the assigned exercise and the alternative, each with instructions (catalog instructions for the alternative when the name matches) and the demonstration section. With no alternative the sheet says so.
- Choosing an option while the workout is running swaps the exercise on the same row (`usingAlternative` on the session exercise). The card, set log, finish review and workout history show the performed name; the card adds "Alternative in place of <assigned name>".
- Switching clears that exercise's logged sets and warns first when sets were logged. Browsing works while paused or not started; switching does not.
- Progress counts the row once, so completing the alternative completes that exercise and the original is not also required.

## Automated checks

`tests/workout-alternative.test.mjs` (included in `npm run test:workouts`): options and empty state, swap/back, set reset, running-only reducer action, progress and finish with the alternative, history name, checkpoint round trip, and rejection of invalid saved choices.

## Verified

`tsc --noEmit`, `npm run lint`, `npm test` (189) and `npm run check:branding` (28 screens) pass. No screen branding changed; the sheet is a modal on the existing workout screen.

## Android emulator run (Nov 29, 2026)

Pixel AVD, Expo Go, Metro started fresh from this checkout. The demo template Upper Body Strength was duplicated, Push-up was set as the alternative for Bench Press, and the workout was assigned to Alex Morgan. Workout storage was restored afterward with the smoke-test bridge. The run used the branch before it was rebased onto `origin/main`, which changed the set-entry UI (the "Use prescribed values" button is gone). The automated checks were rerun after the rebase; the emulator checks were not.

| Check | Result |
| --- | --- |
| ~411 dp: card shows "Alternative available: Push-up" and **Alternatives** | Pass |
| Sheet before Start: lists both options with instructions, switch buttons disabled, notice shown | Pass |
| Running: "Use Push-up" switches the row. Card shows "Push-up" and "Alternative in place of Bench Press" | Pass |
| Set log title and recorded set use "Push-up" | Pass |
| Sheet with a logged set shows the "Switching clears the sets" warning | Pass |
| Paused: browsing works, "Use Bench Press" disabled, notice shown | Pass |
| End workout review and history detail show "Push-up" and its set | Pass |
| 320 dp: card buttons stack full width, sheet readable | Pass |
| 320 dp at 1.5× font: card, sheet and buttons usable. Sheet title and Close sit close together | Pass |
| 800 dp at 1.5× font: card and sheet render. The sheet spans the full width | Pass |
| Close button on the sheet returns to the workout | Pass |

Not run: switching back to the assigned exercise on device (covered by `tests/workout-alternative.test.mjs`), completing all sets and the Finish path (the end-early path was used), Android hardware Back from the sheet, screen reader pass.

## Observations

- On Android the demo video from the first option drew over the sheet header while scrolling at 320 dp. Not checked whether the existing Exercise details sheet does the same.
- History shows the performed name only, with the prescribed target of the assigned exercise. It does not say "in place of Bench Press".
- The switch buttons sit below the demo video, so the client scrolls to reach them.
- Checking a set on an alternative accepts suggested values from the assigned exercise's target (135 lb for Push-up), because the coach prescribes only a name for the alternative.
