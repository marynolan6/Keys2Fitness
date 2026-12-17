# Shared coach/client navigation verification

## Floating menu

1. Choose **Coach login** and tap **+**. Compare the [open menus](images/quick-access-android.png). The coach gets **Workout Library** in the list and **Client List** on the bar. On a short screen, scroll to **Account settings**. The 8 dp gap, the × and all four tabs should stay in place.
2. Close with **×**, the backdrop, Android Back or Escape on web. Reopen and choose **Check-ins**. Back should restore the bar. Repeat with **Video reviews**.
3. With the menu open, tap the **Messages** tab. Type a client name, tap **+**, then **×**. The keyboard should hide, Messages should be selected and the search should keep its text.
4. In **Workout Library**, start a new workout and enter a name. Choose **Check-ins** from the menu, then **Keep Editing**. Check the name. Reopen the menu, tap the **Messages** tab and choose **Discard Changes**. The inbox should open.

The Android emulator checks covered scrolling, dismissal, Check-ins and search text. Mobile Chromium checks covered Video reviews, Escape, keyboard focus and both draft choices. See the [shared navigation standard and tested sizes](theme-standards.md#bottom-navigation) and the [client walkthrough](client-quick-access-testing.md#floating-menu). Physical devices, iOS and spoken screen-reader output remain untested.

Keep menu-only routes registered. `AppTabBar` filters the visible tabs by icon. In this Expo Router version `href: null` redirects away from the destination.

## Coach dashboard and video reviews

The [coach dashboard](images/coach-dashboard.png) has one scrolling page: the form-check inbox followed by Video reviews, Recent Messages, Active Clients and Client Activity. The separate notifications feed in demo 1.0.10 has been removed. Check-ins and Workout Library are available from the **+** menu.

To check it with fresh demo data:

1. Choose **Coach login**. The top card and Video reviews tile both say **3 pending videos**. Open the tile and check **Awaiting review (3)**. Open a submission and back out without sending feedback; the count should still be three.
2. Tap **Review oldest video**, send feedback on Spencer's Bench Press and return to Home. Both counts should drop to two and Alex's Back Squat should be next. Review the remaining clips: at zero the top card says **All caught up**, and Video reviews still opens the reviewed clips.
3. Open **Recent Messages** and tap an unread message. Back returns to the dashboard. Reading the thread updates the unread count without completing a video review.
4. Swipe up over the shortcut tiles, then beside them. On a short or large-text phone the last tile should scroll above the floating tab bar. On a taller screen that fits the entire dashboard, there is nothing more to scroll.

**December 10, 2026:** On Android at 390 dp, opening a clip left both counts at three; sending feedback reduced them to two. The dashboard settled after swiping at 320 dp with 1.5× text, 390 dp and 800 dp. On mobile web, the count reached zero, then rose to one after a client sent a new MP4. Reading its message and sending a coach demo left that review pending. All 270 tests, TypeScript, lint and branding checks on 33 screens passed. A physical Pixel was not tested.

Review used the active Ponytail rules and the native Subtract Before You Add, Thermo-Nuclear Code Quality Review (two passes) and Unslop skills. The top card and the tile both read the existing review queue.

## Original shared navigation results

The following Android results predate the floating menu and [Workout Library](workout-builder-testing.md).

- Coach bar and menu render at ~390 dp, 320 dp, 320 dp with 1.5× font scale, and 800 dp tablet width.
- The large-text menu scrolls through Account settings; X remains available. Icon-only tabs fit the narrow/large-text layout.
- Tapping the raised top of the plus circle opens the menu at every tested size.
- Home, Client List, Messages, Profile, Preferences, and Account settings menu items navigate and dismiss the modal.
- Direct presses on all four coach tabs navigate and update the selected tab state.
- Preferences and Account settings retain the selected Profile tab. They open the existing placeholder screens; this change does not implement those features.
- Check-ins opens the existing root-stack Recent Check-ins screen. Android Back restores the coach tab bar.
- X, Android Back, and the backdrop dismiss the coach menu.
- Missing authenticated coach/display-name data renders the “Coach” fallback and C avatar instead of client information.
- Client regression: all six client menu entries remain available without coach entries; Profile, Home, Workout, and workout Back navigation work.
- Emulator dimensions, density, and font scale restored to the original values after verification.

### Checks

- Changed-file ESLint and `git diff --check` pass.
- Full-project Expo lint reports 33 existing errors and 2 existing warnings, in auth/login, client/progress, coach-checkins, root index, and DoorOpeningIntro; none are in the changed navigation files.
- Full-project TypeScript still reports the existing ScrollView ref errors at `src/app/client/messages.tsx:74` and `:78`.

### Not verified

- iOS/web rendering, keyboard focus, and screen-reader interaction.
- A populated Firebase coach display name (the missing-name/signed-out fallback was verified).
- Full behavior of existing destination features beyond opening the screens and returning through navigation.
