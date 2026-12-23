import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { buildCheckInRows } = await import("../src/checkins/checkIn.ts");
const { applyToSampleCheckIn, draftFromSampleCheckIn, localDateString, sampleCheckInFromValues, validateCheckIn } =
  await import("../src/checkins/checkInForm.ts");
const { addCheckIn, deleteCheckIn, getCheckIns, updateCheckIn } = await import("../src/checkins/checkInStore.ts");
hooks.deregister();

const newestFirst = () => buildCheckInRows(getCheckIns("1")).map((row) => row.checkIn.date);
const today = "2026-11-25";

test("sample check-ins are listed newest first", () => {
  const dates = newestFirst();
  assert.equal(dates.length, 6);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal(dates[0], "2026-10-03");
});

test("editing only a date keeps the original readings, including fractional pounds and inches", () => {
  const entered = { date: "2026-10-09", weightLb: 158.75, measurementsIn: { waistIn: 33.25, hipsIn: 36.125 } };
  const sample = { id: "new", ...sampleCheckInFromValues(entered) };
  const draft = draftFromSampleCheckIn(sample);
  assert.deepEqual(validateCheckIn(draft, today).values, entered);
  for (const original of [sample, ...getCheckIns("1")]) {
    const values = validateCheckIn({ ...draftFromSampleCheckIn(original), date: today }, today).values;
    const updated = applyToSampleCheckIn(original, values);
    assert.equal(updated.date, today);
    assert.equal(updated.weightKg, original.weightKg);
    assert.deepEqual(updated.measurements, original.measurements);
    assert.deepEqual(draftFromSampleCheckIn(updated), { ...draftFromSampleCheckIn(original), date: today });
    const repeated = applyToSampleCheckIn(updated, { ...values, date: original.date });
    assert.equal(repeated.weightKg, original.weightKg);
    assert.deepEqual(repeated.measurements, original.measurements);
  }
});

test("even a whole number of kilograms reopens with the exact pounds entered", () => {
  const entered = { date: today, weightLb: 154.3234, measurementsIn: {} };
  const sample = { id: "precise", ...sampleCheckInFromValues(entered) };
  assert.equal(sample.weightKg, 70);
  assert.equal(draftFromSampleCheckIn(sample).weight, "154.3234");
});

test("editing a sample check-in shows its values in lb and inches and keeps its id and note", () => {
  const original = getCheckIns("1").find((checkIn) => checkIn.id === "c1");
  const draft = draftFromSampleCheckIn(original);
  assert.deepEqual(draft, { date: "2026-09-01", weight: "159.2", waistIn: "31.1", hipsIn: "38.6", armIn: "11.8" });

  const result = validateCheckIn({ ...draft, date: "2026-10-10", weight: "150", hipsIn: "" }, today);
  assert.equal(result.ok, true);
  updateCheckIn("1", applyToSampleCheckIn(original, result.values));

  const edited = getCheckIns("1").find((checkIn) => checkIn.id === "c1");
  assert.equal(edited.note, original.note);
  assert.equal(edited.date, "2026-10-10");
  assert.equal(draftFromSampleCheckIn(edited).weight, "150");
  assert.deepEqual(Object.keys(edited.measurements).sort(), ["armCm", "waistCm"]);
  assert.equal(edited.measurements.armCm, original.measurements.armCm);
  assert.equal(edited.measurements.waistCm, original.measurements.waistCm);
  assert.equal(newestFirst()[0], "2026-10-10"); // re-sorted after the date change
});

test("clearing every measurement removes them from the check-in", () => {
  const original = getCheckIns("1").find((checkIn) => checkIn.id === "c6");
  const values = { date: original.date, weightLb: 150, measurementsIn: {} };
  assert.equal("measurements" in applyToSampleCheckIn(original, values), false);
});

test("deleting a check-in removes only that one", () => {
  const before = getCheckIns("1");
  deleteCheckIn("1", "c3");
  assert.deepEqual(getCheckIns("1").map((c) => c.id).sort(), before.map((c) => c.id).filter((id) => id !== "c3").sort());
  deleteCheckIn("1", "missing");
  assert.equal(getCheckIns("1").length, before.length - 1);
});

test("an invalid edit never reaches the history", () => {
  const before = getCheckIns("1");
  const draft = draftFromSampleCheckIn(before[0]);
  assert.equal(validateCheckIn({ ...draft, weight: "-5" }, today).ok, false);
  assert.equal(getCheckIns("1"), before);
});

test("a submitted check-in is added to the history, newest first, and can then be edited and deleted", () => {
  const result = validateCheckIn({ date: "2026-11-20", weight: "149.5", waistIn: "29.5", hipsIn: "", armIn: "" }, today);
  assert.equal(result.ok, true);
  const before = getCheckIns("1").length;
  addCheckIn("1", sampleCheckInFromValues(result.values));

  assert.equal(getCheckIns("1").length, before + 1);
  const [latest] = buildCheckInRows(getCheckIns("1"));
  assert.equal(latest.checkIn.date, "2026-11-20");
  assert.deepEqual(draftFromSampleCheckIn(latest.checkIn), {
    date: "2026-11-20", weight: "149.5", waistIn: "29.5", hipsIn: "", armIn: "",
  });

  updateCheckIn("1", applyToSampleCheckIn(latest.checkIn, { ...result.values, weightLb: 148 }));
  assert.equal(draftFromSampleCheckIn(getCheckIns("1").find((c) => c.id === latest.checkIn.id)).weight, "148");
  deleteCheckIn("1", latest.checkIn.id);
  assert.equal(getCheckIns("1").length, before);
});

test("check-in edits and deletions stay with the selected demo client", () => {
  const original = getCheckIns("1");
  assert.deepEqual(getCheckIns(null), []);
  assert.deepEqual(getCheckIns("2"), []);
  addCheckIn("2", { date: today, weightKg: 75 });
  const [entry] = getCheckIns("2");
  updateCheckIn("2", { ...entry, weightKg: 76 });
  updateCheckIn("2", { ...original[0], weightKg: 70 });
  deleteCheckIn("2", original[0].id);
  assert.deepEqual(getCheckIns("2"), [{ ...entry, weightKg: 76 }]);
  deleteCheckIn("2", entry.id);
  assert.deepEqual(getCheckIns("2"), []);
  assert.equal(getCheckIns("1"), original);
});

test("the local date helper formats the device's calendar day", () => {
  assert.equal(localDateString(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});
