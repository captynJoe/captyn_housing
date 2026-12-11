// Phone codes for landlord sign-up. Codes live in memory for ten minutes; a
// restart only means the landlord asks for a new one.

import { createHash, randomInt, randomUUID, timingSafeEqual } from "node:crypto";

export interface LandlordSignupChallenge {
  id: string;
  phone: string;
  fullName: string;
  expiresAt: number;
}

interface StoredChallenge extends LandlordSignupChallenge {
  codeHash: string;
  attempts: number;
}

export interface LandlordSignupCodeOptions {
  ttlMs?: number;
  maxAttempts?: number;
  resendAfterMs?: number;
  maxCodesPerPhonePerHour?: number;
}

export type IssueResult =
  | { ok: true; challenge: LandlordSignupChallenge; code: string }
  | { ok: false; reason: "too_soon" | "too_many"; retryAfterSeconds: number };

export type VerifyResult =
  | { ok: true; challenge: LandlordSignupChallenge }
  | { ok: false; reason: "not_found" | "expired" | "wrong_code" | "too_many_attempts" };

const HOUR_MS = 60 * 60 * 1000;

function hashCode(id: string, code: string): string {
  return createHash("sha256").update(`${id}:${code}`).digest("hex");
}

export class LandlordSignupCodes {
  private readonly challenges = new Map<string, StoredChallenge>();
  private readonly issuedByPhone = new Map<string, number[]>();
  private readonly ttlMs: number;
  private readonly maxAttempts: number;
  private readonly resendAfterMs: number;
  private readonly maxCodesPerPhonePerHour: number;

  constructor(options: LandlordSignupCodeOptions = {}) {
    this.ttlMs = options.ttlMs ?? 10 * 60 * 1000;
    this.maxAttempts = options.maxAttempts ?? 5;
    this.resendAfterMs = options.resendAfterMs ?? 60 * 1000;
    this.maxCodesPerPhonePerHour = options.maxCodesPerPhonePerHour ?? 5;
  }

  issue(input: { phone: string; fullName: string }, now = Date.now()): IssueResult {
    this.prune(now);
    const recent = (this.issuedByPhone.get(input.phone) ?? []).filter((at) => now - at < HOUR_MS);
    const last = recent[recent.length - 1];
    if (last !== undefined && now - last < this.resendAfterMs) {
      return { ok: false, reason: "too_soon", retryAfterSeconds: Math.ceil((this.resendAfterMs - (now - last)) / 1000) };
    }
    if (recent.length >= this.maxCodesPerPhonePerHour) {
      return { ok: false, reason: "too_many", retryAfterSeconds: Math.ceil((HOUR_MS - (now - recent[0])) / 1000) };
    }

    // One live code per phone.
    for (const [id, item] of this.challenges) {
      if (item.phone === input.phone) this.challenges.delete(id);
    }
    const id = randomUUID();
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const challenge: LandlordSignupChallenge = {
      id,
      phone: input.phone,
      fullName: input.fullName,
      expiresAt: now + this.ttlMs
    };
    this.challenges.set(id, { ...challenge, codeHash: hashCode(id, code), attempts: 0 });
    this.issuedByPhone.set(input.phone, [...recent, now]);
    return { ok: true, challenge, code };
  }

  // A correct code is used up; so is a challenge that ran out of attempts.
  verify(id: string, code: string, now = Date.now()): VerifyResult {
    const stored = this.challenges.get(id);
    if (!stored) return { ok: false, reason: "not_found" };
    if (stored.expiresAt <= now) {
      this.challenges.delete(id);
      return { ok: false, reason: "expired" };
    }
    if (stored.attempts >= this.maxAttempts) {
      this.challenges.delete(id);
      return { ok: false, reason: "too_many_attempts" };
    }
    stored.attempts += 1;
    const expected = Buffer.from(stored.codeHash, "hex");
    const actual = Buffer.from(hashCode(id, String(code).trim()), "hex");
    if (!timingSafeEqual(expected, actual)) {
      if (stored.attempts >= this.maxAttempts) this.challenges.delete(id);
      return { ok: false, reason: "wrong_code" };
    }
    this.challenges.delete(id);
    const { codeHash: _codeHash, attempts: _attempts, ...challenge } = stored;
    return { ok: true, challenge };
  }

  // Lets a send that failed be retried straight away.
  cancel(id: string): void {
    const stored = this.challenges.get(id);
    if (!stored) return;
    this.challenges.delete(id);
    const issued = this.issuedByPhone.get(stored.phone) ?? [];
    this.issuedByPhone.set(stored.phone, issued.slice(0, -1));
  }

  private prune(now: number): void {
    for (const [id, item] of this.challenges) {
      if (item.expiresAt <= now) this.challenges.delete(id);
    }
    for (const [phone, times] of this.issuedByPhone) {
      const recent = times.filter((at) => now - at < HOUR_MS);
      if (recent.length === 0) this.issuedByPhone.delete(phone);
      else this.issuedByPhone.set(phone, recent);
    }
  }
}
