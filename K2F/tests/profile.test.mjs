import assert from "node:assert/strict";
import test from "node:test";

import { defaultProfile, normalizeProfile, restoreProfile, validateProfile } from "../src/profile/profile.ts";
import { quickActions, restoreShortcuts, selectedActions, shortcutRequest } from "../src/profile/quickActions.ts";

test("saved shortcuts ignore duplicates, removed actions and actions for the other role", () => {
  const stored = ["goal", "message", null, "food", "goal", "retired"];
  assert.deepEqual(restoreShortcuts("client", stored), ["food", "goal"]);
  assert.deepEqual(restoreShortcuts("coach", stored), ["message"]);
  for (const invalid of [null, "food", [], ["message"]]) {
    assert.deepEqual(restoreShortcuts("client", invalid), ["food", "exercise", "checkIn", "goal"]);
  }
});

test("launcher actions use the selected menu order and only accept known action IDs", () => {
  const items = selectedActions("client", ["checkIn", "message", "food", "food"]);
  assert.deepEqual(items.map(item => item.label), ["Log food", "Add check-in"]);
  assert.deepEqual(selectedActions("coach", ["food", "checkIn"]), []);
  for (const [role, actions] of Object.entries(quickActions)) {
    for (const { id } of actions) assert.deepEqual(shortcutRequest(id), { role, id });
  }
  for (const invalid of [null, "", "Log food", "/client/home", "__proto__", { id: "food" }]) {
    assert.equal(shortcutRequest(invalid), null);
  }
});

test("rejects invalid profile fields and accepts valid imperial measurements", () => {
  assert.deepEqual(validateProfile(defaultProfile), {});
  const errors = validateProfile({
    ...defaultProfile,
    fullName: "  ",
    email: "invalid",
    heightInches: "24.5",
    age: "12",
  });
  assert.deepEqual(Object.keys(errors).sort(), ["age", "email", "fullName", "heightInches"]);
  assert.ok(validateProfile({ ...defaultProfile, heightInches: "99" }).heightInches);
  assert.ok(validateProfile({ ...defaultProfile, age: "30.5" }).age);
  assert.ok(validateProfile({ ...defaultProfile, age: "" }).age);
});

test("trims fields before saving and does not modify the original draft", () => {
  const draft = { ...defaultProfile, fullName: "  Alex Smith ", email: " alex@example.com " };
  const normalized = normalizeProfile(draft);
  assert.equal(normalized.fullName, "Alex Smith");
  assert.equal(normalized.email, "alex@example.com");
  assert.equal(draft.fullName, "  Alex Smith ");
});

test("restores saved preferences and migrates legacy centimeter height", () => {
  const restored = restoreProfile({
    fullName: "Alex Smith",
    email: "alex@example.com",
    heightCm: "168",
    age: "30",
    preferences: { coachUpdates: false, weeklySummary: true },
  });
  assert.equal(restored.heightInches, "66");
  assert.equal(restored.preferences.coachUpdates, false);
  assert.deepEqual(restoreProfile(restored), restored);
});

test("invalid stored data falls back to defaults rather than breaking the screen", () => {
  assert.deepEqual(restoreProfile(null), defaultProfile);
  assert.deepEqual(restoreProfile({ preferences: null, heightCm: "bad" }), defaultProfile);
  assert.deepEqual(restoreProfile({ fullName: 7, preferences: { coachUpdates: "no" } }), defaultProfile);
  assert.deepEqual(restoreProfile({ fullName: " ", heightInches: "0", age: "121" }), defaultProfile);
});
