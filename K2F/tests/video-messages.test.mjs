import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { createConversationRepository } = await import("../src/messages/conversationRepository.ts");
const { isSupportedVideo } = await import("../src/lib/mediaFile.ts");
const { getThreadMessages } = await import("../src/messages/messageStore.ts");
const { findConversationVideo, splitByStatus } = await import("../src/videoReviews/videoReview.ts");
const { mockVideoSubmissions } = await import("../src/videoReviews/mockVideoSubmissions.ts");
hooks.deregister();

const client = { id: "1", name: "Spencer" }, other = { id: "2", name: "Alex" };
const first = { id: "one", uri: "file:///cache/set-1.mp4", name: "Bench.mp4" };
const second = { ...first, id: "two", uri: "blob:second" };
const now = new Date("2026-12-01T10:03:00Z");

test("picker accepts an MP4 MIME type or extension fallback but not an empty or non-video file", () => {
  assert.ok(isSupportedVideo({ ...first, name: "Bench", mimeType: "video/mp4", size: 42 }));
  assert.ok(isSupportedVideo({ ...first, mimeType: "application/octet-stream", name: "BENCH.MP4" }));
  assert.ok(isSupportedVideo(first));
  for (const extra of [{ name: "" }, { uri: " " }, { size: 0 }, { name: "notes.txt" }, { mimeType: "image/png" }]) {
    assert.equal(isSupportedVideo({ ...first, ...extra }), false);
  }
});

test("one send creates one pending review; reading the message does not complete it", () => {
  const repo = createConversationRepository([], []);
  let publishes = 0;
  repo.subscribe(() => {
    publishes++;
    for (const m of repo.getMessages()) assert.ok(findConversationVideo(repo.getVideos(), m.clientId, m.attachment.videoId));
  });
  const before = repo.getMessages();
  repo.sendVideo(client, "client", first, "  Check the last rep  ", now);
  repo.sendVideo(client, "client", first, "duplicate", now);
  const [m] = getThreadMessages(repo.getMessages(), client.id);
  assert.equal(publishes, 1); assert.deepEqual(before, []);
  assert.equal(m.unreadFor, "coach"); assert.equal(m.senderType, "client"); assert.equal(m.createdAt, now.toISOString());
  assert.match(m.message, /Bench\.mp4.*Check the last rep/);
  const [v] = splitByStatus(repo.getVideos()).pending;
  assert.deepEqual(m.attachment, { kind: "form-check", videoId: v.id }); assert.equal(v.uri, first.uri); assert.equal(v.clientNote, "Check the last rep");
  assert.equal(v.isSample, false); assert.deepEqual(getThreadMessages(repo.getMessages(), other.id), []);
  repo.markThreadRead(client.id, "coach");
  assert.equal(repo.getMessages()[0].read, true);
  assert.deepEqual(splitByStatus(repo.getVideos()).pending, [v]);
  assert.ok(repo.review(v, "Good control on the last rep.", now).ok);
  assert.deepEqual(splitByStatus(repo.getVideos()).pending, []);
});

test("same-name submissions stay separate across clients, repeat sends, reads, and coach feedback", () => {
  const repo = createConversationRepository([], []);
  repo.sendVideo(client, "client", first, "", now);
  repo.sendVideo(client, "client", second, "Second set", now);
  repo.sendVideo(other, "client", { ...first, id: "alex-one" }, "", now);
  const read = (clientId, id) => findConversationVideo(repo.getVideos(), clientId, id);
  assert.equal(read(other.id, first.id), undefined);
  assert.equal(repo.review({ clientId: other.id, id: first.id }, "Wrong thread", now).error, "not-found");
  const untouched = read(client.id, second.id), otherVideo = read(other.id, "alex-one");
  const messages = repo.getMessages();
  assert.ok(repo.review({ clientId: client.id, id: first.id }, "  Keep the tempo  ", now).ok);
  assert.equal(read(client.id, first.id).feedback, "Keep the tempo");
  assert.equal(read(client.id, first.id).status, "reviewed");
  assert.equal(repo.review({ clientId: client.id, id: first.id }, "Overwrite", now).error, "already-reviewed");
  assert.equal(read(client.id, second.id), untouched); assert.equal(untouched.status, "pending");
  assert.equal(read(other.id, "alex-one"), otherVideo); assert.equal(otherVideo.feedback, undefined);
  assert.equal(repo.getMessages(), messages);
  repo.markThreadRead(client.id, "coach");
  assert.ok(getThreadMessages(repo.getMessages(), client.id).every(m => m.read));
  assert.equal(getThreadMessages(repo.getMessages(), other.id)[0].read, undefined);
});

test("samples appear in their own threads with their original feedback and no additional unread badges", () => {
  const repo = createConversationRepository([], mockVideoSubmissions);
  for (const v of mockVideoSubmissions) {
    const m = getThreadMessages(repo.getMessages(), v.clientId).find(m => m.attachment?.videoId === v.id);
    assert.ok(m); assert.equal(m.unreadFor, undefined);
    assert.equal(findConversationVideo(repo.getVideos(), m.clientId, m.attachment.videoId), v);
  }
});

test("a coach demo is playable in only its recipient's chat, counts as incoming, and never enters the form-check queue", () => {
  const repo = createConversationRepository([], []);
  repo.sendVideo(other, "client", second, "", now);
  const queue = repo.getVideos();
  repo.sendVideo(client, "coach", first, "  Watch my stance  ", now);
  repo.sendVideo(client, "coach", first, "double tap", now);
  const rows = getThreadMessages(repo.getMessages(), client.id);
  assert.equal(rows.length, 1);
  const [m] = rows;
  assert.deepEqual(m.attachment, { kind: "demo", title: first.name, uri: first.uri, caption: "Watch my stance" });
  assert.equal(m.senderType, "coach"); assert.equal(m.unreadFor, "client"); assert.match(m.message, /Demo: Bench.mp4.*Watch my stance/);
  assert.equal(getThreadMessages(repo.getMessages(), other.id)[0].attachment.kind, "form-check");
  assert.equal(repo.getVideos(), queue); assert.equal(repo.review({ clientId: client.id, id: first.id }, "Wrong target", now).error, "not-found");
  repo.markThreadRead(client.id, "coach"); assert.equal(repo.getMessages().at(-1).read, undefined);
  repo.markThreadRead(client.id, "client"); assert.equal(repo.getMessages().at(-1).read, true);
});
