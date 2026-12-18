import assert from "node:assert/strict";
import test from "node:test";

import * as data from "../lib/data.js";

const RESETS = {
  rolling: "2026-11-09T07:12:01.000Z",
  weekly: "2026-11-16T00:00:00.000Z",
  monthly: "2026-12-14T05:35:13.000Z",
};

function officialUsage(overrides = {}) {
  return {
    usage: {
      rolling: { percent: 12.5, status: "ok", resetsAt: RESETS.rolling },
      weekly: { percent: 70, status: "ok", resetsAt: RESETS.weekly },
      monthly: { percent: 95.7, status: "ok", resetsAt: RESETS.monthly },
      ...overrides,
    },
  };
}

function shapeGoUsage(payload) {
  assert.equal(typeof data.shapeGoUsage, "function", "shapeGoUsage export is missing");
  return data.shapeGoUsage(payload);
}

test("official Go usage shapes three percentage windows without inventing dollar amounts", () => {
  const shaped = shapeGoUsage(officialUsage());
  assert.equal(shaped.ok, true);
  assert.equal(shaped.source, "usage-api");
  assert.equal(shaped.product, "go");
  assert.equal(shaped.productLabel, "OpenCode Go");
  assert.equal(shaped.priceLabel, "");
  assert.deepEqual(Object.keys(shaped.meters), ["rolling", "weekly", "monthly"]);

  for (const [name, percent] of [
    ["rolling", 12.5],
    ["weekly", 70],
    ["monthly", 95.7],
  ]) {
    const meter = shaped.meters[name];
    assert.equal(meter.limit, null, `${name}.limit must stay null`);
    assert.equal(meter.used, null, `${name}.used must stay null`);
    assert.equal(meter.remaining, null, `${name}.remaining must stay null`);
    assert.equal(meter.over, false);
    assert.equal(meter.percent, percent);
    assert.equal(meter.rawPercent, percent);
    assert.equal(meter.startsAt, null);
    assert.equal(meter.status, "ok");
    assert.equal(meter.resetsAt, RESETS[name]);
  }
  assert.deepEqual(shaped.month, shaped.meters.monthly);
});

test("official Go usage keeps rate-limited windows and 0/100 boundaries", () => {
  const shaped = shapeGoUsage(
    officialUsage({
      rolling: { percent: 100, status: "rate-limited", resetsAt: RESETS.rolling },
      weekly: { percent: 0, status: "ok", resetsAt: RESETS.weekly },
      monthly: { percent: 100, status: "ok", resetsAt: RESETS.monthly },
    }),
  );
  assert.equal(shaped.meters.rolling.status, "rate-limited");
  assert.equal(shaped.meters.rolling.over, true);
  assert.equal(shaped.meters.weekly.percent, 0);
  assert.equal(shaped.meters.weekly.over, false);
  assert.equal(shaped.meters.monthly.percent, 100);
  assert.equal(shaped.meters.monthly.over, false);
  assert.equal(shaped.month.status, "ok");
});

test("official Go usage rejects missing or non-object windows", () => {
  assert.throws(() => shapeGoUsage(null), /OpenCode Go usage 响应格式异常/);
  assert.throws(() => shapeGoUsage({}), /OpenCode Go usage 响应格式异常/);
  assert.throws(() => shapeGoUsage({ usage: [] }), /缺少 rolling 窗口/);
  for (const name of ["rolling", "weekly", "monthly"]) {
    const missing = officialUsage();
    delete missing.usage[name];
    assert.throws(() => shapeGoUsage(missing), new RegExp(`OpenCode Go usage 缺少 ${name} 窗口`));
    assert.throws(
      () => shapeGoUsage(officialUsage({ [name]: null })),
      new RegExp(`OpenCode Go usage 缺少 ${name} 窗口`),
    );
  }
});

test("official Go usage rejects invalid percentages", () => {
  for (const bad of [-0.01, 100.01, "abc", undefined, Infinity, NaN]) {
    const payload = officialUsage({ weekly: { percent: bad, status: "ok", resetsAt: RESETS.weekly } });
    assert.throws(
      () => shapeGoUsage(payload),
      /OpenCode Go usage weekly\.percent 非法/,
      `percent=${String(bad)} must be rejected`,
    );
  }
});

test("official Go usage rejects unknown statuses and unparseable reset times", () => {
  for (const bad of ["limited", "OK", "", null, undefined]) {
    const payload = officialUsage({ rolling: { ...officialUsage().usage.rolling, status: bad } });
    assert.throws(
      () => shapeGoUsage(payload),
      /OpenCode Go usage rolling\.status 非法/,
      `status=${String(bad)} must be rejected`,
    );
  }
  for (const bad of ["not-a-date", "2026-13-45", "", null, undefined, 1700000000000]) {
    const payload = officialUsage({ monthly: { ...officialUsage().usage.monthly, resetsAt: bad } });
    assert.throws(
      () => shapeGoUsage(payload),
      /OpenCode Go usage monthly\.resetsAt 非法/,
      `resetsAt=${String(bad)} must be rejected`,
    );
  }
});
