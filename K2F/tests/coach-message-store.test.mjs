import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { addMessage, coachInboxSummaries, getMessages, getThreadMessages, markThreadRead } = await import("../src/messages/messageStore.ts");
const { isUnreadFor } = await import("../src/messages/mockMessageCoachClient.ts");
const { formatMessageTimestamp, startsMessageGroup } = await import("../src/messages/messageTime.ts");
hooks.deregister();

test("a new day starts a new group even within 30 minutes, including across New Year", () => {
  const previous = "2026-12-31T23:58:00";
  const current = "2027-01-01T00:03:00";
  assert.equal(startsMessageGroup(current, previous), true);
  assert.equal(startsMessageGroup("2027-01-01T00:33:00", current), false);
  assert.equal(startsMessageGroup("2027-01-01T00:33:01", current), true);
  assert.match(formatMessageTimestamp(previous, "2027-01-01"), /^Yesterday, 11:58/);
  assert.equal(formatMessageTimestamp(previous, "2027-01-01", true), "Yesterday");
  assert.match(formatMessageTimestamp(current, "2027-01-01", true), /^12:03/);
  assert.equal(formatMessageTimestamp(previous, "2027-01-09", true), "12/31/2026");
  assert.equal(formatMessageTimestamp(current, "2027-01-09", true), "Jan 1");
});

test("coach previews match the full thread when timestamps tie and older videos arrive last", () => {
  const incoming = Object.freeze({ id: "a", clientId: "1", createdAt: "2026-11-20T10:00:00Z", unreadFor: "coach" });
  const reply = Object.freeze({ ...incoming, id: "b", createdAt: "2026-11-20T02:00:00-08:00", unreadFor: "client" });
  const video = Object.freeze({ ...incoming, id: "c", createdAt: "2026-11-19T10:00:00Z", read: true });
  const other = Object.freeze({ ...incoming, id: "d", clientId: "2" });
  const messages = Object.freeze([incoming, other, reply, video]);
  const inbox = coachInboxSummaries(messages);
  assert.deepEqual(inbox.get("1"), { latest: reply, unread: 1 });
  assert.equal(inbox.get("1").latest, getThreadMessages(messages, "1").at(-1));
  assert.deepEqual(inbox.get("2"), { latest: other, unread: 1 });
  assert.equal(inbox.has("3"), false);
});

test("opening one coach thread clears only its incoming unread messages; replies update only its preview", () => {
  const original = getMessages();
  const incoming = original.find((m) => m.clientId === "1" && isUnreadFor(m, "coach"));
  const other = getThreadMessages(original, "2");

  markThreadRead(incoming.clientId, "coach");
  const read = getMessages();
  assert.equal(getThreadMessages(read, incoming.clientId).some((m) => isUnreadFor(m, "coach")), false);
  assert.deepEqual(getThreadMessages(read, "2"), other);
  assert.equal(isUnreadFor(incoming, "coach"), true);
  markThreadRead(incoming.clientId, "coach");
  assert.equal(getMessages(), read);

  const reply = { ...incoming, id: "coach-reply", createdAt: "2026-11-28T12:00:00Z", message: "On it", sender: "Coach", senderType: "coach", unreadFor: "client" };
  addMessage(reply);
  assert.equal(getThreadMessages(getMessages(), incoming.clientId).at(-1), reply);
  markThreadRead(incoming.clientId, "client", new Set([reply.id]));
  assert.equal(isUnreadFor(getThreadMessages(getMessages(), incoming.clientId).at(-1), "client"), false);
  assert.ok(getThreadMessages(getMessages(), incoming.clientId).some((m) => isUnreadFor(m, "client")));
  assert.deepEqual(getThreadMessages(getMessages(), "2"), other);
});
