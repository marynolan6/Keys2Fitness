This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Required workflow for every code change

Use each skill below whenever you write or modify code, including one-line fixes, tests, scripts, and executable config. Invoke the native skill when available. Otherwise read and apply its linked local file. Paths are relative to this file. Report a blocker if neither route works.

- **Before editing — [Ponytail](.clinerules/02-ponytail.md):** trace the affected flow and identify the smallest complete change using existing code. An active Ponytail plugin or workspace rule supplies this rubric.
- **Before adding code — [pstack: Subtract Before You Add](docs/agent-skills/principle-subtract-before-you-add/SKILL.md):** check whether removing duplication, a redundant branch, or unused indirection in scope solves the problem first. No deletion is required when nothing can safely be removed.
- **After editing — [Thermo-Nuclear Code Quality Review](docs/agent-skills/thermo-nuclear-code-quality-review/SKILL.md):** apply the following two passes to the task’s full diff, including new files, affected callers and tests. Keep each pass brief for small changes.

1. **Simplify the implementation.** Look for duplicated decisions, wrappers with no useful contract, and state that can be derived instead of synchronized. Fix concrete, in-scope findings. Preserve validation, accessibility, persistence guarantees, and coverage; fewer lines alone are not a reason to change working code.
2. **Review the final diff again.** Trace the changed behavior, including failure paths. Check that each simplification removed complexity rather than moving it elsewhere. Run the required checks against the final version.

Before handoff, apply [pstack Unslop](docs/agent-skills/unslop/SKILL.md) to the text you wrote: comments, UI copy, documentation, PR descriptions, and the handoff itself. Cut filler and unsupported claims. Preserve technical meaning, quoted text, and exact commands. If the patch contains no prose, apply Unslop to the handoff.

If pass two leads to more code changes, do one focused follow-up on those edits and rerun affected checks. Stop when there are no material findings; report unresolved issues rather than cycling through cosmetic edits. In the handoff, identify each skill used (native or file), the concrete simplification or reason for retaining the code, and actual verification results. Respect review-only requests. For prose-only changes, apply Unslop and check the diff.

## Theme & Design

- For UI work across both roles, apply [emil-design-eng](docs/agent-skills/emil-design-eng/SKILL.md) for interactions and [better-typography](docs/agent-skills/better-typography/SKILL.md) for text. Use [prototype](docs/agent-skills/prototype/SKILL.md) when the user asks to explore alternatives. Invoke the native skill or read the linked file. The [shared UI rules](docs/theme-standards.md#shared-ui-rules) apply to every screen, sheet and state.
- For changes to forms, data use, storage, external services, billing or published claims, check the [policy review](docs/policy-review.md) and update the matching in-app notice. Use synthetic data for previews and tests.
- For design reviews and handoff, use the [mobile UI learning guide](docs/mobile-ui-design-resources.md) and [1.0.4 visual audit](docs/mobile-ui-design-review.md). The audit's proposals are research; [theme standards](docs/theme-standards.md) remain the approved rules.
- Before calling a UI change done, follow [When to update screenshots](docs/images/README.md#when-to-update-screenshots). Include affected captures in the same change and report the updated paths or why none apply.
- **Required brand and title check on every code change:** follow [Required screen branding](docs/theme-standards.md#required-screen-branding). Every new or modified non-messaging screen, including every tab and its loading/error/empty states, must render exactly one shared `K2FBrand` above a `PageTitle` or `DashboardGreeting`. Use the shared `branding` tokens, preserve the coach label and safe area, and allow large text to wrap. Auth uses the welcome variant. Messages and conversation pages use `PageTitle` without a brand row. Run `npm run check:branding` from `K2F/` before handoff and report the result; for UI work also perform the documented native size and navigation checks.

- **Required for every new or modified screen/component:** use tokens from `src/theme.ts` (`@/theme`) for color, gradient, spacing, radii, typography, touch targets, and layout breakpoints. Do not hardcode colors or duplicate theme values in UI styles. Add genuinely reusable tokens to the shared theme; review impact on all consumers when changing existing tokens.
- Follow the visual hierarchy and blue/white palette in `design-references/`. Use `ThemedBackground` for gradient screens and the shared surface, primary, muted, and border tokens for their content; do not introduce an alternate palette or one-off gradient.
- **Bottom navigation standard:** client and coach layouts share `AppTabBar` and `AppQuickAccessMenu`. Use blue for the active tab and `navigation.inactiveTint` for the others. Show the rounded highlight only while a tab is pressed. Keep four tabs and a dark-blue plus inside the floating white oval. Use `TabScrollView` for end-of-list clearance. At rest, let touches pass through outside the oval. The [quick-access menu](docs/theme-standards.md#bottom-navigation) slides up and stops 8 dp above the oval. Keep the bar's position and shape fixed. Only the centered destinations scroll. The plus becomes a white × on red and closes the menu. Preserve safe areas, reduced motion, keyboard focus, accessible selection and large text.
- Display user-facing measurements in imperial units (feet/inches for height and pounds for weight) unless a story explicitly requires another unit system. Keep conversion at the presentation boundary when backend data uses metric units.
- Use `useWindowDimensions()` and `isCompactLayout(width, fontScale)` for responsive layouts. Let prose wrap and stack controls before their labels wrap. Keep button labels on one line. Use vertical scrolling only. Check 320 dp with 1.5× text, normal phones and tablets.
- Follow [Tappable controls](docs/theme-standards.md#tappable-controls) for every new or modified control. Make it recognizable before it is pressed, give it an accessible role and label, and keep its touch area at least `layout.minTouchTarget` (48 dp) in both dimensions. Check contrast on the actual background and distinguish enabled, pressed, and disabled states.
- **Back navigation:** Use the chevron-only `BackButton` from `@/components/BackButton` with a contextual `accessibilityLabel` and 48 dp minimum target. Use `SectionMasthead` for branded headers and keep Back above the scrolling content in Messaging. Keep native stack Back in minimal display mode where it already provides the action. See [Back buttons](docs/theme-standards.md#back-buttons).
- Before calling a UI story Done: run lint and typecheck; verify the screen on an Android emulator at 320 dp, ~390 dp, and tablet width plus 1.5× font scale; test empty/optional data and navigation/back; document what was actually tested. Mock data does not prove a client-specific assignment: a story requiring the *client's assigned workout* needs an authenticated assignment source or an explicitly agreed prototype-only scope.

## Workout Architecture

- **Required for new or substantially modified workout features:** keep business rules in pure domain functions and application services, and route files focused on presentation and navigation. Extend the existing architecture as the feature is touched; keep unrelated legacy refactors out of the change.
- Use controller hooks and explicit reducer states for workflows involving restoration, validation, saving, retries or coordinated transitions. Follow `useWorkoutSession` / `useWorkoutEditor`; preserve drafts and recorded progress when operations fail, and guard duplicate submissions and stale async results.
- Keep simple presentation state, such as menu visibility or the selected modal, in `useState` when sufficient. Small components do not require their own controller, service or reducer. Introduce an abstraction to separate a concrete responsibility or enable meaningful reuse/testing; avoid adding layers, classes or state libraries solely to match a pattern.
- Services depend on the domain ports in `src/workouts/workoutRepositories.ts`. Domain functions, reducers, services and repository contracts must remain independent of React, React Native, Expo Router, Firebase and AsyncStorage. Keep navigation in the presentation layer and storage primitives in adapters.
- Wire concrete storage, author identity, business clocks/IDs and client-directory implementations in the composition roots. Screens and controller hooks invoke application use cases through these boundaries; business operations must not acquire their own concrete dependencies.
- Handle persisted format changes through explicit validation/migrations in `workoutMigrations.ts`. Preserve existing keys, assignment snapshots and recorded performance; unsupported/corrupt data must not be silently replaced. Keep read-time migrations and writes ordered.
- For workflow changes, run `npm run test:workouts` and add meaningful reducer/application integration coverage, including applicable failure/retry and persistence compatibility cases. Run lint and TypeScript checks, and report what actually passed and any existing failures.
- These Markdown rules guide agent work and code review. TypeScript contracts and tests provide executable checks; dedicated import-boundary lint rules and CI enforcement are follow-up work. Do not claim those automated gates exist until they are configured and verified. See `docs/workout-architecture.md` for examples, scope and the Android smoke driver.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
