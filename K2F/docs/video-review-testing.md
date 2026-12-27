# Coach video review queue (K2F-58 / K2F-265, 266, 267)

Open **Video reviews** on coach Home for the full queue. Choose **Review next video** in the **+** menu to open the oldest pending submission. Sending feedback marks it reviewed.

The queue starts with three pending samples and one reviewed sample from
`src/videoReviews/mockVideoSubmissions.ts`. They use the same labeled CC0 clip. Clients can also
select an MP4 in Messages. Both roles can play that local file and read its review in the same app
session. Reloading the app resets the demo conversations and reviews.

Remote samples show the [host and a Load video button](images/video-review-back.png) in coach review, chat and exercise details. Check that the app sends no request to that host until you choose **Load video**. The clip should then load paused. Files you pick on the device open directly.

**Dashboard integration:** The top card opens the oldest pending submission. The **Video reviews** tile shows the same pending count and opens the full queue, including reviewed submissions. Opening a video or reading its chat message leaves it pending; sending feedback removes it from the count. At zero the card says **All caught up** and the tile stays available. The client-list badge and profile form checks use the same review store.

Set `PREVIEW_NO_VIDEOS = true` in the mock file to start with an empty queue.

## Send and review a workout video (K2F-66)

1. **Client → Messages:** Tap the paperclip beside the message field and choose an MP4. Canceling the system picker keeps the text and any existing selection. Tap the filename to play the preview, replace the clip, or remove it. Selecting or playing a clip does not send it. **K2F-99, K2F-100.**
2. **Send:** Add an optional caption and tap **Send**. The video appears in the selected demo client's conversation as **Awaiting review**. **K2F-101.**
3. **Coach → Messages:** Open that same client's conversation, tap **Open review**, play the video, and send feedback. The coach's existing **Video reviews** queue opens the same submission.
4. **Client → Messages:** Tap **View video** on the submission labeled **Feedback received**. Back returns to the same chat row. Video cards in search results open the same detail. To try readback without picking a file, preview Alex Morgan and open the reviewed **Romanian Deadlift** sample. **K2F-308.**

[Mobile web preview: Back to the draft or the submitted video](images/workout-video-messages.png)

The [client chat](images/client-messages.png) and [coach inbox and conversation](images/coach-messages.png) keep Back above the scrolling content. Returning from a coach thread keeps the inbox search or reopens the client profile or dashboard that led to it. The compact Back inside a video preview closes only the preview.

### Coach demonstration videos

In **Coach → Messages**, open a client conversation and tap the paperclip. Choose an MP4, preview it, optionally add a caption, and tap **Send**. Both sides can open **View demo** in that thread. The client can also find it by file name or caption in conversation search. A coach demo counts as an incoming client message. Only client form checks enter the review queue.

### Backend handoff

`src/messages/conversationRepository.ts` publishes a client form check and its chat entry together. A `form-check` attachment holds the `videoId`; that ID and the client ID identify the feedback. A `demo` attachment lives on the coach's message and carries the playable file reference and caption. A repeated Send for the same draft does not duplicate it. The prototype uses one coach and the selected demo-client ID as the thread identity.

Android uses the read grant from the system picker, iOS uses a picker cache copy, and the browser uses an object URL. These references only work on the picking device. For the backend, resolve the conversation from the authenticated coach and client, upload the media to restricted storage, and save its storage reference with the message. Create a review only for a client submission. Check membership and coach review permissions on the server. Publish the message after the upload succeeds, and retain the draft if it fails. This prototype performs no Firebase uploads or feedback writes.

### Verification

`node --test tests/video-messages.test.mjs tests/video-reviews.test.mjs` covers file selection rules, duplicate sends, same-name clips, wrong-client reads and writes, and feedback isolation. On Android at 390 dp, 320 dp with 1.5× text, and 800 dp, selected and played an MP4, sent it with a caption, reviewed it from the coach thread, and read the response from the client thread. At 390 dp, also checked replacement, removal, cancellation, another client's feedback, and returning to an older chat row. Browser checks covered local playback, an unsupported file, draft preservation, and reopening a video from search. The MP4 used for these checks was the MDN CC0 flower sample.

Tested coach demonstration sending and client playback at the same three Android sizes and coach playback on web. At 390 dp, sent the same filename in both directions; only the client form check received feedback or changed the review queue.

## Files

- `src/videoReviews/videoReview.ts`: plain rules (pending/reviewed split and order, completing a review, date label)
- `src/videoReviews/videoReviewStore.ts`: coach review subscriptions and submission through the conversation repository
- `src/app/coach-videos/index.tsx`: the queue (K2F-265)
- `src/app/coach-videos/[videoId].tsx`: play and review one video (K2F-266, K2F-267)
- `src/components/VideoPlayerCard.tsx`: player shared with the exercise demonstration video (K2F-71)
- `tests/video-reviews.test.mjs`: 9 unit tests

## Manual checks

1. On coach Home, tap **Video reviews**. "Awaiting review (3)" lists Spencer and Alex Morgan,
   oldest first, each with exercise, submitted date, note (if any) and an "Awaiting review" badge.
   "Reviewed (1)" below has a green check badge.
2. Open a waiting sample and choose **Load video**. **Play video** starts it and switches to **Pause video**. After the clip ends, **Play video** starts it again from the beginning.
3. Send feedback stays disabled while the box is empty or only spaces. Type feedback; the box stays
   above the keyboard. Send shows "Feedback saved. Video marked as reviewed." and the feedback.
4. Back (button or Android Back) returns to the queue. The video moved to Reviewed and the count dropped.
5. Opening a reviewed video shows the saved feedback with no input box.
6. `/coach-videos/unknown` shows "Video not found" with a way back.

## Verified (Nov 18, 2026)

- Web (Expo web): 375 px, 320 px (no sideways scroll), 768 px tablet. Steps 1 to 6.
- Android emulator (Pixel profile, API 36, Expo Go 58): steps 1 to 5 at ~411 dp; queue and review
  screen at 320 dp with 1.5x font; menu, queue, video, Android Back twice to coach home.
- iOS simulator (iPhone 16, Expo Go 58): play, replay after the end, typing with the keyboard open, send.
- Not tested: iOS large text, offline on this screen (same player as K2F-71, which was tested offline),
   real tablet hardware.

## Dashboard integration verified (Nov 25, 2026)

On Android at 390 dp, submitting Alex's Back Squat feedback from the dashboard queue reduced the pending count from 3 to 2 on both the queue and dashboard. Alex's list badge changed from **Review video** to **On track**. The profile's **View feedback for Back Squat** button reopened the saved text. The missing-video screen showed its coach brand, title and Back button at 320 dp / 1.5× text, 390 dp, and 800 dp.

## Fixed along the way

- Android reports the player as "idle" once a clip ends, so the K2F-71 Play button stayed disabled
  after the video finished. The button is now only disabled while the video loads. This also fixes the
  exercise demonstration video.
