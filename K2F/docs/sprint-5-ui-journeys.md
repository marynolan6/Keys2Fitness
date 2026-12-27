# Sprint 5 UI handoff: K2F-293

Tested November 29, 2026 on the K2F-42 feature branch with PR #65 (coach notifications) included. The walkthrough used Expo Go, Expo SDK 58, a disposable Android API 37 emulator and local Firebase Auth and Firestore emulators. The two test roles signed in through the normal login form. The demo client picker controls the local workout, history, message and nutrition views; it does not switch Firebase accounts.

The combined branch is `spencer/sprint-5/K2F-42-K2F-293-K2F-295/workout-calendar-and-ui-handoff`. For the later date-based calendar and PR #66 integration, see [K2F-295 verification](workout-calendar.md). The K2F-293 results describe that earlier pass. See the [final UI checks](#final-ui-checks) for K2F-294, K2F-133 and Messaging Back.

## K2F-42 prerequisite

On the client workout list, cancel removal, edit one assignment, then confirm its removal. Spencer's edited copy disappeared from Home and from the coach's assignments. After a cold restart, the workout link and its nested exercise link both showed an unavailable state. Alex's copy and the template still opened. The exercise-detail route previously displayed the title and prescription passed in an old URL; it now reads the selected client's saved assignment. See [assignment verification](workout-assignment-testing.md#sprint-5-edit-or-remove-a-clients-assigned-workout-k2f-42).

## K2F-299: client journey

| Path exercised at 390 dp | Result |
| --- | --- |
| Launch, submit empty login, then sign in as the client fixture | Both required-field errors appeared. The Firestore client role routed to client Home and the current workout. |
| Home, Messages, send a sample question, search for a word in it, close search | The local conversation contained the sent text. Search returned that message. The coach later opened the same message from a notification and replied. Returning to Spencer's client thread showed that reply. |
| Quick access, Workout history, Back, Nutrition, Add food, Save with empty fields, Cancel, Previous day, Back to Today | Empty history provided guidance. Nutrition stayed on the selected demo plan, showed the required food-name error and returned to the correct day. |
| Progress, Show readings, change range, Your goals, submit an empty goal | The newest chart reading was individually labeled. Changing range collapsed the list. Invalid goal fields blocked saving. These checks complement the [nutrition](nutrition-and-workout-progress.md) and [chart](weight-progress-chart.md) coverage. |
| Switch to Alex, open his assigned one-exercise plan, start, log a set, pause, cancel Finish, then confirm | The recorded detail showed **7 reps, 127.5 lb**. The workout appeared in Progress and the history screen. Switching to Spencer produced an empty history rather than Alex's record. |
| Sign in as the client again, return to Alex's assignment, start a new attempt and finish it | The second attempt recorded **6 reps, 135 lb**. Progress showed two completions and reopened the second record with those values. |

## K2F-300: coach journey

These results describe the Sprint 5 build. For the current home screen, use the [coach dashboard walkthrough](coach-quick-access-testing.md#coach-dashboard-and-video-reviews); messages, activity and reviews now open from their tiles.

| Path exercised at 390 dp | Result |
| --- | --- |
| Client logout, coach login, Home, unread message notification, reply, Back | The coach role routed to Coach Dashboard. The selected notification opened Spencer's question. Returning to Home kept the read notification visible and updated the inbox count. Before the fix Home showed 12 unread while the coach inbox counted only one. |
| Client List, Alex Morgan, Progress, Back, Message Alex Morgan, Back | Profile and Progress agreed on Alex's weight-management goal and **3 of 4** scheduled workouts from his latest sample check-in. His thread did not show Spencer's exchange. Jordan had no check-ins. A missing client link showed **Client unavailable** instead of a fabricated completion figure. |
| Alex's workouts, choose from library, Assigned workouts, Create workout, submit an incomplete plan | The scoped library initially showed zero Alex assignments and still offered reusable templates. Previously Spencer's assigned copies and removal actions appeared here. Missing name and exercise blocked submission. |
| Add Bench Press, prescribe one set of eight reps at 135 lb, review Alex as recipient, cancel, review again and confirm | The assigned copy appeared under Alex. Editing its name did not rename the template. Both the details screen and the coach's client list identified the copy as **Not scheduled** until a schedule was entered. |
| Edit Alex's assignment schedule note to `Week 6 Day 2`, save, open client Home and workout details | The saved note appeared on Alex's card and workout. Spencer's original **Week 5, Day 3** note remained intact. K2F-295 subsequently added a separate calendar date. |
| Activity notification for Alex's completion, Alex's profile, Review Back Squat, submit feedback, Back, reopen feedback | Send was disabled for blank feedback. The reopened review showed Alex's saved feedback; the pending queue went from three to two. A video notification for Spencer opened **Seated Cable Row** and remained visible as read after Back. |
| Quick access, Check-ins, Alex's progress, Back to Check-ins, Back to coach home | Both return actions led to their named destination. Profile and check-in entry paths used the same client-scoped progress summary. |

## K2F-301: responsive and accessibility checks

- Tested 390 × 844 dp at normal text, 320 × 800 dp at 1.5× text, and 800 × 1100 dp at normal text. On narrow and tablet layouts the role menus opened and dismissed, the selected client's edit/remove actions stayed reachable, cancellation retained the copy, and progress and nutrition controls remained usable.
- Before the search fix, the coach search field offered two Clear controls and the inner target measured 24 × 24 dp. The shared field now offers one Clear action in that inbox. It measured 63 × 48 dp at large text and 48 × 48 dp on tablet. A search for `qqq` showed no matches; clearing it and tapping a client opened the thread on the first tap with the keyboard up.
- At the K2F-293 milestone, the accessible hierarchy exposed one named Back button below the coach wordmark and above the title. It measured 96 × 48 dp at 390 and 800 dp, and 114 × 48 dp at 320 dp with large text. Tested Back from the queue, a cold review link, a missing video link and the profile feedback flow. The secondary label contrast is 6.99:1 at rest and 5.68:1 when pressed. The outline is 3.30:1 against its fill. See the [current compact Back standard and previews](theme-standards.md#back-buttons).
- TypeScript and full-project lint passed. All 225 Node tests passed, including 122 workout tests. The Expo web export passed branding, heading and custom Back checks on 28 content screens. UI validation covered named buttons, selected tabs, checked/disabled states, target bounds and readable text. Spoken TalkBack, VoiceOver, physical devices and iOS were not exercised.

## Repeat with local accounts

Use a disposable Android emulator with the SDK 58 Expo Go app. From `K2F/`, run the Firebase services in one terminal:

```sh
npx --yes --package=firebase-tools@14.22.0 firebase emulators:start --project demo-k2f-ui --config tests/firebase/firebase.json --only auth,firestore
```

Once both services are ready, run in a second terminal (set `ANDROID_SERIAL` to your test device if several are attached):

```sh
node tests/firebase/seed-ui.mjs
adb reverse tcp:9099 tcp:9099
adb reverse tcp:18080 tcp:18080
adb reverse tcp:8083 tcp:8083
EXPO_PUBLIC_FIREBASE_EMULATORS=1 npx expo start --go --localhost --port 8083
```

Open `exp://127.0.0.1:8083` in Expo Go. Use `client@journey.test` or `coach@journey.test` with the local fixture password `Journey1234`. The seed script talks only to loopback; the test rules allow signed-in users to read their own fixture. The development flag enables the account form and points both SDKs at `demo-k2f-ui`. Restart Metro without the flag to return to **Coach login** and **Client login**.

For the layout checks use `adb shell wm density 160`, `adb shell wm size 320x800`, and `adb shell settings put system font_scale 1.5`. Repeat at `390x844` and `800x1100` with font scale `1.0`. Discard the test emulator and its local records when finished.

## Handoff limits

The workout library and history persist on the device. Messages, nutrition plans and video feedback use local demo stores. In the later [goals update](weight-progress-chart.md#your-goals), the selected demo client owns their goals, and Spencer's Profile check-ins supply his sample measurements. Authenticated weight entries remain separate. This pass did not test live Firebase accounts, cross-device delivery, real uploads, media playback quality, calendar scheduling, or push notifications. The notification links exercise the in-app dashboard, not OS delivery.

## Final UI checks

### Leaving an edited form (K2F-294)

Change a field, press Back or Cancel, then choose [**Keep Editing** or **Discard Changes**](images/unsaved-changes.png). Keeping restores the open editor with its values. Discarding follows the requested destination without writing. An unchanged form, including one whose fields were returned to their original values, closes without asking.

| Editor | Paths checked |
| --- | --- |
| Client goal | Cancel, Back to Progress, browser Back, another goal, and the Messages tab. A saved goal appeared in the selected client's list and count. |
| Manual food and catalog portion | Back to the picker or Cancel to the diary. Kept edits included the meal, quantity and unit. Failed saves kept the form open; retry added or updated exactly one food. Deleting had its own confirmation. |
| Coach nutrition targets and tip | Back and Cancel returned to the selected client's review. Saving retained the selected date, including a blank target alongside an explicit zero. |
| Coach workout template and assignment | Tested a changed name, reordered exercises, a canceled picker and a canceled recipient review. The tab bar and quick-access menu asked before leaving an edited draft. A failed assignment save preserved the draft; while retrying, Cancel, tab changes and browser Back could not interrupt the write. |

The browser checks used mobile Chromium and disposable demo data. The Android checks used Expo Go at 390 dp, 320 dp with 1.5× text, and 800 dp. At each size, client goal, meal and workout edits survived **Keep Editing**. **Discard Changes**, Android Back, save and reopen reached the expected screen. These checks cover the editors above, not account settings or recovery after force-closing the app.

### Nutrition and progress (K2F-133)

| Reproducible check | Result |
| --- | --- |
| Enter `0x10`, then `0` or a decimal in a nutrient field. Add, move or delete a meal entry. | Plain nonnegative decimals pass validation. Changing meals preserves the daily total. The model tests cover saved foods, empty days, missing targets and other clients' totals. |
| Add a 167.5 lb check-in in Profile, edit it to 169 lb, then delete it. | Profile previously kept showing 150.4 lb. The tile and chart now use the new reading and return to the previous one after deletion. Same-day readings use insertion order. |
| Inspect a goal's progress bar, change chart range, then switch to a client with no readings. | The goal exposes its percentage to the browser accessibility tree. Changing range collapses the readings list. Empty charts and PRs show no invented measurement. A new PR goal also appeared on Home. |
| Cancel a photo preview, reject a mismatched file, then choose two valid photos in reverse date order. | The comparison put the earlier photo on the left at 320, 390 and 800 CSS px. Back returned to the gallery. Switching to Jordan showed his empty gallery. |

The demo workouts persist on this device. Demo goals, food diaries, media and reviews last for the session. Profile's sample check-ins feed Spencer's chart. The account weight target and weight history use separate Firestore records for the signed-in user; selecting a demo client does not change that account.

### Messaging Back

The [client chat](images/client-messages.png), [coach inbox and coach conversation](images/coach-messages.png) keep one compact Back button above the scroll area. On Android its bounds did not move between old and new messages, with search open, or with the keyboard above the composer. Back from Profile now returns there for both roles. Browser checks covered Home, tabs, quick access, a filtered inbox, client profile, dashboard notification and direct links. Back was available during initial client loading, a failed library read, an empty thread and an unknown-client link.

Run the checks from `K2F/`. The full `npm test` run passed 268 tests. The targeted runs passed 21 nutrition, 51 progress and 139 workout tests. TypeScript and lint passed. `npm run check:branding` checked 33 exported screens, including one Back before the title on each Messaging route.

Review used the native Ponytail, Subtract Before You Add, Thermo-Nuclear Code Quality Review and Unslop skills. The compact button has one style and no size switch. Both roles use Expo Router's tab history rather than tracking the previous screen themselves. This pass did not exercise iOS, physical devices, spoken screen readers or live Firebase accounts.
