# Workout scheduling calendar (K2F-295)

Branch: `spencer/sprint-5/K2F-42-K2F-293-K2F-295/workout-calendar-and-ui-handoff`. Includes PR #66, the client exercise-swap feature.

Before this story, assigned workouts had an assignment timestamp and an optional note such as “Week 5, Day 3”. Neither identified a calendar day. There was no dated coach agenda, client calendar or rescheduling action.

| Subtask | Where to try it | Verified behavior |
| --- | --- | --- |
| **K2F-305: coach scheduling** | On coach Home, open **Workout Library**, then **Workout calendar** for all clients. Enter through a client's **View Workouts** to keep the calendar scoped to them. | **Upcoming** groups dated copies from today forward. Each row names the client and workout. Choose a date when confirming an assignment from the library or builder, or use **Set date / Change date** on a calendar row. Saving changes just that copy. Cancel keeps its previous date. |
| **K2F-306: client calendar** | Open **Calendar** on client Home. Use **Change demo client** on Home to switch clients. | The calendar opens on the current month. Today is highlighted. A bar under a date marks one or more scheduled workouts for this client; the button's accessible name includes the count. Tap any date to see its workouts, including empty days. |
| **K2F-307: shared records and empty states** | On the coach side, clear a date and save. Open **Unscheduled**, pick the same copy and give it a new date. | Both calendars show the move after navigation and restart. Clearing a date keeps the assignment; removing the assignment removes its calendar entry. Empty days, no assignments and no upcoming dates have distinct messages. Date controls remain available. |

## Moving between months and days

Coach and client calendars share the month grid. **Previous** and **Next** move by whole months, including across years. **This month** returns to the current month. The [compact calendar](images/workout-calendar.png) shows four dates per row, each with its weekday. Wider layouts show seven columns starting on Sunday. Both scroll vertically and keep each date at least 48 dp across. **Upcoming** and **Unscheduled** remain available below the grid.

In the day view the selected date sits between two arrow buttons, as it does in Nutrition. Use either arrow to cross day, month or year boundaries. **Back** returns to the month containing the displayed date. Opening a workout and returning keeps the selected day. The coach's date picker is available when setting or changing an assignment date.

## Storage and dates

`scheduledDate` is an optional `YYYY-MM-DD` on the assigned workout. It has no time of day. A free-text schedule note remains separate; older copies without a date appear in **Unscheduled**. Date changes use the assignment ID, client and reviewed revision, so a stale editor cannot overwrite another change or recreate a removed copy. Templates and session archives are separate records.

On a fresh device, the current starter workout is dated today, the next strength workout is dated tomorrow, and the recovery workout is undated. Those dates are saved once. The day labels stay on the same civil date across time zones and daylight-saving changes. A running, paused or ended session takes precedence over its calendar status. The calendar is a local prototype; separate devices do not sync, and it sends no reminders.

## Verification

From `K2F/` run `npm run test:workouts`, `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run check:branding`. The focused suite is `node --test tests/workout-calendar.test.mjs`. It covers multi-client grouping, repeated same-title copies, invalid dates, failed writes, stale revisions, template and history isolation, and restart persistence. Date tests also ran under `America/Los_Angeles` and `Pacific/Kiritimati`.

In Expo Go on a disposable Android API 37 emulator:

- At **390 dp**, moved Spencer's workout from November 29 to December 1 using the native picker. November 29 became empty, November 30 retained its own workout, and December 1 opened the moved copy. Canceling in the picker and canceling the outer form both left the date unchanged.
- Built an Alex assignment with a Push-up alternative. Canceling assignment confirmation discarded its pending date; confirming a new date added one copy. Cleared its date, viewed the no-scheduled-workouts state, and rescheduled it. A separate assignment from the reusable library dated Jordan's copy without changing Spencer's.
- In Alex's client calendar, opened the workout, started it, swapped Bench Press for Push-up, and finished. Both calendars showed **Workout completed**, including after a cold restart. Client navigation did not expose another client's calendar by changing the URL. The scoped coach detail returned to the same day and then to Alex's workout list.
- At **320 dp with 1.5× text** and **800 dp**, exercised date selection across months, Cancel, empty-day navigation, date-group recovery and the calendar's selected state in the quick-access menu. Checked that the custom controls had at least 48 dp tap targets.

TypeScript and lint passed. All **236** tests passed, including **133** workout tests; branding, headings and Back controls passed on **30** exported screens. iOS interaction and spoken screen-reader output were not tested.
