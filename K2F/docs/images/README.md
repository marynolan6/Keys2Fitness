# App screenshots

The [nine-screen overview](current-ui-overview.png) shows full-width ovals and rounded rectangular actions on both dashboards, login, workouts, Nutrition, Messages and Progress. Login and coach detail routes do not have a tab bar. Sheets can cover it.

The Android captures use SDK 58 with demo data, normal text and a 390 × 844 dp phone (780 × 1688 px), except for the 800 dp tablet diary. The app icon shortcuts, Coach Home, workout template shortcut, goal confirmation, food editor and food button feedback come from installed Android builds. Other Android captures use Expo Go. The remaining screens use mobile Chromium. The multi-screen sheets combine running-app captures and add labels or spacing.

## When to update screenshots

Review screenshots with every UI change. If a current image would show the wrong layout, control, label, navigation, or interaction state, **replace it in the same PR**. For shared UI such as the tab bar, check both roles and every gallery, crop, or multi-screen preview that includes it. For a new screen or interaction, add a representative capture when it helps explain the change.

Capture the changed screen in the running app with demo data. Keep the existing filename when it still describes the view, update captions and alt text, and open the linked image to verify it. Leave dated design comparisons and original mockups intact. In the PR, link the refreshed images or briefly explain why no screenshot needs updating.

| View | What the screenshot shows |
| --- | --- |
| [Action rows and inline Edit](action-rows.png) | Android: assignment actions, the coach profile header and the client goal shortcuts. Each pair shares the row with an 8 dp gap. |
| [Press feedback](press-feedback.png) | Android: each row shows a separate press. The menu rows, buttons and Back chevron return to their original colors within half a second. The plus and Profile tab stay highlighted until release. |
| [Save confirmation and expanded cards](motion-and-actions.png) | Android: 154.2 lb saved on Progress, the full workout note below its heading, and the quick-access button in its open state. |
| [Client and coach tab bars](floating-nav-android.png) · [Quick actions](quick-access-android.png) | The default actions for each role float 8 dp above the oval. The plus changes to a white × on red. |
| [Quick action preferences](quick-action-preferences.png) | Client Profile with two shortcuts enabled and coach Preferences with all four enabled. |
| [App icon shortcuts](home-screen-shortcuts.png) | Android launcher menus after a long press on the installed app icon for each role. |
| [Coach Home](coach-dashboard.png) | Form-check inbox and four shortcuts. Video reviews shows three pending videos; Recent Messages shows twelve unread messages. |
| [Client search](coach-client-search.png) | The coach roster filtered to Alex Morgan. |
| [Client Home](client-dashboard-sprint-5.png) · [Resume workout](client-home.png) | Today's assignment before starting and after pausing, with the current goal below. |
| [Dashboard shortcuts](client-recent-messages.png) · [Home before and after scrolling](client-home-layout-preview.png) | Recent messages, nutrition, calendar and history above the floating bar. |
| [Library](workout-library.png) · [Create workout shortcut](workout-templates.png) | The shortcut opens Workout Library with Templates selected and a clear search. The library also shows the results of searching for Strength. |
| [Exercise order](workout-exercise-order.png) · [Prescription editor](prescription-editor.png) | Hammer Curl moved to position 2. The coach can drag a row or edit the prescription below. |
| [Recorded sets](client-workout.png) · [Pinned workout progress](workout-progress.png) | Two of four exercises complete. Bench Press has three confirmed sets of eight at 135 lb. |
| [Paused workout](workout-paused.png) | Android: Resume and End Workout share the same rounded corners below the paused timer. |
| [Exercise details](exercise-details.png) | The Bench Press prescription, instructions, and labeled sample demonstration. |
| [Workout history: empty](workout-history-empty.png) · [populated](workout-history-list.png) | Spencer's history before logging and after completing Upper Body Strength. |
| [Client messages](client-messages.png) · [Coach inbox and conversation](coach-messages.png) | The coach inbox shows the latest message date and unread count. The conversation shows the date and time of older message groups. Back returns to the filtered inbox. |
| [Typing in both roles](message-keyboard.png) | Android: the conversation, draft and Send button above the keyboard. The floating tabs return when the keyboard closes. |
| [Workout video messages](workout-video-messages.png) | The client previews the MDN CC0 flower clip before sending it and opens the submission while it awaits review. |
| [Video review Back button](video-review-back.png) | The chevron beside the coach brand on Spencer's Bench Press review. |
| [Weight chart](weight-progress-chart.png) | Six weight check-ins with All time selected. |
| [Client history and coach review](check-in-history.png) | Mobile web: the expanded client history pairs each measurement with its change. The coach's separate sample feed links dated entries to client progress. |
| [Compact goal summary](progress-card-spacing.png) · [Lift PR detail](lift-pr-goal.png) | A weight goal on Progress and a Bench Press goal with a 135 lb confirmed best and a 165 lb target. |
| [Goal confirmation](goal-save.png) | Save goal turns green and reads Saved for 900 ms before the editor closes. |
| [Progress photo comparison](progress-photo-comparison.png) | Mobile web: two illustrated fixtures selected through the photo picker and compared by date. |
| [Nutrition date controls](nutrition-date-controls.png) · [Daily targets](nutrition-targets.png) | Spencer's Daily Intake summary and the breakdown inside the same card. |
| [Saved foods](food-saved.png) · [Button feedback](food-button-feedback.png) | Mobile web shows Oatmeal in Saved foods. On Android, Save food pulses green and changes to Saved. |
| [Food filters](nutrition-food-filters.png) · [Food editor with keyboard](food-editor-keyboard.png) | Recent and Catalog selected in turn on web. The Android editor keeps Carbohydrates, Fat, Save food and Cancel visible above the keyboard. |
| [Coach diary review](coach-diary-review-tablet.png) | Android tablet: Alex's meal entries beside daily intake and targets. |
| [Coach goals, nutrition and progress](coach-client-reviews.png) | Mobile web: Alex's selected day, target editor, and dated check-in. |
| [Unsaved changes](unsaved-changes.png) | Leaving an edited goal offers **Keep Editing** or **Discard Changes**. |
| [Login](branded-login.png) | Mobile web: Coach login and Client login on the demo welcome screen. |

## Historical comparisons

These images document earlier releases or design decisions. They are not previews of the current app.

- [Demo 1.0.4 audit](mobile-ui-review-1.0.4.png) and [demo 1.0.5 candidate](mobile-ui-preview-1.0.5.png).
- [Navigation proposals](floating-nav-comparison.png) and [the client/coach design comparison](floating-nav-both-roles.png).
- [Nutrition before and after the scroll-through fix](floating-nav-scroll-through.png).
