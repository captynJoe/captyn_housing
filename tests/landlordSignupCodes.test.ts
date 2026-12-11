import assert from "node:assert/strict";
import test from "node:test";
import { LandlordSignupCodes } from "../src/services/landlordSignupCodes.js";

const PHONE = "254712345678";

function issued(codes: LandlordSignupCodes, now: number) {
  const result = codes.issue({ phone: PHONE, fullName: "Jane Owner" }, now);
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("not issued");
  return result;
}

test("a correct code verifies once", () => {
  const codes = new LandlordSignupCodes();
  const { challenge, code } = issued(codes, 1_000);
  assert.match(code, /^\d{6}$/);
  const result = codes.verify(challenge.id, code, 2_000);
  assert.equal(result.ok, true);
  assert.deepEqual(codes.verify(challenge.id, code, 3_000), { ok: false, reason: "not_found" });
});

test("wrong codes run out after the attempt limit", () => {
  const codes = new LandlordSignupCodes({ maxAttempts: 3 });
  const { challenge, code } = issued(codes, 1_000);
  const wrong = code === "000000" ? "111111" : "000000";
  assert.deepEqual(codes.verify(challenge.id, wrong, 1_100), { ok: false, reason: "wrong_code" });
  assert.deepEqual(codes.verify(challenge.id, wrong, 1_200), { ok: false, reason: "wrong_code" });
  assert.deepEqual(codes.verify(challenge.id, wrong, 1_300), { ok: false, reason: "wrong_code" });
  assert.deepEqual(codes.verify(challenge.id, code, 1_400), { ok: false, reason: "not_found" });
});

test("codes expire", () => {
  const codes = new LandlordSignupCodes({ ttlMs: 1_000 });
  const { challenge, code } = issued(codes, 1_000);
  assert.deepEqual(codes.verify(challenge.id, code, 2_500), { ok: false, reason: "expired" });
});

test("a phone waits between codes and is capped per hour", () => {
  const codes = new LandlordSignupCodes({ resendAfterMs: 60_000, maxCodesPerPhonePerHour: 2 });
  issued(codes, 0);
  const tooSoon = codes.issue({ phone: PHONE, fullName: "Jane" }, 30_000);
  assert.equal(tooSoon.ok, false);
  if (!tooSoon.ok) assert.equal(tooSoon.reason, "too_soon");
  issued(codes, 61_000);
  const tooMany = codes.issue({ phone: PHONE, fullName: "Jane" }, 200_000);
  assert.equal(tooMany.ok, false);
  if (!tooMany.ok) assert.equal(tooMany.reason, "too_many");
});

test("a new code replaces the old one, and a failed send can be retried", () => {
  const codes = new LandlordSignupCodes({ resendAfterMs: 60_000 });
  const first = issued(codes, 0);
  codes.cancel(first.challenge.id);
  const second = issued(codes, 1_000);
  assert.deepEqual(codes.verify(first.challenge.id, first.code, 2_000), { ok: false, reason: "not_found" });
  assert.equal(codes.verify(second.challenge.id, second.code, 2_000).ok, true);
});
