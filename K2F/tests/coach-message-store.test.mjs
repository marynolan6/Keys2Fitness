import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { addCoachMessage, getCoachMessages, getThreadMessages, markCoachThreadRead } = await import("../src/messages/coachMessageStore.ts");
hooks.deregister();

test("opening one coach thread clears only its incoming unread messages; replies update only its preview", () => {
  const original = getCoachMessages();
  const incoming = original.find((m) => m.unread && !m.fromCoach);
  const other = { ...incoming, id: "other-incoming", clientId: "2" };
  addCoachMessage(other);

  markCoachThreadRead(incoming.clientId);
  const read = getCoachMessages();
  assert.equal(getThreadMessages(read, incoming.clientId).some((m) => m.unread && !m.fromCoach), false);
  assert.equal(getThreadMessages(read, other.clientId).at(-1).unread, true);
  assert.equal(incoming.unread, true); // The previous snapshot was not mutated.
  markCoachThreadRead(incoming.clientId);
  assert.equal(getCoachMessages(), read);

  const reply = { ...incoming, id: "coach-reply", createdAt: "2026-11-28T12:00:00Z", message: "On it", fromCoach: true, unread: false };
  addCoachMessage(reply);
  assert.equal(getThreadMessages(getCoachMessages(), incoming.clientId).at(-1), reply);
  assert.deepEqual(getThreadMessages(getCoachMessages(), other.clientId), [other]);
});
