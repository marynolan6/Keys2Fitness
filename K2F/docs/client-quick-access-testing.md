# Client quick-access navigation

## Floating menu

Choose **Client login** and tap **+**. Compare the [resting bar](images/floating-nav-android.png) with the [open menu](images/quick-access-android.png). The panel stops 8 dp above the bar. Tap **×**, the backdrop, Android Back or Escape on web to dismiss it.

Hold **Log food** and compare its brief tint with the steady highlight on **+**. Release to open the picker. Hold **Recent**. Its [visible face scales to 0.97×](images/press-feedback.png) while the tap area stays fixed. Drag off and release. The filter should return to its original size and stay selected.

1. **Log food** opens today's food picker for the selected demo client. Choose a food, check the meal before saving and use the chevron to return to the picker. To log for a different date, open Nutrition on Home.
2. **Log exercise** opens the active or assigned workout. Pick an exercise, then start or resume. If the timer is running, choosing an exercise opens its sets immediately. Closing the picker leaves a paused workout paused. With no current assignment, check the calendar.
3. **Add check-in** opens [the Progress form](weight-progress-chart.md). Save a weight. Open Check-in history below the chart to edit or delete it. Check the latest weight on Profile.
4. **Add goal** opens the goal form. Cancel and repeat while still on Your goals. Type a target, then try another action. Keep Editing preserves the target. Discard Changes continues to the selected action.
5. Under **Profile**, change [Quick actions](images/quick-action-preferences.png). At least one stays enabled. Check the menu after restarting. Edit the profile name, switch tabs without saving, and return. The last saved name should appear in view mode.
6. In **Messages**, type a multiline draft. Check [the draft and Send above the keyboard](images/message-keyboard.png). Dismiss the keyboard, open and close the menu, and check the draft again.

Android checks covered repeated goal and check-in launches, shortcut persistence after restarting Expo Go, profile cancellation and the [floating bar smoke test](../tests/tab-overlay-smoke.py). Mobile Chromium checks covered check-in edits and deletion, a second demo client, workout start, pause, resume and completion, and the goal and food discard prompts. See the [shared size and dismissal checks](theme-standards.md#bottom-navigation).

## Original Sprint 3 results

Branch: `spencer/sprint-3/client-quick-access-menu`. The results below describe the earlier menu.

### Sprint 3 behavior

- Rounded, white client tab bar; existing Home, Progress, Messages, and Profile symbol names and order are retained.
- Raised center plus button opens a modal menu with Home, Workout, Nutrition, Messages, Progress, and Profile. No logout action.
- Menu header reads the same locally saved profile name as client home. Initials provide an avatar fallback; no coach identity is assumed.
- Workout opens the existing mock assigned workout detail route, matching the client dashboard. This does not introduce an authenticated workout-assignment source.
- Nutrition displays a coming-soon alert because there is no nutrition destination yet.
- Close button, backdrop, and Android Back dismiss the menu without navigating.
- At narrow widths with large system text, tab labels are visually hidden to prevent mid-word wrapping. Icons keep full accessibility labels; the scrollable menu retains full-size text labels.

### Verified on Android

Used Expo Go on the connected Android emulator with the running Metro server.

- Normal phone layout (~411 dp): rounded bar and plus button render; menu opens.
- ~390 dp: menu fits the window with all six rows visible.
- 320 dp / 1.5× font scale: profile name wraps, menu scrolls to Profile, close remains visible, and icon-only tabs fit.
- 800 dp tablet: panel width is capped, tab bar and menu render correctly.
- Home, Messages, Profile, and Progress menu selections navigate and dismiss the modal.
- Workout opens Upper Body Strength; Android Back returns to the dashboard.
- Nutrition displays the coming-soon alert.
- Close, Android Back, and tapping outside the panel dismiss the menu.
- Scroll-through follow-up: replaced the opaque top spacer with transparent scene overlap and darkened the plus button. Checked the scrolled dashboard on the normal phone layout and verified tapping the raised top edge of the button opens the menu.
- Original emulator size, density, and 1.0 font scale restored afterward.

Progress shows its existing signed-out state when opened without an authenticated session.

### Checks

- Changed-file ESLint passes.
- `git diff --check` passes.
- Full-project TypeScript reports existing ScrollView ref errors in `src/app/client/messages.tsx`; no errors in the changed files.
- Full-project Expo lint reports existing errors in login, progress, coach check-ins, and DoorOpeningIntro, plus unused-import warnings.

### Follow-up manual checks

- iOS and web rendering and keyboard/screen-reader focus behavior were not tested.
- Empty stored profile names and profile-storage failures are handled with fallback names but were not injected into the emulator's saved data.
- Recheck navigation with an authenticated client and populated backend progress data.
