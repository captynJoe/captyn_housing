import assert from "node:assert/strict";
import test from "node:test";
import { formatBuildingId, parseBuildingIdSequence } from "../src/lib/brand.js";

test("building ids default to the CAPTYN prefix", () => {
  assert.equal(formatBuildingId(1), "CAPTYN-BLDG-00001");
  assert.equal(parseBuildingIdSequence("CAPTYN-BLDG-00042"), 42);
  assert.equal(parseBuildingIdSequence("RUMINJO-BLDG-00001"), null);
});

test("another deployment numbers buildings under its own prefix", async () => {
  process.env.HOUSING_BUILDING_ID_PREFIX = "RUMINJO-BLDG";
  try {
    const brand = await import("../src/lib/brand.js?prefix=ruminjo");
    assert.equal(brand.formatBuildingId(3), "RUMINJO-BLDG-00003");
    assert.equal(brand.parseBuildingIdSequence("RUMINJO-BLDG-00003"), 3);
    assert.equal(brand.parseBuildingIdSequence("CAPTYN-BLDG-00003"), null);
  } finally {
    delete process.env.HOUSING_BUILDING_ID_PREFIX;
  }
});
