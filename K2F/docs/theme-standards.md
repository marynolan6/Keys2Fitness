# Theme standards

Use the shared blue/white palette, screen gradient, typography, spacing, radii, and touch-target tokens from `src/theme.ts`. App screens use `ThemedBackground`; reusable visual rules belong in the theme rather than role-specific copies.

## Shared UI rules

Apply these rules to both roles, including auth, dialogs, loading, empty and error states. Start with the [UI skills](../AGENTS.md#theme--design) and review [policy implications](policy-review.md) when the content or data flow changes.

- **Alignment.** Use `pageContent` for the page column. The normal outer gutter, gap between cards and inset for card text are each 16 dp. Align headings, cards and the tab bar on the same outer edges. Align field labels, metrics and descriptions on a second edge inside the card. `featuredCard` includes the width of its blue stripe in that inset. Keep rows inside a group flat.
- **Depth.** Use `card` from [`@/surfaces`](../src/surfaces.ts), or `cardSurface` when the children supply padding. The [shadow reference](https://www.instagram.com/reel/DhSVYPSBe-G/) uses 8% black, 2 right, 4 down, 12 blur and zero spread. Android 7 and 8 use elevation instead. On web, set `card` on `PulsePressable` for a whole-card action. Pointer hover uses 16% black, 16 blur and 1.01× scale over 300 ms. Touch has no hover state. Reduced motion keeps the shadow change but skips the zoom and transition.
- **Color.** Keep blue shades at 200° hue. Vary lightness and saturation. White and black are neutral. Success greens and destructive reds each keep their own hue and a text or icon cue. `ThemedBackground` uses precomputed eased stops in `gradients` for the screen, home and welcome variants. Do not replace them with a two-color linear ramp.
- **Type.** Use `textStyles` for page, section, metric, body, label, meta and eyebrow roles. Use tabular digits for changing numbers and timers. Use at least 16 sp for inputs. Let prose and headings wrap with system text size. Keep action labels on one line, including the busy and saved states. Stack whole controls, shorten verbs or put long names in the surrounding content. Keep full context in the accessible name.
- **Reflow.** Use `isCompactLayout` to stack actions and columns. Scroll vertically. Check the first and last control, including the last day of the month, without horizontal swipes. Verify that the keyboard, bottom bar and scroll edges do not hide actions. Test with a long name, large numbers and missing data. A clipped screen is not a fix for overflow.

## Tappable controls

- **Make the action visible before the first tap.** Use a filled or outlined button, an underlined text link, or a labeled action row with a familiar icon. A pressed state alone does not tell someone where to tap. Use a visible text label when the icon's meaning is ambiguous. See the [U.S. Web Design System button guidance](https://designsystem.digital.gov/components/button/#usability-guidance).
- **Size the icon and its target separately.** Use at least `layout.minTouchTarget` (48 × 48 dp) for the whole control, with `spacing.sm` (8 dp) between adjacent controls where possible. Use a recognizable symbol instead of punctuation for icon-only buttons. The nutrition day selector uses 32 dp arrows. See [Android's touch-target guidance](https://support.google.com/accessibility/android/answer/7101858?hl=en).
- **Check contrast in context.** Normal-size text needs at least [4.5:1 contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Icons and visual cues needed to identify an enabled control or its state need at least [3:1 against adjacent colors](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Use a solid background when a gradient makes contrast unreliable.
- **Make states match behavior.** Show press feedback, preserve visible keyboard focus, and give each control an accessible role and action label. If an action is unavailable, distinguish it visually, disable activation, and expose the disabled state to assistive technology. Check the default, pressed, and disabled states at narrow width with large text.
- Use [`ActionButton`](../src/components/ActionButton.tsx) for primary, secondary and destructive actions. Keep the visible fill at least 40 dp high and the tap area at least 48 dp high. Let both grow for larger text. A single full-width action uses an oval inset 8 dp on each side. Use `ActionFace` inside a card that already handles the press.
- Wrap related buttons in `ActionRow`. Buttons on the same line share the available width, with 12 dp corners and an 8 dp gap. If a button needs a line of its own, it fills the row as an oval. Use `inline` for a short action beside other content, such as **Edit** in a profile header. It gets 12 dp corners and a minimum width of 72 dp. Back and selection controls keep their outlines.
- The workout timer sets `paired` on `ActionRow` from the session state. [Resume and its companion button](images/workout-paused.png) use 12 dp corners from the first frame, even when large text puts them on separate lines. A single timer action stays oval.

[Android examples: assignment, profile and goal actions](images/action-rows.png). At 390 and 800 dp, the assignment and goal shortcuts fit side by side. At 320 dp with 1.5× text, both pairs stacked. The shorter **Edit** and **Delete** actions still fit together on a goal.

![Nutrition date selector with an outlined Previous day button and a muted Next day button on Today](images/nutrition-date-controls.png)

On Android, both date buttons measured 50 × 50 dp at 320 dp with 1.5× text, 390 dp and 800 dp. The enabled arrow has 8.23:1 contrast against white. On an earlier date, **Today** returns to the current day. Its accessible name is **Back to Today**. Next day is disabled on the current day.

## Motion and feedback

[See the check-in confirmation, coach's note and quick access on Android](images/motion-and-actions.png).

- An enabled `ActionButton` scales its visible `ActionFace` to 0.97× over 80 ms on press. Release or cancellation restores 1× over 140 ms. Keep its 48 dp hit area and focus outline fixed. Filters, inline actions, `BuilderButton` and the action inside the workout card use the same face. Disabled actions and reduced motion skip the scale. Back, menu rows and tab navigation use their own feedback below.
- Target the display refresh rate. Treat gaps over 41.7 ms during continuous motion as a miss against the 24 fps minimum. Prefer native transform and opacity transitions. Measure a production-mode build during repeated presses, panel reversals and menu open/close. Inspect consecutive presentation times or frame completions within each animation, exclude idle time between gestures and report the device, sample and worst gap. An emulator sample cannot guarantee a minimum on other devices.
- Keep the original `ActionButton` label in place for layout. Pass `saving` while the write is pending and `success` with [`useSaveConfirmation`](../src/hooks/useSaveConfirmation.ts) after it succeeds. **Saving…** and **Saved** must not resize either button or change how the row wraps. Pulse the green fill for 460 ms. Show **Saved** for 900 ms without a checkmark and block repeat taps. On failure, keep the draft and show the error.
- In the [food picker](images/food-button-feedback.png), **Save food** pulses green. Keep the disabled **Saved** label after the pulse. Offer **Remove** in Saved foods.
- On [Your goals](images/goal-save.png), show the same confirmation for Save goal and Update goal before closing the editor.
- Use [`PulsePressable`](../src/components/PulsePressable.tsx) for menu rows, Back, tappable cards and custom controls. `ActionButton` already uses it. On press or pointer entry, the [fill fades back over 340 ms](images/press-feedback.png). Use `colors.pressTint` on light backgrounds and the matching pressed color on filled buttons. Keep the tint inside the visible shape. Scale the action label with its fill. Keep the outer target fixed.
- Keep keyboard focus and selected filters visible. Disabled controls skip the pulse. With reduced motion on, show a steady tint while pressed. The four bottom tabs and the center + or × always use a steady pressed color.
- Use [`Expandable`](../src/components/Expandable.tsx) for a coach's note, optional measurements, nutrition details and template actions. Leave the control in place and reveal the content below it. The panel measures the full content at the current width. Opening takes 230 ms and closing takes 170 ms. A second tap can reverse the transition.
- Keep progress labels current while a changed bar catches up over 150 ms.
- The quick-access menu opens over 300 ms, slowing as it settles above the oval. It closes in 170 ms. Use one progress value for the panel, backdrop and button so the plus rotates 45 degrees and turns red as the panel rises.
- [`MotionProvider`](../src/components/Motion.tsx) follows the system setting, including changes while the app is open. Import `Modal` from that module for sheets and dialogs. With reduced motion on, skip the slide, rotation or pulse. Keep the text, color and workout completion checks.

## Back buttons

Use the shared [`BackButton`](../src/components/BackButton.tsx) on client and coach screens and detail sheets. Show only the chevron. Give the button a contextual Back label for screen readers and a touch target of at least 48 × 48 dp. `SectionMasthead` places it beside the brand. `SheetHeading` places it beside the sheet title. In Messaging, keep it at the leading edge of the fixed header so scrolling, search and typing never move it offscreen.

```tsx
<SectionMasthead coach backLabel="Back from video review" onBack={goBack} />
// Without a masthead, such as a conversation or a history detail sheet:
<BackButton accessibilityLabel="Back to workout history" onPress={closeDetail} />
```

The caller owns navigation. Return to the entry screen with the same client or list filter. With no history, the Messages tabs return to their role’s Home; a coach thread returns to its named source or the inbox. A sheet's Back action dismisses the detail. Keep native stack Back in minimal display mode where available. Close, Cancel, date steppers and **Today** are distinct actions. Verify a normal entry and a direct entry, plus the full button and wordmark at 320 dp with 1.5× text.

[Client chat](images/client-messages.png) · [Coach inbox and conversation](images/coach-messages.png) · [Coach video review masthead](images/video-review-back.png)

## Reading lists on small screens

- In the coach inbox, keep the date below the preview at every width so it does not squeeze the client's name. Show the time for today's messages and a day or date for older previews. Both conversations start a new timestamp group at local midnight or after a gap longer than 30 minutes.
- In [check-in history](images/check-in-history.png), keep the date beside the weight. Give measurements and notes the full width below them. Include the date and weight in the accessible Edit and Delete labels and in the deletion prompt.
- These layouts follow [W3C guidance on reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) and the [GOV.UK summary list guidance on row actions](https://design-system.service.gov.uk/components/summary-list/#adding-actions-to-each-row). Check a narrow layout with large text, an entry without measurements or notes, and a search with no matches.

## Keyboard and forms

Keep the header and composer outside the scrolling conversation in [`MessageThread`](../src/messages/MessageThread.tsx). The [draft and Send button](images/message-keyboard.png) sit above the keyboard. Hide the tab bar and remove its scroll clearance while typing. Restore the bar when the keyboard closes. Use [`KeyboardViewport`](../src/components/KeyboardViewport.tsx) for Android and mobile web, and automatic keyboard insets for iOS forms. In the [food editor](images/food-editor-keyboard.png), keep the footer above the keyboard and scroll the active input into view when focus or layout changes.

Leaving Profile has the same effect as Cancel for unsaved edits. The [Quick actions switches](images/quick-action-preferences.png) save separately when toggled. For a goal, check-in, food or workout draft, preserve the choice to keep editing or discard changes when navigating away.

On Android, the Messaging chevron measured 48 × 48 dp at 390 and 800 dp and at 320 dp with 1.5× text. The draft and Send stayed above the keyboard. Mobile Chromium checks at the same widths simulated the keyboard by reducing the visual viewport height.

## Required screen branding

Every new or modified client and coach tab, section, and detail screen must show one [`K2FBrand`](../src/components/K2FBrand.tsx) at the top of its content, before the page title or greeting. This applies to loading, empty, error, and unavailable-item views as well as populated screens. Use [`BrandedPage`](../src/components/BrandedPage.tsx) for a simple page; it supplies the brand, heading, scroll area, and safe spacing. A screen with a custom scroll container places `K2FBrand` itself.

- **Welcome and account creation:** `variant="welcome"` centers the larger mark above the serif name, with a white form card on the shared gradient. This follows the welcome-screen design reference.
- **Section header:** use the bundled `assets/images/K2F-Logo.png` beside `KEYS2FITNESS`. Pass `coach` for coach routes, including client detail views opened by a coach. The shared header uses a 40 dp mark and an 18 sp base wordmark. Allow system font scaling and wrapping. Do not shrink, crop, or create a separate logo for a tab.
- **Placement and accessibility:** keep the logo clear of the status bar and notches. A native navigation bar may sit above it. The logo and name form one accessible image called `Keys2Fitness` or `Keys2Fitness, coach`. Use the shared `PageTitle` for the main heading or greeting. It supplies heading semantics and wraps long titles. Section headings inside cards remain ordinary headings.
- **Messaging exception:** the Messages tabs and individual conversations show the list title or participant name instead of a brand row. Redirects have no screen content, and task dialogs do not repeat their parent screen's header. Keep the brand out of the bottom tab bar.
- **Dashboards:** use `DashboardGreeting` with the device's local clock: morning before noon, afternoon until 6 pm, evening until midnight. Use the signed-in coach's first name or `Coach`. The client keeps its selected demo/profile name. Both roles use `DashboardGrid` for four equal-height shortcuts. Stack them on compact or large-text layouts without truncating counts or actions.
- **Client Home.** Put today's scheduled workout first and the current goal second. Keep Messages, Nutrition, Calendar and Workout history in the shortcut grid below the goal. Preserve **Continue workout** for an unfinished workout. Place **Change demo client** below the shortcuts. [Preview the layout](images/client-home-layout-preview.png).
- **Coach Home.** Lead with the form-check inbox and its **Review oldest video** action. Keep the four shortcut tiles below it on phones and tablets. **Video reviews** shows how many client videos still need feedback and opens the full queue, even at zero. **Messages** counts unread messages. Place Workout Library and Check-ins below the tiles.
- Change sizing in [`src/theme.ts`](../src/theme.ts), not in individual screens.

### Check on every code change

Run `npm run check:branding` from `K2F/` before handoff. The **Screen branding** GitHub Actions workflow runs the same check on pushes and pull requests. It exports the web screens, discovers the routes, and checks for one shared logo and wordmark, the right role/variant, and one accessible `PageTitle` after the brand. It rejects a section mark smaller than 40 dp or a base wordmark smaller than 18 sp. Messaging is checked for a heading and no brand row. New rendered routes participate without adding a snapshot.

For UI changes, also inspect the affected screens on Android at 320 dp with 1.5× text, about 390 dp, and tablet width. Check safe areas, title wrapping, empty/loading/error states, and navigation back. On coach Home, open the four shortcuts and check that the video tile and inbox agree after sending feedback. Record what you ran. The export checks initial markup; it cannot detect a clipped native label or a missing brand in a later state.

Review the [current screenshots and refresh rule](images/README.md#when-to-update-screenshots) before handing off a UI change.

Previews: [Coach dashboard](images/coach-dashboard.png) · [Client dashboard](images/client-home.png) · [Demo welcome screen](images/branded-login.png).

**Sprint 4 verification:** the export check passed on 26 content screens. Android measured all four coach tiles at 164 × 153 dp on a 390 dp phone, 272 × 183 dp on a 320 dp phone with 1.5× text, and 265 × 135 dp at 800 dp tablet width. The four tile actions, check-in link, workout library link, unavailable workout/client views, back navigation, and messaging exceptions were checked in Expo Go. The greeting test covers local midnight, noon, and 6 pm.

## Bottom navigation

Client and coach use one bottom navigation design. Both tab layouts render [`AppTabBar`](../src/components/AppTabBar.tsx) and open [`AppQuickAccessMenu`](../src/components/AppQuickAccessMenu.tsx). Screens inherit the bar from their layout. Only destinations, labels, icons, and unread counts vary by role.

**Plus inside the floating oval.** Android: [Resting bars](images/floating-nav-android.png) · [Open menus](images/quick-access-android.png) · [Original design comparison](images/floating-nav-both-roles.png).

- The bar is a white oval with a subtle border and shadow. At 390 dp it is 358 dp wide and 72 dp high. Its dark-blue, 56 dp plus sits between tabs two and three with 8 dp above and below. Keep the whole button inside the oval.
- The active icon and label are blue; other tabs use `navigation.inactiveTint`. A press uses dark-blue ink on a muted oval. The highlight clears on release.
- Four visible tabs, retaining the existing role-specific icon symbols and order.
- Overlay the oval on the full-height tab screen. Content stays visible and scrollable above, beside, and below it. Only the oval has a background and shadow. Leave 16 dp on each side plus the safe-area insets, and at least 24 dp below the bar and 4 dp clear of the bottom safe area. Center it on tablets at a maximum width of 600 dp.
- Use [`TabScrollView`](../src/components/TabScrollView.tsx) for a tab screen's main scroll view. The bar reports its measured height, including the bottom inset, to Expo Router. Apply that clearance at the end of the scrollable content so the last action can move above the oval. Use the same height to position pinned controls such as the message composer. Nested lists, modal sheets, and screens outside tabs do not need the bar inset.
- Use `navigation` in `src/theme.ts` for the oval, button and badge. Apply the shared shadow once to the oval. All five controls have targets of at least 48 × 48 dp. Keep keyboard focus in visual order, including the center button.
- Anchor icon counters at the top right, with the badge extending 8 dp past the icon's right edge. Wider counts grow to the left.
- When the oval is too narrow for one-line captions at the user's text size, show icons and keep the full accessible tab names. The scrollable quick-access menu also provides full-size labels.
- Keep destinations reachable through Home or Profile when someone removes a shortcut. Preferences and Account settings remain associated with the coach Profile tab.
- Keep one bar mounted in the screen's window. Moving it into a modal makes it blink on Android. Slide the panel up from the oval and stop `spacing.sm` (8 dp) above it. Round all four corners with `radii.card`. Cap its width at `navigation.menuMaxWidth` (288 dp) and leave at least 36 dp clear at each end. Keep the bar's position, outline, shadow and touch area the same throughout. Skip the animation when reduced motion is on.
- Center the panel above the oval. Align icons in one column and labels in the next. Only the active tab has a selected state. Only the list scrolls. The plus becomes a white × on a red circle in the same spot. Tap it or the backdrop, press Android Back or press Escape on web to dismiss. The four tabs still work while the menu is open.

### Role destinations

| Role | Visible tabs | Quick-access items |
| --- | --- | --- |
| Client | Home, Progress, Messages, Profile | Log food, Log exercise, Add check-in, Add goal |
| Coach | Home, Client List, Messages, Profile | Create workout, Message a client, Review next video, Review check-ins |

All four actions start enabled. Keep at least one. Choices persist on this device separately for each role and signed-in account. Clients choose them on Profile. Coaches open Preferences on Profile. Each launch opens the relevant task even if its screen is already open.

The [app icon shortcuts](images/home-screen-shortcuts.png) use the same action list and launch handlers as the + menu. The operating system controls the order, appearance and number of visible shortcuts. Send only action IDs, titles and icons to the launcher. Resolve the current workout, client or pending video inside the app.

**Floating menu checks:** On the Android emulator, the bar and center button kept the same bounds for both roles at 320 dp with 1.5× text, 390 dp, about 411 dp at 420 dpi, and 800 dp. At 390 dp, the 286 dp panel sat 8 dp above the 358 dp bar. Mobile Chromium checks covered tapping the gap to dismiss, Escape, focus returning to the plus and reduced motion. See the [client](client-quick-access-testing.md) and [coach](coach-quick-access-testing.md) walkthroughs.

Record the transition as well as checking the final layout. In demo 1.0.12, the bar briefly disappeared or moved up even though its final position was correct. After the fix, the bar stayed in place across 235 recorded Android frames over three open and close cycles per role. The [Android smoke test](../tests/tab-overlay-smoke.py) checks that the menu stays in the same window and that Back closes it before any expanded nutrition details.

On the 390 dp Android emulator, the spacing adjustment moved both the one-digit client badge and two-digit coach badge 4 dp left and the bar 4 dp down. Both badges fit on one line at 320 dp with 1.5× text and at 800 dp. Opening Messages cleared the client's unread badge.

[Before and after: scrolling Nutrition past the oval](images/floating-nav-scroll-through.png). On a 390 × 844 mobile web viewport, the old footer clipped the page at 732 px. The scroll view now extends to 844 px. On Android, a swipe starting in the curved corner scrolled the diary, while tapping the white surface over a hidden **Add food** button did not activate it. The workout note shortcut and the final exercise actions also cleared the oval. To repeat the diary check with Expo Go, run `python3 -B tests/tab-overlay-smoke.py --base-url exp://YOUR-METRO-HOST:PORT` from `K2F/`.

## Local design candidate: 1.0.5

[Screenshots and local review walkthrough](local-design-preview.md)

- Choose `ThemedBackground` for a quiet reading or editing screen, `variant="home"` for either dashboard, and `variant="welcome"` for auth. These are light surfaces. Use dark system icons in both OS appearances. Login is available immediately; the welcome animation is optional and is omitted when reduced motion is requested.
- Use `textStyles.page` for page titles, `section` for section or exercise headings, `metric` for comparable numbers, and `meta` for secondary information. Reserve `eyebrow` for a short category. A greeting should not outweigh the task.
- The [shared action button](../src/components/ActionButton.tsx) uses `actionColors` for normal and pressed pairs. Use it for the next action, `secondary` for supporting actions, and `selected` for a filter or time range. Mark the active option with a blue outline and expose its selected state. Keep the label free of checkmarks. Use `danger` when confirming destruction. The quick-access × also uses the red color pair.
- Keep Nutrition named on client Home. In a running workout, Log sets leads; Pause and exercise details remain available. In the food log, tap a named entry to edit it. Save stays in the dialog footer. Deletion needs a separate confirmation. Workout Library shows template details and one **Assign or manage** disclosure per template; the choice of clients and template tools sit inside that row.
- Review the color pairs with `node --test tests/theme-contrast.test.mjs`. It checks declared colors, not native rendering, keyboard navigation, or spoken output.

**Android verification (Nov 25, 2026):** opened both roles’ menus at 320 dp / 1.5× text, 390 dp, and 800 dp. Checked the close button, Android Back, tapping outside the panel, and navigation to Nutrition and Video reviews. At 390 dp the selected Home tab had no background at rest, showed the rounded highlight while held, and cleared it on release. The active blue and inactive gray matched the theme colors in the screenshots.

In demo 1.0.2, both menus kept **Close** in the same position while scrolling to the last destination at 320 × 490 dp with 1.5× text. At 390 dp and 800 dp the icon-label pairs were centered and the current destination stayed highlighted. The signed APK updated 1.0.1 in place. The first automated launch closed when Android started the activity twice; subsequent cold launches reached login.
