# K2F-125 and K2F-47 — Sprint 4 acceptance review

Branch: `spencer/sprint-4/K2F-125-K2F-47/nutrition-workout-progress`, based on `683a8f0` from `origin/main`.

## Saved foods and favorites

On **Client → Home → Nutrition**, the white Daily Intake card shows calories, the remaining amount and the three macros. **View details** expands the breakdown in the same card. Tap **Hide details**, **Close nutrition details** or Android Back to collapse it. A missing target has no progress bar; an explicit zero still shows any amount above target.

- Choose **Saved foods** or **Favorites** directly under the card, even when the count is zero. In **Add food**, a blue outline identifies the active [food filter](images/nutrition-food-filters.png). Switching collections clears the search, not the selected meal or date.
- **Save food** keeps a serving without logging it. **Favorite** saves and stars it. Unstarring keeps it in Saved foods; **Remove** in Saved foods takes it out of both lists without deleting any diary entries.
- Select a food to review its serving and meal. To keep the portion you actually log, select **Also save to my foods** before confirming. Canceling a draft doesn't log it or save that new portion. The form scrolls independently of [Save and Cancel above the keyboard](images/food-editor-keyboard.png).

**Firebase handoff:** [`nutritionRepository.ts`](../src/nutrition/nutritionRepository.ts) owns `changeSavedFood`, `saveEntry` and `removeEntry`. Each saved record holds a serving and nutrient snapshot plus a favorite flag. It has no diary entry ID, date or meal. A future Firestore adapter can store these records under the authenticated client's UID, for example `users/{uid}/savedFoods/{savedFoodId}`, with owner-only access. The demo uses in-memory client IDs and resets on reload. It does not read or write a saved-food database.

**Verification (December 7, 2026):** On Android at 320 dp with 1.5× text, 390 dp and 800 dp, Recent and Catalog showed plain labels and the active button exposed its selected state. Save and Cancel stayed above the keyboard in the food editor. Mobile Chromium checks covered both demo dashboards, opening empty Favorites, starring and reusing a serving, switching clients, and switching collections with a keyboard. All 270 Node tests, TypeScript, lint and the branding check on 33 screens passed. This pass did not exercise iOS or spoken screen readers.

The review used the native Ponytail, Subtract Before You Add, Thermo-Nuclear Code Quality Review (two passes) and Unslop skills. Favorites uses the saved-food list rather than a second store. The two plain-label filters reuse the selected outline and focus handling of the shared button.

## What was already present

Nutrition already calculated food totals, provided daily navigation, and allowed food entry. It used one generic goal object, recreated its food list when remounted, and had no client-specific coach-tip source or coach update path. Workout progress already followed exercise completion and session checkpoints, but scrolled offscreen, could round an incomplete workout to 100%, and trusted an exercise flag even when performed sets disagreed.

## K2F-125 — Coach-assigned macro goals and tips

| Criteria / subtask | Implementation and evidence |
| --- | --- |
| K2F-154 — calorie/macro targets | Client **Menu → Nutrition** shows a compact daily summary. Tap **Daily targets & intake** for the selected day's full calorie and macro breakdown. Blank targets say **Not assigned**, not zero. |
| K2F-155 — coach tips | The same screen labels the tips as the current plan for the named client. Spencer and Alex have distinct sample guidance. Jordan has no tip and displays **No coach tips for this plan yet.** Cleared tips stay cleared. |
| K2F-156 — integration/navigation | Goals, intake comparison, tips, date controls and food log appear together. The nutrition client picker uses the existing selected mock-client context. Leaving through the menu and returning retains the client, plan and logged food. |
| Client-specific assignment | Shared state is keyed by demo-client ID. Unknown clients get an unavailable state rather than another client's plan. The nutrition picker is available even when no workouts have been assigned. |
| Coach updates / K2F-229 | **Edit nutrition goals** on the client profile, **Nutrition overview**, and the diary's **Edit targets and tips** open the same client-specific form. Only Save changes the plan. [Coach review walkthrough](coach-client-review.md) |
| Totals/history separation | Plan saves replace only the scoped targets/tip. Food quantities, nutrition values, previous-day totals and other clients' state are preserved. A new target changes the comparison against those totals. The daily view explicitly compares current targets with food for the selected day. |
| Missing versus explicit zero | All targets may be unassigned, or a plan may have only some targets. Explicit zero remains a visible zero target, without dividing by zero. Missing targets show no misleading progress bar. |

The client screen offers food logging but no target/tip editing. Goal editing is on the coach route. The shared `nutritionRepository` is **in memory for this app session**; restarting/reloading JavaScript resets its sample data. The existing preview-client preference remains on-device. This is the requested same-app prototype flow, not Firebase assignments, production authorization, cross-device propagation, or a historical target-version archive.

The daily summary spells out calories, for example **300 / 2,400 calories**. The food log below uses **cal** for each entry and meal subtotal. Each day has Breakfast, Lunch, Dinner, and Snacks. **+ Add food** preselects that meal; editing an entry can move it to a different meal without changing the day's totals. Coach tips follow the log.

Label checks covered the daily summary, a logged food, an empty meal, the target breakdown, and Android Back at 390 dp, 320 dp with 1.5× text, and 800 dp. Mobile web checks also covered the food picker, manual entry form, and a plan without a calorie target.

### Sprint 5: search foods and choose a portion (K2F-309)

- **K2F-312:** Choose **Search foods** from the food log, or **Sample catalog** after tapping a meal's **+ Add food**. The ten labeled sample foods filter by name immediately. Results show calories per reference serving, plus protein, carbohydrates and fat in grams. **Enter food manually** is also available when there is no match.
- **K2F-313:** Choose a food, enter a positive decimal quantity and select one of its listed units. The half, single and double portion buttons use that food's reference amount in the selected unit. The preview and diary use the same values rounded to tenths. Zero, invalid input and unrecordable portions show a reason and disable Add.
- **K2F-314:** Only **Add to diary** creates an entry for the displayed client, date and meal. Cancel leaves the diary as it was. Tap the saved food to revise its portion, move it between meals, or confirm deletion. The sample catalog is local and the existing in-memory diary resets on reload; this flow makes no production food API or Firebase writes.

On Android, starting with 300 kcal, adding 12 tbsp of the oats fixture gave 525 kcal. Editing it to 4 tbsp and moving it to Snacks gave 375 kcal. Deleting it restored 300 kcal. A previous-day entry did not affect today's total. The picker, validation, save and delete controls were exercised at 390 dp, 320 dp with 1.5× text, and 800 dp. Run `npm run test:nutrition` for the calculation and diary tests.

**Meal log verification (Nov 25, 2026):** checked the summary popup, Android Back, all four add buttons and day navigation at 320 dp / 1.5× text, 390 dp, and 800 dp. At 320 dp, saved a 100 kcal entry with the keyboard open, moved it from Breakfast to Snacks, and reopened it. The day still had one entry and 100 kcal. Deleting it returned that day to zero; today's intake stayed at 300 kcal. Nine nutrition tests passed.

[Nutrition target preview](images/nutrition-targets.png)

### Sprint 5: meal subtotals, recent foods and favorites (K2F-310)

- **K2F-315:** Each meal shows its calorie subtotal for the displayed day. Empty meals show **No food logged.**, **0 cal total**, and **+ Add food**. Tap a logged food to change its meal; the entry keeps its ID and its nutrients.
- **K2F-316:** Tap a meal's **+ Add food** to see the last ten distinct foods this client logged, newest additions first. **Favorite** saves the displayed serving. Find it under **Favorites**, even if the original entry is later edited or deleted. Tap its checked **Favorite** button to unstar it. All four collections support name search.
- **K2F-317:** Choose a food to review it for the selected date and meal. A sample food opens with its saved quantity and unit; changing its portion scales all four nutrients. A manual food opens with its serving and nutrient fields filled in. **Add to diary** saves a new entry. If you edited it, **Cancel** or **Back to food picker** asks whether to discard your changes. The meal subtotals and daily intake both use the same dated entries.

Recent foods come from the client's diary in logging order, including backdated additions. A catalog ID identifies a sample food across portions. Manual foods with the same name stay separate when their servings or nutrients differ. Favorites store the food values and portion without the diary ID, date or meal. The in-memory repository retains each client's favorites and diary across navigation and resets when the app reloads. Cross-device history is outside this prototype.

**Android verification:** At 390 dp, repeating yesterday's 12 tbsp of oats as 4 tbsp added 75 kcal to today's Lunch. Moving the copy to Snacks left today's intake at 375 kcal. Editing and deleting the copy left yesterday's 225 kcal entry and its saved favorite intact. Also checked same-name manual foods, Cancel, Back, empty lists for another client, and returning from Home. At 320 dp with 1.5× text and at 800 dp, repeated a manual favorite, added half a sample banana, and checked the meal subtotals. Run `npm run test:nutrition` for the model and repository checks.

[Mobile web Lunch picker with a saved favorite](images/food-diary-recent-favorites.png)

### Sprint 5: coach diary review (K2F-311)

- **K2F-318:** In **Coach → Client List**, open a profile and choose **Nutrition diary and targets**. The client name and date stay visible as you scroll. The coach can read all four meals, servings, nutrients, and meal subtotals. Only the client diary has food-editing controls. Back returns to the selected profile.
- **K2F-319:** The date arrows change the meal list and the four daily nutrient comparisons together. Each comparison uses the client's current plan. **Not assigned** means there is no target. A zero target stays zero, and a positive overage shows the amount above target. The review uses the same entries and calculations as client Nutrition.
- **K2F-320, revised scope:** Coaching feedback uses the client's plan tip. Choose **Edit targets and tips** to update it. **Preview nutrition as [client]** opens the selected day with the same tip. Changing days changes the food log and totals; it does not change the tip.
- **K2F-321:** `npm run test:nutrition` checks client isolation, dated meals, empty days, missing targets, overages, and plan edits. Saving a tip leaves the logged foods and other clients' plans intact. Reloading the app resets this demo.

**Android verification:** At 390 dp, canceled a tip edit, saved a second edit for Alex, then read the saved tip on two dates in client Nutrition. The log showed 300 kcal on the earlier day and 650 kcal on the next. Jordan's empty plan tip stayed empty. At 320 dp with 1.5× text and at 800 dp, checked both roles' tip cards, day navigation, the selected-day preview, and Back.

[Android preview: meals, targets, and the client's nutrition tip](images/coach-diary-review-tablet.png)

## K2F-47 — Workout completion progress

| Subtask | Implementation and evidence |
| --- | --- |
| K2F-169 — indicator | The shared indicator is pinned above the workout's scrolling content and is also visible inside the set-logging modal. It shows the completed/total exercise count, remaining exercises, percentage and a bounded bar. |
| K2F-170 — immediate/restored updates | Completing all performed sets completes that exercise. Editing a confirmed set or adding an unfinished set reverses its contribution. State updates immediately from the session reducer, and pause/reopen restores the same count and percentage. |
| K2F-171 — completion state | **All exercises complete**, the completion accent and 100% appear only when every required exercise is complete. Empty workouts stay at 0%. An incomplete fraction that rounds up is capped at 99%; completion never exceeds 100%. |

When performed rows exist, they determine completion rather than a stale exercise-level flag. Legacy exercise-only completion remains supported. A new session starts at 0% rather than inheriting demo-plan checkmarks. Showing all exercises complete is still distinct from confirming and saving the workout: merely checking the final set never finalizes the attempt.

[Pinned progress preview](images/workout-progress.png)

## Original K2F-125 / K2F-47 automated verification

Run from `K2F/`:

```bash
npm run test:nutrition
npm run test:workouts
npm run test:progress
npx tsc --noEmit
npx expo lint
```

- **135 Node tests pass**, including 8 nutrition cases, 6 progress-domain cases and 2 progress integration cases. The full workout suite now has 105 tests.
- Nutrition tests cover client isolation, coach publication, unchanged historical food, missing/partial/zero targets, no-tip states, scoped food edits, invalid input, stale saves and calendar-day boundaries.
- Progress coverage includes 0/partial/100%, reversal, stale aggregate flags, 199/200 items staying below 100%, pause/reopen, immutable completion and fresh demo sessions.
- TypeScript and changed-file ESLint pass. A missing play-icon style in `PendingVideoWidget` on the base branch was restored to clear its existing TypeScript error.
- Full-project lint retains **30 existing errors and 3 warnings** in DoorOpeningIntro, the root index, and useRecentClientActivity.
- Expo web export passes; no new dependency was needed.

## Original K2F-125 / K2F-47 Android verification

Expo Go / SDK 58, Android 17 emulator:

- Followed the actual coach profile button, edited and canceled a draft, then saved Alex's goal and tip. Previewed the client and confirmed the new target/tip alongside unchanged food values. Removed a macro target and verified **Not assigned**.
- Added a client food entry, compared today with yesterday, and navigated Home → Nutrition. The selected client, updated plan and food remained correct.
- Switched Spencer → Jordan → Alex: distinct goals/tips/food did not leak between clients. Tested a fully unassigned plan, missing tips and an invalid client route.
- Checked every nutrient label/unit, coach guidance, food log, coach form and preview controls at **390 dp / 1×**, **320 dp / 1.5×**, and **800 dp / 1×**.
- The enhanced completion smoke driver checked 0% before starting, immediate 100% inside the set editor, confirmed completion/history, and a new attempt returning to 0% before early ending.
- A two-exercise checkpoint verified 50% with one remaining exercise, visibility after scrolling, the set-modal indicator, and reopening at all three sizes. Final completion restored at 100%.

The shared smoke sandbox removed test assignments/sessions/history and restored the original preview choice. Nutrition fixtures reset on the cleanup reload; original size, density and font scale were restored. Test runs did not write Firebase data. iOS, spoken screen-reader output, and cross-device behavior were not manually tested.
