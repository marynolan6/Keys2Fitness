# Shared coach/client navigation verification

## Floating menu

Choose **Coach login** and tap **+**. Compare the [open menus](images/quick-access-android.png). Close with **×**, the backdrop, Android Back or Escape on web.

Hold **Message a client** for half a second. The [light blue tint](images/press-feedback.png) should fade while you hold, with no extra outline. Release to open the inbox. Turn on reduced motion and repeat the press. The tint should now stay until release. On web, use Tab to check that keyboard focus remains visible.

1. **Create workout** opens [Workout Library with Templates selected](images/workout-templates.png). Choose Assigned workouts, search for a name and dismiss the keyboard. Repeat the shortcut. Check that Templates is selected, the search is clear and the list starts at the top. Tap **Create workout** in the library to open the builder. Enter a name and try the shortcut again. **Keep Editing** preserves the name. **Discard Changes** returns to Templates.
2. **Message a client** focuses the recipient search. Type a name, open a conversation, and send a message. The header chevron returns to the filtered inbox.
3. **Review next video** opens the oldest pending submission. After the final review, the same action opens the queue with no videos waiting.
4. Open **Profile**, then **Preferences**. Change the [Quick actions](images/quick-action-preferences.png) and reopen the menu. Check that the client role has its own selection.

The Android emulator checks covered scrolling, dismissal, Check-ins and search text. Mobile Chromium checks covered Video reviews, Escape, keyboard focus and both draft choices. See the [shared navigation standard and tested sizes](theme-standards.md#bottom-navigation) and the [client walkthrough](client-quick-access-testing.md#floating-menu). Physical devices, iOS and spoken screen-reader output remain untested.

Keep the extra routes registered. `AppTabBar` filters the visible tabs by icon. In this Expo Router version `href: null` redirects away from the destination.

## Coach dashboard and video reviews

The [coach dashboard](images/coach-dashboard.png) has one scrolling page. Below the form-check inbox are Video reviews, Recent Messages, Active Clients and Client Activity. Scroll past the tiles for **Workout Library** and **Check-ins**. The library also links to the workout calendar.

In demo 1.0.15, swipe past either end, open and close the + menu, then switch to Profile and return. The dashboard should stop at each end without stretching. On the API 37 emulator at 440 dpi, the tiles stayed within the scroll limits during the repeated swipes that triggered a bounce in 1.0.14. At 320 dp with 1.5× text, 390 dp and 800 dp, the bottom actions kept their position after returning from Profile.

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
