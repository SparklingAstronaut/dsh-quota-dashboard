import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";

const TEMP = mkdtempSync(path.join(os.tmpdir(), "quota-go-env-"));
const ORIGINAL_FETCH = globalThis.fetch;
let homeSeq = 0;
after(() => {
  globalThis.fetch = ORIGINAL_FETCH;
  rmSync(TEMP, { recursive: true, force: true });
});

const { apply } = await import("../lib/host.js");
const { summarizeGoPool } = await import("../lib/data.js");

const TZ = 8 * 3600;
const RESETS = {
  rolling: "2026-12-20T04:00:00.000Z",
  weekly: "2026-12-23T00:00:00.000Z",
  monthly: "2027-01-01T00:00:00.000Z",
};

function usage(rolling, weekly, monthly) {
  const meter = (percent, key) => ({
    percent,
    status: percent >= 100 ? "rate-limited" : "ok",
    resetsAt: RESETS[key],
  });
  return {
    rolling: meter(rolling, "rolling"),
    weekly: meter(weekly, "weekly"),
    monthly: meter(monthly, "monthly"),
  };
}

function jsonResponse(body) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => "application/json" },
    text: async () => JSON.stringify(body),
    json: async () => body,
  };
}

function call(harness, route, query = "") {
  const handler = harness.routes.get(route);
  assert.ok(handler, `missing route ${route}`);
  return new Promise((resolve, reject) => {
    const response = {
      statusCode: 0,
      headers: {},
      setHeader(key, value) {
        this.headers[key] = value;
      },
      end(body) {
        try {
          resolve({ status: this.statusCode, body: JSON.parse(body) });
        } catch (error) {
          reject(error);
        }
      },
    };
    Promise.resolve(handler({ url: route + query, method: "GET", headers: { host: "127.0.0.1:58004" } }, response)).catch(
      (error) => {
        response.statusCode = 500;
        response.end(JSON.stringify({ ok: false, error: String(error) }));
      },
    );
  });
}

function createLegacyHarness(ref, key) {
  const routes = new Map();
  const calls = [];
  const server = {
    register({ path: routePath, handler }) {
      routes.set(routePath, handler);
      return () => routes.delete(routePath);
    },
  };
  const services = {
    credentials: {
      async resolve(candidate) {
        return candidate === ref ? { value: key, source: "store" } : undefined;
      },
    },
    agents: { list: () => [] },
    agentDefaultModel: {
      currentSelection: () => ({ provider: "opencode-go", model: "deepseek-v4.1-flash" }),
    },
  };
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, authorization: init.headers?.authorization ?? null });
    assert.equal(url, "https://opencode.ai/inference/go/v1/usage");
    assert.equal(init.headers.authorization, `Bearer ${key}`);
    return jsonResponse({ usage: usage(5, 15, 25) });
  };
  const ctx = {
    get(name) {
      return services[name] ?? null;
    },
    inject(names, callback) {
      callback({
        get(name) {
          if (name === "webServer") return server;
          return services[name] ?? null;
        },
        effect(fn) {
          fn();
          return () => {};
        },
      });
    },
    effect(fn) {
      fn();
      return () => {};
    },
  };
  process.env.DSH_HOME = path.join(TEMP, `home-${++homeSeq}`);
  apply(ctx, { refreshMinutes: 5, fabMode: "both", deepseekUsage: false, goUsage: true });
  return { routes, calls };
}

const ok = (rolling, weekly, monthly) => ({
  ok: true,
  meters: {
    rolling: { percent: rolling, status: "ok", resetsAt: RESETS.rolling },
    weekly: { percent: weekly, status: "ok", resetsAt: RESETS.weekly },
    monthly: { percent: monthly, status: monthly >= 100 ? "rate-limited" : "ok", resetsAt: RESETS.monthly },
  },
});

test("Go pool summary equal-weights enabled distinct accounts and rounds each window", () => {
  const accounts = [
    { id: "a", enabled: true, status: ok(10, 20, 30) },
    { id: "b", enabled: true, status: ok(21, 40, 50) },
    { id: "duplicate", enabled: true, duplicate: true, status: ok(100, 100, 100) },
    { id: "disabled", enabled: false, status: ok(100, 100, 100) },
  ];
  const pool = summarizeGoPool(accounts);
  assert.deepEqual(pool, {
    enabledAccounts: 3,
    readable: 2,
    total: 2,
    complete: true,
    disabledAccounts: 1,
    duplicateAccounts: 1,
    averages: { rolling: 16, weekly: 30, monthly: 40 },
    maxPercent: 50,
    limited: false,
  });
});

test("Go pool summary marks limited windows and withholds averages when any active key is unreadable", () => {
  const limited = summarizeGoPool([
    { id: "a", enabled: true, status: ok(10, 20, 100) },
    { id: "b", enabled: true, status: ok(20, 30, 40) },
  ]);
  assert.equal(limited.limited, true);
  assert.equal(limited.maxPercent, 100);
  assert.deepEqual(limited.averages, { rolling: 15, weekly: 25, monthly: 70 });

  const partial = summarizeGoPool([
    { id: "a", enabled: true, status: ok(10, 20, 30) },
    { id: "b", enabled: true, status: { ok: false, code: "auth", error: "认证失败" } },
  ]);
  assert.deepEqual(
    { complete: partial.complete, averages: partial.averages, readable: partial.readable, total: partial.total, maxPercent: partial.maxPercent },
    { complete: false, averages: null, readable: 1, total: 2, maxPercent: 30 },
  );
});

test("legacy environment keys still show one read-only Go account when no accounts were added", async () => {
  for (const ref of ["OPENCODE_GO_API_KEY", "OPENCODE_API_KEY"]) {
    const key = `test_legacy_${ref}`;
    const harness = createLegacyHarness(ref, key);
    const result = await call(harness, "/dsh-quota-dashboard/overview", `?range=7d&tz=${TZ}`);
    assert.equal(result.status, 200);
    const go = result.body.go;
    assert.equal(go.accounts.length, 1);
    assert.deepEqual(
      { id: go.accounts[0].id, name: go.accounts[0].name, managed: go.accounts[0].managed, enabled: go.accounts[0].enabled, ok: go.accounts[0].status.ok },
      { id: "env", name: "OpenCode Go", managed: false, enabled: true, ok: true },
    );
    assert.deepEqual(go.pool.averages, { rolling: 5, weekly: 15, monthly: 25 });
    assert.equal(go.pool.enabledAccounts, 1);
    assert.equal(go.pool.complete, true);
    assert.equal(harness.calls.length, 1);
    assert.equal(JSON.stringify(result.body).includes(key), false);
  }
});
