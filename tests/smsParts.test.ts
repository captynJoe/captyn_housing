import assert from "node:assert/strict";
import test from "node:test";
import { composeSmsText, countSmsParts, describeSmsCost } from "../src/public/sms-parts.ts";

test("plain text: 160 fits one SMS, then 153 per part", () => {
  assert.equal(countSmsParts("A".repeat(160)).parts, 1);
  assert.equal(countSmsParts("A".repeat(161)).parts, 2);
  assert.equal(countSmsParts("A".repeat(306)).parts, 2);
  assert.equal(countSmsParts("A".repeat(307)).parts, 3);
  assert.equal(countSmsParts("A".repeat(1000)).parts, 7);
  assert.equal(countSmsParts("A".repeat(150)).left, 10);
});

test("GSM extended characters take two slots", () => {
  assert.equal(countSmsParts("€".repeat(80)).parts, 1);
  assert.equal(countSmsParts("€".repeat(81)).parts, 2);
});

test("an emoji switches the whole message to 70 / 67", () => {
  const text = "A".repeat(69) + "😀";
  assert.equal(countSmsParts(text).unicode, true);
  assert.equal(countSmsParts(text).parts, 2);
  assert.equal(countSmsParts("A".repeat(70)).parts, 1);
});

test("the cost line matches what the server sends", () => {
  assert.equal(composeSmsText("Notice", "  water   off\n tomorrow "), "Notice: water off tomorrow");
  assert.equal(describeSmsCost("", 0.8).label, "");
  assert.equal(describeSmsCost("A".repeat(10), null).label, "1 SMS · 150 chars to 2 SMS");
  assert.equal(
    describeSmsCost("A".repeat(300), 0.8).label,
    "2 SMS · 2× cost · KSh 1.60 each · 6 chars to 3 SMS"
  );
});
