<p align="center">
  <img src="K2F/assets/images/K2F-Logo.png" alt="Keys2Fitness logo" width="300" />
</p>

<h1 align="center">Keys2Fitness</h1>
<p align="center">Team 404 · Senior Project</p>

Keys2Fitness is a React Native app for a personal fitness coaching business. Coaches prescribe workouts and nutrition targets. Clients record sets, meals, and weight measurements. Expo targets Android and iOS and provides a web preview.

## Contents

- [About the project](#about-the-project)
- [Team](#team)
- [Features and implementation status](#features-and-implementation-status)
- [App screenshots](#app-screenshots)
- [Technology and architecture](#technology-and-architecture)
- [Entity relationship diagram](#entity-relationship-diagram)
- [Getting started](#getting-started)
- [Testing and quality](#testing-and-quality)
- [CSC 191 backend roadmap](#csc-191-backend-roadmap)
  - [Deployment](#deployment)
- [Services and costs](#services-and-costs)
- [Project documentation](#project-documentation)

## About the project

A coach can save a reusable plan, select clients, and confirm an assignment. Each client receives a copy that survives edits to the template. Clients can pause a workout, resume it, and review the reps and weight they recorded.

To try both roles on one device, choose **Coach login** or **Client login**. Use **Profile → Switch demo role** to return to the chooser. Cross-device assignment is on the [CSC 191 roadmap](#csc-191-backend-roadmap).

## Team

| Team member | Role |
| --- | --- |
| Spencer Le Bleu | Team lead / developer |
| Mary Nolan | Developer |
| Simrandeep Kaur | Developer |
| Jaden Saechao | Developer |
| Jubreen Dhillon | Developer |
| Anthony Thompson | Developer |

**Client:** Keys2Fitness personal fitness coaching business

**Course instructor:** Kenneth Elliott

## Features and implementation status

The project is a working UI prototype with selected Firebase-backed features. **Local/demo data and Firebase-backed data are currently separate sources.** Selecting a demo workout client does not switch the signed-in Firebase account.

| Area | Current implementation |
| --- | --- |
| Accounts and login | Demo login opens the selected dashboard without credentials or a Firebase session. In [account mode](#firebase-and-demo-data), email/password sign-in uses the account's Firestore role. |
| Coach dashboard and client list | Review the oldest form check from the top card or open the full queue from **Video reviews**. The tile counts pending client videos. **Messages** shows the unread count and opens the list of recent messages. Active clients and workout activity have their own tiles. |
| Workout library | Search reusable templates and assigned workouts by name or exercise. Open an item for its prescription and notes, edit a template, or change a recommendation on a client's copy. |
| Exercise prescriptions | Add catalog or custom exercises. Hold and drag a row to set its place in the workout. Saving keeps its sets, reps, weight, rest, instructions and alternative together. [Exercise order walkthrough](K2F/docs/workout-builder-testing.md#exercise-order) |
| Workout assignment | Confirm named recipients and an optional date, then edit or remove a client's assigned copy. The source template, other assignments and completed history stay intact. |
| Workout calendar | Both roles start on the current month with today highlighted and scheduled days marked. Tap a date for the daily list, step between days with the arrows, or use Back to return to that month. Coaches can schedule, move or clear assignment dates. [Calendar walkthrough](K2F/docs/workout-calendar.md) |
| Client-specific recommendations | Edit an existing assigned exercise's recommendation independently of reusable instructions and prescriptions, scoped to the client, workout, and exercise. |
| Workout tracking | Log reps and pounds per set, review the entries before finishing, and see those same values in history. A pinned indicator shows completed/remaining exercises and restored progress; 100% is reserved for all exercises complete. |
| Workout history | Open Progress or choose Workout history on client Home to review completed workouts, recorded sets, and active time saved on this device. |
| Profiles and preferences | Leaving Profile discards unsaved edits. Client profile changes persist on the device. Coach profile changes last for the session. Both roles can [customize the + menu](K2F/docs/images/quick-action-preferences.png). |
| Goals and weight measurements | Set a body-weight, lift PR or measurement goal for the selected demo client. Home shows their first goal. Signed-in users can also manage their Firestore weight target and check-ins. [Goal walkthrough](K2F/docs/weight-progress-chart.md#your-goals) |
| Weight progress chart | Client Progress plots sample check-in weights in pounds over 30 days, 90 days, or all time. [All-time chart preview](K2F/docs/images/weight-progress-chart.png) |
| Messaging | Clients can send MP4 form checks and read feedback on each video. Coaches can send playable MP4 demonstrations to a client in the same conversation. Messages and reviews are shared within the demo session and reset on reload. [Video messaging walkthrough](K2F/docs/video-review-testing.md#send-and-review-a-workout-video-k2f-66) |
| Progress photos | Clients can preview and date JPG/PNG images, browse their newest-first session gallery, and compare two photos side by side. [Progress photo walkthrough](K2F/docs/progress-photos.md) |
| Check-ins | Add, edit and delete check-ins on Progress. Profile shows the latest weight and date. Each demo client has separate readings for the session. |
| Nutrition | See daily intake and meal totals, then add a food from Recent, Saved foods or Catalog. Each demo client has a separate list of saved servings for the session. [Saved foods walkthrough](K2F/docs/nutrition-and-workout-progress.md#saved-foods) |
| Coach client review | Search the client list by name, edit the client's daily calorie and macro goals, compare a day's intake with those targets, or review recent check-ins. The [nutrition overview](K2F/docs/coach-client-review.md) links to the [detailed food diary and plan tip](K2F/docs/nutrition-and-workout-progress.md#sprint-5-coach-diary-review-k2f-311). |
| Media and notifications | **Load video** contacts the host shown on the sample clip. Locally selected files open directly. Production media workflows and notifications remain integration work. |
| Privacy and terms | Read the [six sections in one card](K2F/docs/images/privacy-terms.png) before signing up or from either profile. See [prototype policies and release review](K2F/docs/policy-review.md). |

## App screenshots

Tap **+** on the [floating tab bar](K2F/docs/images/floating-nav-android.png) to open [quick actions](K2F/docs/images/quick-access-android.png). [Clients](K2F/docs/client-quick-access-testing.md#floating-menu) can log food or exercise and add a check-in or goal. [Coaches](K2F/docs/coach-quick-access-testing.md#floating-menu) can start with a [workout template](K2F/docs/images/workout-templates.png), message a client or review videos and check-ins. Tap **×** to close the menu.

In an installed build, open the app once and choose your role. Then press and hold the [Keys2Fitness app icon](K2F/docs/images/home-screen-shortcuts.png) to use the same shortcuts. Change them under **Quick actions** on client Profile or in coach Profile under **Preferences**. Expo Go and web support the in-app menu only.

[Typing with the keyboard open](K2F/docs/images/message-keyboard.png) · [Save confirmation, expanded coach's note and open menu](K2F/docs/images/motion-and-actions.png)

<table>
  <tr>
    <th>Coach dashboard</th>
    <th>Workout library</th>
    <th>Exercise prescription editor</th>
  </tr>
  <tr>
    <td><a href="K2F/docs/images/coach-dashboard.png"><img src="K2F/docs/images/coach-dashboard.png" alt="Coach dashboard with Spencer's Bench Press in the oldest-review card and three pending videos on the Video reviews tile" width="240" /></a></td>
    <td><a href="K2F/docs/images/workout-library.png"><img src="K2F/docs/images/workout-library.png" alt="Workout Library filtered to strength templates, with Assign or manage below Upper Body Strength" width="240" /></a></td>
    <td><a href="K2F/docs/images/prescription-editor.png"><img src="K2F/docs/images/prescription-editor.png" alt="Bench Press prescription set to three sets of eight reps at 135 lb, with optional rest and lifting instructions" width="240" /></a></td>
  </tr>
  <tr>
    <th>Client workout</th>
    <th>Exercise details</th>
    <th>Client messaging prototype</th>
  </tr>
  <tr>
    <td><a href="K2F/docs/images/client-workout.png"><img src="K2F/docs/images/client-workout.png" alt="Upper Body Strength paused at 50%, with three confirmed Bench Press sets and a last set of 8 reps at 135 lb" width="240" /></a></td>
    <td><a href="K2F/docs/images/exercise-details.png"><img src="K2F/docs/images/exercise-details.png" alt="Bench Press targets and instructions followed by the sample video host and Load video button" width="240" /></a></td>
    <td><a href="K2F/docs/images/client-messages.png"><img src="K2F/docs/images/client-messages.png" alt="Client chat with Back beside Coach Keys, video messages below, and the message field above the floating tabs" width="240" /></a></td>
  </tr>
</table>

The [nine-screen overview](K2F/docs/images/current-ui-overview.png) includes client search, Nutrition, and Progress. The [Client Home preview](K2F/docs/images/client-home-layout-preview.png) shows the dashboard before and after scrolling. Compare [assignment, profile and goal buttons](K2F/docs/images/action-rows.png) or open the [screenshot index](K2F/docs/images/README.md) for individual screens and capture details.

## Technology and architecture

| Technology | Purpose |
| --- | --- |
| React Native + Expo SDK 58 | Shared mobile application and development tooling |
| React 19 + TypeScript | Component UI and typed application/domain models |
| Expo Router | File-based navigation for coach and client flows |
| Firebase Authentication | Email/password account creation and sign-in |
| Cloud Firestore | Current user documents, weight goals, and weight measurements; additional backend integration is planned |
| AsyncStorage | Local workout library, assignments, session checkpoints/history, profile preferences, and read markers |
| Git + GitHub | Feature branches, pull requests, and team code review |
| Figma + Jira | UI design, user stories, subtasks, and sprint planning |

### Application structure

```text
Screens and reusable components
             ↓
Controller hooks and explicit workflow reducers
             ↓
Application services and pure domain functions
             ↓
Repository interfaces
             ↓
Local storage adapters / Firebase integrations
```

The workout subsystem separates prescription data from performed sets, preserves assigned workout snapshots, and serializes local storage operations. Its repository boundaries provide a place to introduce remote persistence while retaining the tested domain behavior. Some earlier screens still call Firebase directly; the layered structure is not yet uniform across the whole app.

```text
Keys2Fitness/
├── README.md                 Project overview and roadmap
└── K2F/                      Expo application — run npm commands here
    ├── assets/images/        Logo and application image assets
    ├── design-references/    Original screen mockups
    ├── docs/                 Architecture, setup, and verification notes
    ├── src/
    │   ├── app/              Expo Router screens and layouts
    │   ├── components/       Reusable UI
    │   ├── hooks/            Workflow controllers
    │   ├── workouts/         Workout domain, services, reducers, and storage
    │   ├── clients/          Demo client directory and state
    │   ├── messages/         Conversation UI, search, and read state
    │   ├── goals/            Goal calculations and sample data
    │   ├── profile/          Profile validation and local persistence
    │   ├── checkins/         Check-in models and sample data
    │   └── lib/              Firebase initialization and local storage queue
    └── tests/                Logic/integration tests and Android smoke drivers
```

More detail: [Workout architecture](K2F/docs/workout-architecture.md) · [State-machine audit](K2F/docs/implicit-state-machines.md)

## Entity relationship diagram

**Conceptual ERD — draft for backend integration and team review.** This diagram describes the core coaching/workout relationships using the current domain models. It is not a claim that every entity below is already a Firestore collection. In the local prototype, exercise and performed-set records are nested in workout/session JSON; workout clients use demo IDs rather than authenticated user IDs.

```mermaid
erDiagram
    USER ||--o{ WORKOUT_ASSIGNMENT : receives
    USER ||--o| CURRENT_GOAL : tracks
    USER ||--o{ WEIGHT_ENTRY : records
    WORKOUT_TEMPLATE ||--|{ TEMPLATE_EXERCISE : contains
    WORKOUT_TEMPLATE ||--o{ WORKOUT_ASSIGNMENT : copied_into
    WORKOUT_ASSIGNMENT ||--|{ ASSIGNED_EXERCISE : snapshots
    WORKOUT_ASSIGNMENT ||--o{ WORKOUT_SESSION : attempted_as
    WORKOUT_SESSION ||--|{ SESSION_EXERCISE : records
    SESSION_EXERCISE ||--o{ PERFORMED_SET : contains

    USER {
        string uid PK
        string email
        string role
    }
    WORKOUT_TEMPLATE {
        string id PK
        string title
        string updatedAt
    }
    TEMPLATE_EXERCISE {
        string id
        string name
        int sets
        int reps
        number weightLb
        int restSeconds
        string instructions
    }
    WORKOUT_ASSIGNMENT {
        string id PK
        string clientId FK
        string templateId FK
        string assignedAt
    }
    ASSIGNED_EXERCISE {
        string id
        string instructions
        string recommendation
    }
    WORKOUT_SESSION {
        string sessionId PK
        string workoutId FK
        string outcome
        number startedAt
        number finishedAt
    }
    SESSION_EXERCISE {
        string id
        boolean completed
    }
    PERFORMED_SET {
        string id
        string actualReps
        string actualWeightLb
        boolean completed
    }
    CURRENT_GOAL {
        string title
        number startWeightLb
        number targetWeightLb
        string startDate
    }
    WEIGHT_ENTRY {
        string id PK
        string date
        number weightLb
    }
```

`USER → WORKOUT_ASSIGNMENT` is a target integration relationship: the demo-client directory still needs to be linked to authenticated accounts. Template deletion preserves existing assigned snapshots, so `templateId` is a provenance reference rather than an enforced SQL foreign key. Nested exercise/set IDs are scoped by their parent template, assignment, or session; they are not necessarily globally unique database keys. Optional fields and draft/unstarted states are simplified in this conceptual view.

The current Firestore paths used in code are:

```text
users/{uid}
users/{uid}/goals/current
users/{uid}/weightEntries/{entryId}
```

Coach/client linking, conversations, notifications, nutrition, and media storage require further backend modeling. Replace or extend this draft with the team's approved ERD as those designs are finalized.

## Getting started

### Prerequisites

- Use Node.js 24.12 or newer on the Node 24 LTS line. The tests and Expo export also run on Node 22.23.2, but several locked Firebase packages require Node 24.12 or newer.
- npm and Git.
- An Android emulator or a phone with an Expo Go version compatible with SDK 58. An iOS simulator requires macOS and Xcode.
- Access to an authorized Firebase project for account and Firestore-backed features.

### Install and run

```bash
git clone https://github.com/marynolan6/Keys2Fitness.git
cd Keys2Fitness/K2F
npm ci
npm start
```

Scan the QR code with Expo Go, or use the development-server shortcuts for an available emulator/simulator.

```bash
npm run android   # Start Expo for Android
npm run ios       # Start Expo for iOS
npm run web       # Start the web preview
```

For emulator and WSL networking instructions, see [Android development setup](K2F/docs/android-setup.md).

### Firebase and demo data

The default demo opens without Firebase. For email/password testing, follow the [local emulator walkthrough](K2F/docs/sprint-5-ui-journeys.md#repeat-with-local-accounts). To use an authorized cloud project, configure its web-app connection values in [`K2F/src/lib/firebase.ts`](K2F/src/lib/firebase.ts), enable Email/Password and Firestore, and start Expo with `EXPO_PUBLIC_ACCOUNT_LOGIN=1 npm start`. Restart Expo without either account or emulator flag to return to the demo. The demo APK build always uses the role chooser.

- On the [signup form](K2F/docs/images/account-signup.png), read the notice and check the box to enable **Create account**. A successful signup saves the `client` role, `acceptedTermsVersion` and `createdAt` with the profile in `users/{uid}`. The [local signup check](K2F/docs/policy-review.md#check-signup-locally) covers a denied profile write.
- A coach test account needs a corresponding user document with `role: "coach"`, provisioned by the team/project administrator. There is no in-app role-changing feature.
- Live signup, login, goals, and measurements depend on the Firebase project's configuration and access rules.
- Workout templates and demo-client assignments are stored on the device. They do not automatically synchronize to another phone or Firebase user.
- This repository does not currently include deployed Firestore security-rule or backend-function configuration. Production authorization is part of the integration roadmap.

## Testing and quality

Run these commands from `K2F/`:

```bash
npm test
python3 -B tests/workout-sandbox-test.py
npx tsc --noEmit
npm run lint
npm run check:branding
```

`npm test` runs every Node test in `K2F/tests`. For a workout-only run, use `npm run test:workouts`. The Python command checks fixture cleanup without a device. The [Android smoke drivers](K2F/docs/smoke-test-cleanup.md) exercise the UI and restore workout data after each run. See the [repository audit](K2F/docs/codebase-audit.md) for the checks run on this branch.

The [Sprint 5 UI handoff](K2F/docs/sprint-5-ui-journeys.md) records client and coach walkthroughs, Firebase Emulator setup, responsive checks and release limitations. The [Back button standard](K2F/docs/theme-standards.md#back-buttons) includes the mobile web video review preview.

For UI changes, [review and refresh the affected screenshots](K2F/docs/images/README.md#when-to-update-screenshots) in the same PR.

<a name="next-semester-roadmap"></a>

## CSC 191 backend roadmap

The CSC 190 prototype uses Firebase for sign-in and account weight records. A coach can already [edit a demo client's nutrition targets (K2F-132)](K2F/docs/coach-client-review.md). In CSC 191, the assigned coach will [save those targets to Firebase (K2F-534, 5 points)](https://csus-team-404.atlassian.net/browse/K2F-534). Coach and client will then [compare the same day's meals with those targets (K2F-420, 3 points)](https://csus-team-404.atlassian.net/browse/K2F-420) on separate phones.

The December 2, 2026 [Jira backlog](https://csus-team-404.atlassian.net/browse/K2F-323) schedules **70 stories totaling 328 team hours** for the backend, an invited demonstration or pilot, and business handoff. One point is one hands-on person-hour. The table groups story points by feature; each estimate already includes its subtasks. The plan averages 65.6 team hours per sprint, or about 10.9 hours per person across six team members. These are estimates, not individual assignments.

| Jira sprint (2027) | Scheduled work (points by feature) | Stories | Team hours (avg. per person) | End-of-sprint demonstration |
| --- | --- | ---: | ---: | --- |
| [5 · Jan 25–Feb 8][backend-s5] | Pilot scope and account ownership (6); Firebase environments and automated checks (12); sign-in and recovery (12); coach/client linking (14); profiles and preferences (9); native Firebase setup and demo data isolation (10). | 15 | 63 (10.5) | A client accepts an invitation and stays signed in after a restart. Their coach can open their profile; an unrelated coach cannot. |
| [6 · Feb 8–22][backend-s6] | Workout templates (10); assignment copies (12); calendars (8); offline set logging and resume (12); completion history (10); coach activity (8); signed staging builds (7). | 13 | 67 (11.2) | A client logs sets offline against a coach's assignment. Retrying after reconnect leaves one history entry with the recorded reps and weight. |
| [7 · Feb 22–Mar 8][backend-s7] | Private chat (12); unread counts, typing and search (11); notification inbox and reminders (10); push delivery (10); private media storage (18); video messages and feedback (11); reporting and blocking (8). | 17 | 80 (13.3) | A client sends a form-check video and reopens the coach's feedback on that clip. The phone alert reveals no private content. |
| [8 · Mar 8–22][backend-s8] | Check-ins (10); goals and progress review (11); food diary (12); nutrition targets and tips (8); private progress photos (8); consent, data export and account deletion (14). | 14 | 63 (10.5) | Coach and client see the same meals and targets. Only the client can open their progress photos. Deleting one test account leaves the other client's records intact. |
| [9 · Mar 22–Apr 5][backend-s9] | Pilot monitoring and usage limits (10); migration and recovery (12); device and accessibility testing (14); signed pilot candidate (4); pilot deployment (7); observation and handoff (8). | 11 | 55 (9.2) | Invited users install the signed app and complete a coach/client workout on the live pilot backend. The business takes over alerts, backups and support. |
| **Scheduled total** | | **70** | **328 (54.7)** | |

### Deployment

**May 14, 2027 remains the project milestone.** The five two-week Jira sprints run from January 25 to April 5. In Sprint 5, the team and sponsor will reconcile that calendar with the May milestone and confirm availability and the pilot distribution channel. Later sprint estimates are forecasts.

Before inviting users, the team will rehearse a backup restore, check access rules and test the signed build on an iPhone and an Android phone. After [pilot deployment](https://csus-team-404.atlassian.net/browse/K2F-561), the business custodian will practice recovery and support. Handoff includes at least 72 elapsed hours of observation; only hands-on checks and response time count toward the estimate.

**Unscheduled follow-ups:** 10 stories add 52 team hours, bringing the full refined backlog to **80 stories and 380 team hours**. These include store enrollment and test tracks, public privacy and moderation workflows, broader load testing, store review and [public rollout](https://csus-team-404.atlassian.net/browse/K2F-563). Public release has no scheduled date.

[backend-s5]: https://csus-team-404.atlassian.net/issues/?jql=project%20%3D%20K2F%20AND%20parent%20%3D%20K2F-323%20AND%20sprint%20%3D%205
[backend-s6]: https://csus-team-404.atlassian.net/issues/?jql=project%20%3D%20K2F%20AND%20parent%20%3D%20K2F-323%20AND%20sprint%20%3D%206
[backend-s7]: https://csus-team-404.atlassian.net/issues/?jql=project%20%3D%20K2F%20AND%20parent%20%3D%20K2F-323%20AND%20sprint%20%3D%207
[backend-s8]: https://csus-team-404.atlassian.net/issues/?jql=project%20%3D%20K2F%20AND%20parent%20%3D%20K2F-323%20AND%20sprint%20%3D%208
[backend-s9]: https://csus-team-404.atlassian.net/issues/?jql=project%20%3D%20K2F%20AND%20parent%20%3D%20K2F-323%20AND%20sprint%20%3D%2038

## Services and costs

The current app uses Firebase Authentication and Cloud Firestore through the Firebase client SDK; it does not require a separately hosted custom API server for its existing local workout flows. Cloud messaging, media storage, and any backend functions are planned integrations rather than completed services.

| Cost area | Planning basis |
| --- | --- |
| Development and builds | Expo provides local development tooling and optional hosted EAS services. Build quotas and paid-plan needs depend on the selected plan. |
| Authentication and database | Firebase charges/quotas depend on the product, plan, operations, storage, and traffic. Estimate actual users and usage before setting a production budget. |
| Media and backend processing | Revisit storage, transfer, and compute costs when video/photo and backend-function requirements are finalized. |
| App distribution | Apple and Google developer enrollment fees are separate from backend and build costs. |

**Budget status:** a workload-based production estimate still needs team/client review. Development within a free allowance is not a guaranteed zero-cost production deployment.

Official references: [Expo pricing](https://expo.dev/pricing) · [Firebase pricing](https://firebase.google.com/pricing) · [Apple Developer enrollment](https://developer.apple.com/programs/enroll/) · [Google Play registration](https://support.google.com/googleplay/android-developer/answer/6112435)

## Project documentation

### UI skills and project standards

The [shared UI rules](K2F/docs/theme-standards.md#shared-ui-rules) apply to both roles. OpenCode loads these mobile adaptations from `K2F/docs/agent-skills`. Restart OpenCode after updating this checkout. Run `opencode debug skill` from the root or `K2F/` to check discovery. Other agents can follow the linked files.

| Command | Example |
| --- | --- |
| [`/emil-design-eng`](K2F/docs/agent-skills/emil-design-eng/SKILL.md) | Review the quick menu's opening, interruption and reduced-motion behavior. |
| [`/better-typography`](K2F/docs/agent-skills/better-typography/SKILL.md) | Check the goal editor's labels and numbers at 320 dp with large text. |
| [`/prototype`](K2F/docs/agent-skills/prototype/SKILL.md) | Compare three ways to present a paused workout in a temporary preview. |

The skills credit the upstream revisions by Emil Kowalski and Jakub Krehel. See the [MIT notices](K2F/docs/agent-skills/ui-skills-LICENSE.txt). For data collection, embedded content and public releases, see [policy review](K2F/docs/policy-review.md).

### Ponytail coding and review

Start OpenCode from the repository root (restart existing sessions). The project config loads the official Ponytail **5.3.3** plugin and the app’s engineering instructions. Use `/ponytail-help` to see commands, `/ponytail-review` before a PR, or `/ponytail-audit` for a repository-wide review. Verify findings against the code and run the checks required by [the project instructions](K2F/AGENTS.md).

For Cline, open `K2F/` in VS Code and enable `02-ponytail.md` as described in [Cline setup](K2F/docs/cline-setup.md). Cline uses the rules-only integration; the slash commands above are for OpenCode. When upgrading, update both the plugin pin in `opencode.json` and the [upstream Cline rule](https://github.com/DietrichGebert/ponytail/blob/7801d061243d7b753bad0e0b3c057cd250b11755/.clinerules/ponytail.md) together ([MIT license](K2F/docs/third-party/ponytail-LICENSE.txt)).

### Reference guides

For **every code change**, follow the [shared workflow](K2F/AGENTS.md#required-workflow-for-every-code-change). Use Ponytail and pstack’s [Subtract Before You Add](https://github.com/cursor/plugins/blob/7a583913eb1b8d1a0ee76753d1a2cf072e7b54f9/pstack/skills/principle-subtract-before-you-add/SKILL.md) during implementation. Run two passes of [Thermo-Nuclear Code Quality Review](https://github.com/cursor/plugins/blob/7a583913eb1b8d1a0ee76753d1a2cf072e7b54f9/cursor-team-kit/skills/thermo-nuclear-code-quality-review/SKILL.md) on the code, then use pstack’s [Unslop](https://github.com/cursor/plugins/blob/7a583913eb1b8d1a0ee76753d1a2cf072e7b54f9/pstack/skills/unslop/SKILL.md) on the writing. All rubrics are available inside `K2F/`. If your agent does not discover repository instructions, set `K2F/AGENTS.md` as its always-on project instruction file before starting a coding session.

- [Workout architecture and persistence](K2F/docs/workout-architecture.md)
- [Workout builder verification](K2F/docs/workout-builder-testing.md)
- [Assignment flow verification](K2F/docs/workout-assignment-testing.md)
- [Prescription and recommendation verification](K2F/docs/workout-prescription-testing.md)
- [Workout completion/history verification](K2F/docs/workout-completion-testing.md)
- [Per-set performance and review verification](K2F/docs/set-performance-testing.md)
- [Completed-workout browsing and state-machine verification](K2F/docs/workout-history-testing.md)
- [Weight progress chart verification](K2F/docs/weight-progress-chart.md)
- [Assigned nutrition and workout progress verification](K2F/docs/nutrition-and-workout-progress.md)
- [Automatic smoke-test cleanup and recovery](K2F/docs/smoke-test-cleanup.md)
- [Application state-machine audit](K2F/docs/implicit-state-machines.md)
- [Theme and UI standards](K2F/docs/theme-standards.md)
- [Required screen branding and review checks](K2F/docs/theme-standards.md#required-screen-branding)
- [Android environment setup](K2F/docs/android-setup.md)
- [Original UI design references](K2F/design-references)
- [Contributor/agent development instructions](K2F/AGENTS.md)
