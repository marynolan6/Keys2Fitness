# Coach goals, nutrition and progress (K2F-132)

Open **Coach → Client List**, search by first or last name, and select a client. The profile has three actions under **Goals and progress**. Each destination names the selected client.

| Action | What to check |
| --- | --- |
| **Edit nutrition goals** (K2F-229) | Set calories in kcal, and protein, carbohydrates and fat in grams. Change any field independently. Blank means **Not assigned**; entering `0` sets a zero target. Invalid entries keep the form open with a field error. **Save nutrition plan** confirms the save in the review. **Cancel nutrition changes** asks before discarding edits. Reopening the form shows the latest saved values for that client. |
| **Nutrition overview** (K2F-230) | Compare the selected day's logged intake with the client's current targets. Use the date arrows for another day. An empty diary says **No food logged for this day**; a missing target has no progress bar. **View food diary** opens the existing read-only meal review for the same client and date. **Preview nutrition as [name]** opens the matching client view. |
| **Review progress** (K2F-231) | Read the client's fitness goal and check-ins, newest first. Each check-in shows its date, weight in pounds, workouts completed out of scheduled workouts, and optional notes. Clients without check-ins have an explicit empty state. The review links to nutrition and goals. Opening progress from **Recent Check-ins** retains that return path. |

[Search the client roster](images/coach-client-search.png) · [Preview the three coach screens](images/coach-client-reviews.png) · [Recent check-ins](images/check-in-history.png)

In **Recent Check-ins**, look for Alex Morgan's October 25 entry. Open it and check that Progress shows the same weight, workout count and missing note. Back returns to the list. The two Spencer entries have different dates so they can be distinguished when reading the list aloud.

## Repeat the walkthrough

1. Search for `morgan` and open Alex Morgan. Today has 650 logged calories; the previous day has 300. Leave the overview on the previous day.
2. Open **Edit nutrition goals**. Set calories to `1800`, clear protein, and set fat to `0`. Save. The selected day still shows 300 kcal logged, with 1,500 kcal remaining. Protein says **Not assigned** and fat shows 5 g above its zero target.
3. Reopen the editor, change a value, and cancel. Choose **Keep Editing** to see that value, then cancel and choose **Discard Changes**. Open the diary and the client preview: the oatmeal entry still has its original portion and calories. The client sees the saved targets and comparisons.
4. Return to the client list. Spencer still has a 2,400 kcal target and two check-ins. Alex has one check-in at 160 lb with no submitted notes. Jordan has no check-ins or logged food. Return to Alex to verify that the saved edits are still there.

The coach and client nutrition screens use the same in-memory repository keyed by demo client ID. Navigating away retains edits; reloading the app resets them. Check-ins use the coach's sample feed. Account permissions, durable storage, cross-device sync and notifications belong to the backend phase.

Tested in Expo Go on Android at 390 dp, 320 dp with 1.5× text and 800 dp, and in mobile Chromium. Browser checks also covered unknown client links, the Recent Check-ins return path and a fractional target of `0.01 g`. Run `npm run test:nutrition` from `K2F/` for target validation, stale edits, client isolation and dated diary totals. iOS and spoken screen-reader output were not tested.
