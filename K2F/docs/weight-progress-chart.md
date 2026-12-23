# K2F-129 — Weight over time

Open **Client → Progress → Weight over time**. Each demo client has a separate history. Spencer starts with six readings. Other clients start with none. Chart ranges end on **October 3, 2026** or the latest check-in date, whichever is later.

Choose **Add check-in** above the chart or in the **+** menu. Both open the same form on Progress. Enter weight in pounds and expand **Body measurements** for waist, hips and arm in inches. Collapsing the fields keeps your values. An invalid measurement reopens them. After a successful save, the [green confirmation](images/motion-and-actions.png) stays above the chart briefly.

Open [Check-in history below the chart](images/check-in-history.png) to edit a reading or confirm its deletion. Each measurement shows its change since the last time you recorded it. Profile shows the latest weight and date with a link to Progress. Demo readings reset on reload. Signed-in measurements use the account's Weight history at the top of Progress, separate from the sample chart.

To check editing, save **158.75 lb** and a **33.25 in** waist. History rounds to tenths, but Edit should reopen both original values. Change only the date and save. Reopen the entry to verify both values. Change the weight and tap **Cancel**. **Keep Editing** preserves the draft. **Discard Changes** closes it without saving. Cancel closes an unchanged form immediately.

| Subtask | Acceptance check |
| --- | --- |
| K2F-211 — Line chart | Check-ins are plotted oldest to newest with actual calendar spacing and pounds. The chart label summarizes the latest reading and change. **Show readings** exposes individually labeled date/value rows, newest first, ten at a time. Changing the range collapses the list. |
| K2F-212 — Time ranges | **30 days** starts Sep 4 (5 readings), **90 days** starts Jul 6 (6), and **All time** starts Sep 1 (6). The highlighted button and its accessibility selection state update together. The latter two ranges share readings but have different date axes. |
| K2F-213 — Limited data | No readings shows guidance. If a selected window is empty but older readings exist, it suggests **All time**. One reading shows its date, weight, one point and an explanation. Multiple readings on one day are shown without implying a trend across dates. |

[Chart preview](images/weight-progress-chart.png)

## Your goals

On Progress, **Your goals** shows the selected demo client's goal count and first goal, the same one shown on Home. **View goals** opens a separate screen with progress bars, deadlines, Edit and Delete. **Add goal** opens the form directly. Enter a target date of today or later. Back returns to Progress with the updated count. Demo goals reset on app reload.

If a goal has unsaved edits, Back and Cancel offer [Keep Editing or Discard Changes](images/unsaved-changes.png). After **Save goal** or **Update goal** succeeds, the [button pulses green and reads Saved](images/goal-save.png) for 900 ms. The editor then closes and the list returns to the top. Invalid entries stay editable.

In Profile, the weight tile shows the latest actual check-in. When two weigh-ins share a date, the last one added is the latest in the tile, history, and chart.

- **Weight, Waist, Hips, Arm:** Enter pounds for weight or inches for a measurement. Progress uses the latest check-in with that reading. The chart marks the first weight goal with a current or future deadline. Lift targets never appear on the weight chart.
- **Lift PR:** Choose one of the nine sample weighted exercises and enter a target in pounds above the client's current best. The starting point is the heaviest confirmed set with at least one rep for that lift in the client's saved workouts. Confirmed sets from a workout ended early count. If the client performed an alternative, it counts toward the alternative. A later, lighter set does not lower the PR. With no recorded sets, the goal waits for the first one. If history fails to load, retry it before saving a PR goal.
- **Signed-in account:** **Manage account weight target** opens the existing Firestore target inside **Your goals**. **Weight history** still lists the signed-in user's check-ins. Switching the demo client does not switch either account record.

[Compact Progress card](images/progress-card-spacing.png) · [Bench Press PR detail](images/lift-pr-goal.png)

## Verification

From `K2F/`, run `npm run test:progress` for chronological ordering, proportional spacing, inclusive boundaries, leap days, invalid data and sparse/flat series. The full Node test suite, TypeScript check, changed-file ESLint and Expo web export passed.

The three controls, their selected states, axis dates, reading counts and displayed changes were checked in Expo Go on Android at **390 dp**, **320 dp with 1.5× text**, and **800 dp**. Single-entry, no-entry and range-empty → All time recovery were also exercised using temporary in-memory sample data. The original samples and emulator display settings were restored. iOS and spoken screen-reader output were not manually tested.

On the same three Android layouts, a PR goal showed a 135 lb best despite a later 120 lb set and a different client's 185 lb set. At 390 dp the form rejected a 135 lb target and accepted 165 lb. Mobile web checks covered goal editing and deletion, client switching, Home, and retry after a history read failed. At 320, 390, 800 and 920 CSS px, the chart, photo and goals cards shared both outer edges and a heading inset. The gaps on both sides of the photo card measured 16 px.

With the sample weight goal plus Bench Press and Seated Cable Row PR targets, the compact card measured the same height as with just the weight goal: 208 CSS px on a 390 px viewport. Checked the two shortcuts, direct links, browser Back, and the empty summary when switching clients.

With local Firebase emulators, a signed-in client switched demo previews, reopened their original account target, and edited it. A denied write kept the draft; retry saved the new target and preserved its start date and unrelated document fields. Account check-in creation, editing, canceled deletion and confirmed deletion also passed. No production account was used.
