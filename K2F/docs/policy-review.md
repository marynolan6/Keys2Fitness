# Prototype policies and release review

Open [Privacy & terms](images/privacy-terms.png) from the welcome screen, login, signup, either profile or coach Account settings. On web, open `/policies`. All six sections share one card. Use Back to return to the signup draft.

Keep the [prototype notice](../src/app/policies.tsx), [version recorded at signup](../src/components/PolicyLink.tsx) and actual data flows in sync. A change to what people accept needs a new version and a decision about existing accounts.

## Check signup locally

Use the [loopback emulators](sprint-5-ui-journeys.md#repeat-with-local-accounts) and a fresh test address. On the [signup form](images/account-signup.png), check that Space and Enter toggle the acknowledgement and that opening the notice preserves the draft. The fixture rules reject profile writes. Firebase Authentication can still create the login. The app should sign out, explain the incomplete profile and prevent that login from reaching either dashboard. Both seeded profiles should still open their own dashboards.

## What to check when a feature changes

These are the 20 topics in the [policy reference](https://www.instagram.com/reel/DfqOgGco3yg/), applied to this project. They are review questions, not a determination that every law or store rule applies.

| Topic | Keys2Fitness check |
| --- | --- |
| 1. Privacy policy | Trace each field to its recipient, purpose, storage, retention and deletion path. Distinguish demo, local and [account data](../../README.md#firebase-and-demo-data). |
| 2. Terms and conditions | State the testing purpose, permitted uploads, limits of sample fitness advice and how to get help. Keep terms readable before signup. |
| 3. Cookies and storage | Inventory browser storage, device storage, auth persistence and hosting logs. Clearing the app or site does not delete Firebase data. |
| 4. Cookie consent | The app does not enable optional analytics or ad cookies. Check the actual host and SDKs. Before adding optional tracking, provide equally accessible refusal and withdrawal where required. Never treat signup as tracking consent. |
| 5. Refunds | The prototype has no checkout or subscriptions. Before taking payment, publish the seller, price, renewal, cancellation, refund process and applicable store terms. |
| 6. Form consent | Test signup with an unchecked acknowledgement, read the notice, return to the draft, then check and uncheck it. Keep health sharing, media and marketing choices separate. |
| 7. Necessary data only | Use synthetic fixtures. Limit permissions to the selected files. Do not put personal data in screenshots, URLs, analytics or logs. Reassess every required profile field before the pilot. |
| 8. Analytics | Inspect actual network requests and SDK settings for each build. Document recipients and retention before enabling telemetry. |
| 9. Third-party content | Inspect exercise, chat and coach review screens. No remote clip request should occur before **Load video**. Name the host before loading. Local files must stay local. |
| 10. Accessibility | Test large text, reduced motion, focus, screen readers and error recovery. Publish a working support channel and known limitations. |
| 11. Alternative text | Describe meaningful images, provide text equivalents for charts and hide decorative icons or initials. Review captions and alternatives for new video content. |
| 12. Contrast | Run `node --test tests/theme-contrast.test.mjs`. Check focus, outlines, pressed and disabled states on the rendered background. |
| 13. Keyboard-friendly forms | Check Tab, Shift+Tab, activation, dismissal, error announcements and reachable actions above the on-screen keyboard. |
| 14. Clear button labels | State what happens and which record changes. Keep the accessible name consistent with visible text. Confirm destructive actions separately. |
| 15. Authentic reviews | Keep sample messages, workouts, reviews and results labeled. Never publish them as testimonials. Verify provenance and permission before publishing a real endorsement. |
| 16. Supported claims | Require evidence for outcomes, qualifications, pricing, privacy and security promises. Sample plans and automated totals cannot establish medical or fitness results. |
| 17. Business details | Team 404 develops this prototype for Keys2Fitness. The sponsor must confirm the operating entity, applicable address, contact channels and support owner before distribution. |
| 18. Copyright | Record ownership or permission for each logo, photo, video, font, fixture and dependency. The sample is [MDN's CC0 flower clip](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4). Check notices in the final package. |
| 19. Local laws | Identify the operator, user locations and ages with counsel. Review consumer, disability, children's and health-data laws, legal bases and breach duties for those locations. |
| 20. Other risks | Review fitness safety, user content reporting, access control, account deletion, exports, backups, retention and incident handling before inviting real clients. |

## Before collecting real client data

The sponsor must supply a monitored private contact, retention periods, deletion and export procedures, eligible users and service regions. Confirm which providers receive data and who can access it. The current local profile and workout stores are shared on the device. Role selection is not access control. The repository's [read-only emulator rules](../tests/firebase/firestore.rules) are not deployment rules. Verify real authorization, account isolation, signup write permissions and deletion across providers in staging. Obtain legal review of the actual service and publish the approved policy URL and store disclosures.

References: [Firebase privacy and security](https://firebase.google.com/support/privacy), [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Google Play user data](https://support.google.com/googleplay/android-developer/answer/10144311), [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/).
