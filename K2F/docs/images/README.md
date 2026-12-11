# App screenshots

The [nine-screen overview](current-ui-overview.png) includes the current demo login and nutrition diary alongside the Sprint 5 screens. Compare the [client and coach tab bars](floating-nav-android.png): the white oval sits above the bottom edge, and the plus sits between the four tabs. Login and coach detail routes do not have a tab bar. Sheets can cover it.

The Android captures use Expo Go SDK 58 with demo data, normal text and a 390 × 844 dp phone (780 × 1688 px), except for the 800 dp tablet diary. The table identifies the mobile web captures. All current previews come from the running app; the multi-screen sheets combine captures and add labels or spacing.

## When to update screenshots

Review screenshots with every UI change. If a current image would show the wrong layout, control, label, navigation, or interaction state, **replace it in the same PR**. For shared UI such as the tab bar, check both roles and every gallery, crop, or multi-screen preview that includes it. For a new screen or interaction, add a representative capture when it helps explain the change.

Capture the changed screen in the running app with demo data. Keep the existing filename when it still describes the view, update captions and alt text, and open the linked image to verify it. Leave dated design comparisons and original mockups intact. In the PR, link the refreshed images or briefly explain why no screenshot needs updating.

| View | What the screenshot shows |
| --- | --- |
| [Coach Home](coach-dashboard.png) | Form-check inbox and four shortcuts. Video reviews shows three pending videos; Recent Messages shows twelve unread messages. |
| [Client search](coach-client-search.png) | The coach roster filtered to Alex Morgan. |
| [Client Home](client-dashboard-sprint-5.png) · [Resume workout](client-home.png) | Today's assignment before starting and after pausing, with the current goal below. |
| [Dashboard shortcuts](client-recent-messages.png) · [Home before and after scrolling](client-home-layout-preview.png) | Recent messages, nutrition, calendar and history above the floating bar. |
| [Library](workout-library.png) | Strength templates with **Assign or manage** collapsed. |
| [Exercise order](workout-exercise-order.png) · [Prescription editor](prescription-editor.png) | The coach holds Hammer Curl at position 2. Drag grips replace the Up and Down buttons. Reps, weight and rest stay on the prescription card below. |
| [Recorded sets](client-workout.png) · [Pinned workout progress](workout-progress.png) | Two of four exercises complete. Bench Press has three confirmed sets of eight at 135 lb. |
| [Exercise details](exercise-details.png) | The Bench Press prescription, instructions, and labeled sample demonstration. |
| [Workout history: empty](workout-history-empty.png) · [populated](workout-history-list.png) | Spencer's history before logging, then a completed workout and an early finish. |
| [Client messages](client-messages.png) · [Coach inbox and conversation](coach-messages.png) | Back stays at the upper left next to the title. The coach can return to the filtered inbox; the client can search the chat. |
| [Workout video messages](workout-video-messages.png) | Mobile web: the compact Back button returns the client to the message draft or the reviewed submission. Both panels use the MDN CC0 flower clip. |
| [Video review Back button](video-review-back.png) | The same compact button below the coach brand on Spencer's Bench Press review. |
| [Weight chart](weight-progress-chart.png) | Six weight check-ins with All time selected. |
| [Compact goal summary](progress-card-spacing.png) · [Lift PR detail](lift-pr-goal.png) | Three goals on Progress; Bench Press has a 135 lb confirmed best and a 165 lb target. |
| [Progress photo comparison](progress-photo-comparison.png) | Mobile web: two illustrated fixtures selected through the photo picker and compared by date. |
| [Nutrition date controls](nutrition-date-controls.png) · [Daily targets](nutrition-targets.png) | Spencer's white Daily Intake card and food library on mobile web; Alex's expanded breakdown on Android. |
| [Food favorites](food-diary-recent-favorites.png) | Mobile web: the Lunch picker shows a sample serving of rolled oats and a manual oatmeal entry. |
| [Food filters](nutrition-food-filters.png) · [Food editor with keyboard](food-editor-keyboard.png) | Recent and Catalog selected in turn on web; the Android food editor keeps Save and Cancel above the keyboard. |
| [Coach diary review](coach-diary-review-tablet.png) | Android tablet: Alex's meal entries beside daily intake and targets. |
| [Coach goals, nutrition and progress](coach-client-reviews.png) | Mobile web: Alex's selected day, target editor, and dated check-in. |
| [Unsaved changes](unsaved-changes.png) | Leaving an edited goal offers **Keep Editing** or **Discard Changes**. |
| [Login](branded-login.png) | Mobile web: Coach login and Client login on the demo welcome screen. |

## Historical comparisons

These images document earlier releases or design decisions. They are not previews of the current app.

- [Demo 1.0.4 audit](mobile-ui-review-1.0.4.png) and [demo 1.0.5 candidate](mobile-ui-preview-1.0.5.png).
- [Navigation proposals](floating-nav-comparison.png) and [the client/coach design comparison](floating-nav-both-roles.png).
- [Nutrition before and after the scroll-through fix](floating-nav-scroll-through.png).
