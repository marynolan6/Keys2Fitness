import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { createPhotoGallery, photoFileError, PHOTO_LIMIT_MIB, togglePhoto } = await import("../src/progressPhotos/progressPhotos.ts");
hooks.deregister();
const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
const jpeg = Uint8Array.from([255, 216, 255, 224, 0, 16, 74, 70]);
const limit = PHOTO_LIMIT_MIB * 1024 * 1024;

test("photo validation checks contents and type, including providers without a MIME type", () => {
  assert.equal(photoFileError("front.JPG", "image/jpeg", 123, jpeg), undefined);
  assert.equal(photoFileError("front.jpeg", undefined, 123, jpeg), undefined);
  assert.equal(photoFileError("front.PNG", "application/octet-stream", 123, png), undefined);
  for (const [name, mime, header] of [["renamed.png", "image/png", jpeg], ["spoof.jpg", "image/jpeg", png.slice(0, 3)],
    ["a.svg", "image/svg+xml", png], ["a.gif", "image/png", png], ["", "image/png", png]]) {
    assert.match(photoFileError(name, mime, 123, header), /JPG or PNG/);
  }
});

test("exactly 10 MiB is accepted; larger, empty and unknown sizes are rejected", () => {
  assert.equal(photoFileError("a.png", "image/png", limit, png), undefined);
  assert.match(photoFileError("a.png", "image/png", limit + 1, png), /10 MiB/);
  for (const size of [0, -1, NaN, undefined]) assert.ok(photoFileError("a.png", "image/png", size, png));
});

test("gallery orders chosen dates newest first, breaks ties by last added, and isolates clients", () => {
  const repo = createPhotoGallery(), before = repo.get("1"); let writes = 0;
  repo.subscribe(() => writes++);
  const photo = (id, date) => ({ id, date, name: "front.jpg", uri: `file:///${id}.jpg` });
  repo.save("1", photo("new", "2026-12-01"));
  repo.save("1", photo("past", "2026-11-10"));
  repo.save("1", photo("same-day", "2026-12-01"));
  repo.save("1", photo("same-day", "2026-12-01"));
  assert.deepEqual(before, []); assert.deepEqual(repo.get("2"), []);
  assert.deepEqual(repo.get("1").map(p => p.id), ["same-day", "new", "past"]);
  assert.throws(() => repo.save("1", photo("bad", "2026-02-30")), /valid photo date/);
  assert.throws(() => repo.save("", photo("bad", "2026-12-01")), /client/);
  repo.save("2", photo("other", "2026-11-01"));
  assert.equal(writes, 4); assert.equal(repo.get("1").length, 3); assert.equal(repo.get("2")[0].id, "other");
});

test("a comparison holds two distinct photo IDs and either selection can be replaced", () => {
  const first = togglePhoto([], "a"), pair = togglePhoto(first, "b");
  assert.deepEqual(first, ["a"]); assert.deepEqual(pair, ["a", "b"]);
  assert.equal(togglePhoto(pair, "c"), pair);
  assert.deepEqual(togglePhoto(togglePhoto(pair, "a"), "c"), ["b", "c"]);
  assert.deepEqual(togglePhoto(first, "a"), []);
});
