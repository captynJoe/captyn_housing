import assert from "node:assert/strict";
import test from "node:test";
import {
  isBuildingSetupInProgress,
  readBuildingSetup,
  withBuildingSetup
} from "../src/services/buildingSetup.js";

test("buildings without a setup record count as finished", () => {
  assert.equal(readBuildingSetup(null), null);
  assert.equal(readBuildingSetup({ other: true }), null);
  assert.equal(isBuildingSetupInProgress(undefined), false);
});

test("setup starts, moves on and finishes while keeping other metadata", () => {
  const started = withBuildingSetup({ keep: 1 }, {}, new Date("2026-12-11T08:00:00.000Z"));
  assert.equal(isBuildingSetupInProgress(started), true);
  assert.equal(started.keep, 1);
  assert.equal(readBuildingSetup(started)?.step, "charges");

  const moved = withBuildingSetup(started, { step: "lease" });
  assert.equal(readBuildingSetup(moved)?.step, "lease");
  assert.equal(readBuildingSetup(moved)?.startedAt, "2026-12-11T08:00:00.000Z");

  const done = withBuildingSetup(moved, { complete: true }, new Date("2026-12-11T09:00:00.000Z"));
  assert.deepEqual(readBuildingSetup(done), {
    status: "complete",
    step: "done",
    startedAt: "2026-12-11T08:00:00.000Z",
    completedAt: "2026-12-11T09:00:00.000Z"
  });
  assert.equal(isBuildingSetupInProgress(done), false);
});

test("an unknown saved step falls back to the first settings step", () => {
  assert.equal(readBuildingSetup({ setup: { status: "in_progress", step: "nope" } })?.step, "charges");
});
