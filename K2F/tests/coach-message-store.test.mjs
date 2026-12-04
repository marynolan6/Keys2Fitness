import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { addMessage, getMessages, getThreadMessages, markThreadRead } = await import("../src/messages/messageStore.ts");
const { isUnreadFor } = await import("../src/messages/mockMessageCoachClient.ts");
hooks.deregister();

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
