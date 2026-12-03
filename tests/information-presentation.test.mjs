import test from "node:test";
import assert from "node:assert/strict";
import { progressValue, displayDate, displayValue } from "../src/shared/presentation.ts";
test("unknown progress stays unknown and valid zero remains a measured zero", () => {
  for (const value of [undefined, null, NaN, Infinity, -1, "2"])
    assert.equal(progressValue(value, 10), null);
  for (const total of [undefined, null, NaN, Infinity, 0, -1, "10"])
    assert.equal(progressValue(2, total), null);
  assert.equal(progressValue(0, 10), 0);
  assert.equal(progressValue(3, 4), 75);
  assert.equal(progressValue(4, 4), 100);
  assert.equal(progressValue(9, 4), 100);
});
test("presentation preserves zero, long evidence and unavailable metrics distinctly", () => {
  assert.equal(displayValue(0), "0");
  assert.equal(displayValue(null), "—");
  assert.equal(displayValue(undefined), "—");
  assert.equal(displayValue(NaN), "—");
  assert.equal(displayValue("account@example.test"), "account@example.test");
  const evidence = "Long proof ".repeat(500);
  assert.equal(displayValue(evidence), evidence);
});
test("dates retain explicit zones and SQLite timestamps represent UTC rather than local time", () => {
  assert.equal(
    displayDate("2026-11-01 06:30:00", "America/Indiana/Indianapolis"),
    displayDate("2026-11-01T06:30:00Z", "America/Indiana/Indianapolis"),
  );
  assert.notEqual(
    displayDate("2026-11-01T06:30:00Z", "UTC"),
    displayDate("2026-11-01T06:30:00Z", "America/Indiana/Indianapolis"),
  );
  assert.equal(displayDate(null, undefined, "Not scheduled"), "Not scheduled");
  assert.equal(displayDate("invalid"), "—");
  assert.equal(displayDate("2026-11-01T06:30:00Z", "Invalid/Zone"), "—");
});
