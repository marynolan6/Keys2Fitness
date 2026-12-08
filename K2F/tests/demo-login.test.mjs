import assert from "node:assert/strict";
import test from "node:test";
import { getApps } from "firebase/app";

test("a demo build never opens Firebase, even when an emulator flag is left in its environment", async () => {
  // This test file runs in its own Node test worker; no account credentials or network are needed.
  globalThis.__DEV__ = false;
  delete process.env.EXPO_PUBLIC_ACCOUNT_LOGIN;
  process.env.EXPO_PUBLIC_FIREBASE_EMULATORS = "1";
  const { accounts } = await import("../src/lib/firebase.ts");
  assert.equal(accounts, null);
  assert.equal(getApps().length, 0);
});
