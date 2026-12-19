import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import test, { after } from "node:test";

const ROOT = mkdtempSync(path.join(os.tmpdir(), "quota-go-admin-"));
const ORIGINAL_FETCH = globalThis.fetch;
let homeSeq = 0;
after(() => {
  globalThis.fetch = ORIGINAL_FETCH;
  rmSync(ROOT, { recursive: true, force: true });
});

const { apply } = await import("../lib/host.js");

const TZ = 8 * 3600;
const RESETS = {
  rolling: "2026-12-20T04:00:00.000Z",
  weekly: "2026-12-23T00:00:00.000Z",
  monthly: "2027-01-01T00:00:00.000Z",
};
const ADD_ROUTE = "/dsh-quota-dashboard/go-accounts";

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

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "application/json" },
    text: async () => JSON.stringify(body),
    json: async () => body,
  };
}

function createCredentialStore(initial = {}) {
  const entries = new Map(Object.entries(initial));
  const calls = [];
  const store = {
    entries,
    calls,
    writable: true,
    async resolve(ref) {
      const value = entries.get(ref);
      return value === undefined ? undefined : { value, source: "store" };
    },
    async describe(ref) {
      return { configured: entries.has(ref), writable: store.writable };
    },
    async set(ref, value) {
      calls.push({ op: "set", ref });
      if (!store.writable) throw new Error("credential store is read-only");
      entries.set(ref, value);
    },
    async unset(ref) {
      calls.push({ op: "unset", ref });
      entries.delete(ref);
    },
  };
  return store;
}

function nextHome() {
  return path.join(ROOT, `home-${++homeSeq}`);
}

function createHarness({
  home = nextHome(),
  credentialsStore = createCredentialStore(),
  usageByKey,
} = {}) {
  const routes = new Map();
  const calls = { fetch: [] };
  const services = {
    agents: { list: () => [] },
    agentDefaultModel: {
      currentSelection: () => ({ provider: "opencode-go", model: "deepseek-v4.1-flash" }),
    },
  };
  if (credentialsStore) services.credentials = credentialsStore;

  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.fetch.push({ url, authorization: init.headers?.authorization ?? null });
    if (url === "https://opencode.ai/inference/go/v1/usage") {
      const authorization = String(init.headers?.authorization ?? "");
      const key = authorization.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : "";
      if (usageByKey && Object.hasOwn(usageByKey, key)) {
        return jsonResponse({ usage: usageByKey[key] });
      }
      return jsonResponse({ error: "invalid test key" }, 401);
    }
    throw new Error(`unexpected fetch ${url}`);
  };

  const server = {
    register({ path: routePath, handler }) {
      routes.set(routePath, handler);
      return () => routes.delete(routePath);
    },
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

  process.env.DSH_HOME = home;
  apply(ctx, { refreshMinutes: 5, fabMode: "both", deepseekUsage: false, goUsage: true });
  return { home, routes, calls, credentialsStore };
}

function call(harness, route, { method = "GET", query = "", body, headers = {} } = {}) {
  const handler = harness.routes.get(route);
  assert.ok(handler, `missing route ${route}`);
  return new Promise((resolve, reject) => {
    const response = {
      statusCode: 0,
      headers: {},
      body: "",
      setHeader(key, value) {
        this.headers[key] = value;
      },
      end(bodyText) {
        try {
          resolve({
            status: this.statusCode,
            headers: this.headers,
            body: bodyText ? JSON.parse(bodyText) : null,
          });
        } catch (error) {
          reject(error);
        }
      },
    };
    const request = {
      url: route + query,
      method,
      headers: { host: "127.0.0.1:58004", ...headers },
    };
    if (method !== "GET") {
      const stream = Readable.from([Buffer.from(typeof body === "string" ? body : JSON.stringify(body ?? {}))]);
      request.on = stream.on.bind(stream);
      request.destroy = stream.destroy.bind(stream);
    }
    Promise.resolve(handler(request, response)).catch((error) => {
      response.statusCode = 500;
      response.end(JSON.stringify({ ok: false, error: String(error) }));
    });
  });
}

function overview(harness) {
  return call(harness, "/dsh-quota-dashboard/overview", { query: `?range=7d&tz=${TZ}` });
}

async function addAccount(harness, name, key) {
  const response = await call(harness, ADD_ROUTE, { method: "POST", body: { action: "add", name, key } });
  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.equal(response.body.ok, true);
  return response.body.account;
}

function action(harness, body, headers) {
  return call(harness, ADD_ROUTE, { method: "POST", body, headers });
}

function stateOf(harness) {
  return JSON.parse(readFileSync(path.join(harness.home, "quota-dashboard", "state.json"), "utf8"));
}

function assertNoSecret(value, secrets) {
  const serialized = JSON.stringify(value);
  for (const secret of secrets) assert.equal(serialized.includes(secret), false, `response leaked ${secret}`);
}

test("adds two Go accounts through the host route, keeps keys out of state/responses, and reads each independently", async () => {
  const credentialsStore = createCredentialStore();
  const harness = createHarness({
    credentialsStore,
    usageByKey: {
      oc_test_secret_alpha: usage(10, 20, 30),
      oc_test_secret_beta: usage(20, 40, 60),
    },
  });

  const empty = await overview(harness);
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body.go.accounts, []);

  const alpha = await addAccount(harness, "Alpha", "oc_test_secret_alpha");
  assert.match(alpha.id, /^[a-f0-9]{32}$/);
  assert.deepEqual(alpha, { id: alpha.id, name: "Alpha", enabled: true });
  assertNoSecret(alpha, ["oc_test_secret_alpha"]);

  const beta = await addAccount(harness, "Beta", "oc_test_secret_beta");
  assert.notEqual(beta.id, alpha.id);
  assert.equal(credentialsStore.entries.size, 2);
  const stored = [...credentialsStore.entries.entries()];
  assert.deepEqual(
    stored.map(([ref, value]) => [ref, value]),
    [
      [`DSH_QUOTA_GO_ACCOUNT_${alpha.id.toUpperCase()}`, "oc_test_secret_alpha"],
      [`DSH_QUOTA_GO_ACCOUNT_${beta.id.toUpperCase()}`, "oc_test_secret_beta"],
    ],
  );

  const stateText = readFileSync(path.join(harness.home, "quota-dashboard", "state.json"), "utf8");
  assert.deepEqual(JSON.parse(stateText).goAccounts, [alpha, beta]);
  for (const forbidden of ["oc_test_secret_alpha", "oc_test_secret_beta", "DSH_QUOTA_GO_ACCOUNT_"]) {
    assert.equal(stateText.includes(forbidden), false, `state.json contains ${forbidden}`);
  }

  const result = await overview(harness);
  assert.equal(result.status, 200);
  const go = result.body.go;
  assert.equal(go.accounts.length, 2);
  assert.deepEqual(
    go.accounts.map((account) => [account.id, account.name, account.enabled, account.managed, account.hasKey]),
    [
      [alpha.id, "Alpha", true, true, true],
      [beta.id, "Beta", true, true, true],
    ],
  );
  assert.deepEqual(
    go.accounts.map((account) => account.status.meters.monthly.percent),
    [30, 60],
  );
  assert.deepEqual(go.pool, {
    enabledAccounts: 2,
    readable: 2,
    total: 2,
    complete: true,
    disabledAccounts: 0,
    duplicateAccounts: 0,
    averages: { rolling: 15, weekly: 30, monthly: 45 },
    maxPercent: 60,
    limited: false,
  });
  const forbidden = ["oc_test_secret_alpha", "oc_test_secret_beta", "DSH_QUOTA_GO_ACCOUNT_"];
  assertNoSecret(result.body, forbidden);
  for (const account of go.accounts) assert.equal("ref" in account, false);

  const badge = await call(harness, "/dsh-quota-dashboard/badge", { query: `?tz=${TZ}` });
  assert.deepEqual(
    badge.body.badge.go.accounts.map((account) => [account.name, account.ok, account.meters.monthly.percent]),
    [
      ["Alpha", true, 30],
      ["Beta", true, 60],
    ],
  );
  assert.equal(badge.body.badge.go.percent, 45);
  assertNoSecret(badge.body, forbidden);

  const config = await call(harness, "/dsh-quota-dashboard/config");
  assert.equal(config.body.ok, true);
  assertNoSecret(config.body, forbidden);
});

test("replaces a key without echo or extra credential entries, and the next overview uses it immediately", async () => {
  const credentialsStore = createCredentialStore();
  const harness = createHarness({
    credentialsStore,
    usageByKey: {
      oc_test_old_key: usage(10, 20, 30),
      oc_test_new_key: usage(70, 80, 90),
    },
  });
  const alpha = await addAccount(harness, "Alpha", "oc_test_old_key");
  assert.equal((await overview(harness)).body.go.accounts[0].status.meters.rolling.percent, 10);
  const ref = `DSH_QUOTA_GO_ACCOUNT_${alpha.id.toUpperCase()}`;
  const callsBefore = harness.calls.fetch.length;

  const replaced = await action(harness, { action: "replace-key", id: alpha.id, key: "oc_test_new_key" });
  assert.equal(replaced.status, 200);
  assert.deepEqual(replaced.body, { ok: true, account: { id: alpha.id, name: "Alpha", enabled: true } });
  assertNoSecret(replaced.body, ["oc_test_old_key", "oc_test_new_key"]);
  assert.equal(credentialsStore.entries.size, 1);
  assert.equal(credentialsStore.entries.get(ref), "oc_test_new_key");
  assert.equal(credentialsStore.entries.has("oc_test_old_key"), false);

  const result = await overview(harness);
  assert.equal(result.body.go.accounts[0].status.meters.rolling.percent, 70);
  assert.equal(result.body.go.accounts[0].status.meters.weekly.percent, 80);
  assert.equal(result.body.go.accounts[0].status.meters.monthly.percent, 90);
  assert.equal(result.body.go.pool.maxPercent, 90);
  assertNoSecret(result.body, ["oc_test_old_key", "oc_test_new_key"]);
  const later = harness.calls.fetch.slice(callsBefore);
  assert.ok(later.some((entry) => entry.authorization === "Bearer oc_test_new_key"));
  assert.equal(later.some((entry) => entry.authorization === "Bearer oc_test_old_key"), false);
});

test("renames, disables/re-enables, and removes accounts while state and credentials stay aligned", async () => {
  const credentialsStore = createCredentialStore();
  const harness = createHarness({
    credentialsStore,
    usageByKey: {
      oc_test_secret_alpha: usage(10, 20, 30),
      oc_test_secret_beta: usage(20, 40, 60),
    },
  });
  const alpha = await addAccount(harness, "Alpha", "oc_test_secret_alpha");
  const beta = await addAccount(harness, "Beta", "oc_test_secret_beta");
  const alphaRef = `DSH_QUOTA_GO_ACCOUNT_${alpha.id.toUpperCase()}`;
  const betaRef = `DSH_QUOTA_GO_ACCOUNT_${beta.id.toUpperCase()}`;

  const renamed = await action(harness, { action: "rename", id: alpha.id, name: "  Alpha Prime  " });
  assert.deepEqual(renamed.body, { ok: true, account: { id: alpha.id, name: "Alpha Prime", enabled: true } });
  assert.equal(stateOf(harness).goAccounts[0].name, "Alpha Prime");

  const disabled = await action(harness, { action: "set-enabled", id: alpha.id, enabled: false });
  assert.deepEqual(disabled.body, { ok: true, account: { id: alpha.id, name: "Alpha Prime", enabled: false } });
  assert.equal(stateOf(harness).goAccounts[0].enabled, false);
  let result = await overview(harness);
  assert.equal(result.body.go.accounts[0].enabled, false);
  assert.equal(result.body.go.accounts[0].status.code, "disabled");
  assert.equal(result.body.go.accounts[1].enabled, true);
  assert.deepEqual(result.body.go.pool.averages, { rolling: 20, weekly: 40, monthly: 60 });
  assert.equal(result.body.go.pool.enabledAccounts, 1);
  assert.equal(result.body.go.pool.total, 1);

  const enabled = await action(harness, { action: "set-enabled", id: alpha.id, enabled: true });
  assert.equal(enabled.body.account.enabled, true);
  result = await overview(harness);
  assert.deepEqual(result.body.go.pool.averages, { rolling: 15, weekly: 30, monthly: 45 });
  assert.equal(result.body.go.pool.total, 2);

  const removed = await action(harness, { action: "remove", id: alpha.id });
  assert.deepEqual(removed.body, { ok: true });
  assert.equal(credentialsStore.entries.has(alphaRef), false);
  assert.equal(credentialsStore.entries.get(betaRef), "oc_test_secret_beta");
  assert.deepEqual(stateOf(harness).goAccounts, [beta]);
  result = await overview(harness);
  assert.deepEqual(
    result.body.go.accounts.map((account) => account.name),
    ["Beta"],
  );
  assert.equal(result.body.go.pool.total, 1);

  const last = await action(harness, { action: "remove", id: beta.id });
  assert.deepEqual(last.body, { ok: true });
  assert.equal(credentialsStore.entries.size, 0);
  assert.deepEqual(stateOf(harness).goAccounts, []);
  result = await overview(harness);
  assert.deepEqual(result.body.go.accounts, []);
  assert.equal(result.body.go.status.code, "missing-key");
});

test("rejects invalid actions, unknown ids, bad keys, excess accounts, and cross-origin writes", async () => {
  const credentialsStore = createCredentialStore();
  const harness = createHarness({ credentialsStore, usageByKey: { oc_test_valid_key: usage(1, 2, 3) } });
  const valid = await addAccount(harness, "Alpha", "oc_test_valid_key");

  const invalidBodies = [
    { action: "unknown" },
    { action: "add", name: "", key: "oc_test_should_not_store" },
    { action: "add", name: "No key" },
    { action: "add", name: "Blank key", key: "   " },
    { action: "add", name: "Bad key", key: "oc_test_bad\nkey" },
    { action: "add", name: "Bad key", key: "oc_test_bad key" },
    { action: "add", name: "x".repeat(81), key: "oc_test_should_not_store" },
    { action: "rename", id: valid.id, name: "   " },
    { action: "rename", id: "not-an-id", name: "Nope" },
    { action: "rename", id: "a".repeat(32), name: "Missing" },
    { action: "set-enabled", id: valid.id, enabled: "false" },
    { action: "replace-key", id: valid.id, key: "" },
    { action: "replace-key", id: "a".repeat(32), key: "oc_test_should_not_store" },
    { action: "remove", id: "a".repeat(32) },
  ];
  for (const body of invalidBodies) {
    const response = await action(harness, body);
    assert.ok(response.status >= 400 && response.status < 500, `${JSON.stringify(body)} returned ${response.status}`);
    assert.equal(response.body.ok, false);
    assert.equal(typeof response.body.error, "string");
    assert.ok(response.body.error.length > 0);
    assertNoSecret(response.body, ["oc_test_should_not_store", "oc_test_bad\nkey", "oc_test_bad key"]);
  }

  const crossOrigin = await action(
    harness,
    { action: "rename", id: valid.id, name: "Cross origin" },
    { origin: "https://example.invalid" },
  );
  assert.equal(crossOrigin.status, 403);
  assert.equal(crossOrigin.body.ok, false);
  assert.equal(stateOf(harness).goAccounts[0].name, "Alpha");

  const malformed = await call(harness, ADD_ROUTE, { method: "POST", body: "{not json" });
  assert.equal(malformed.status, 400);
  assert.equal(malformed.body.ok, false);

  assert.equal(credentialsStore.entries.size, 1);
  assert.deepEqual(stateOf(harness).goAccounts, [valid]);

  for (let index = 1; index < 20; index += 1) {
    await addAccount(harness, `Extra ${index}`, `oc_test_extra_${index}`);
  }
  assert.equal(stateOf(harness).goAccounts.length, 20);
  const overflow = await action(harness, { action: "add", name: "Overflow", key: "oc_test_overflow" });
  assert.equal(overflow.status, 400);
  assert.match(overflow.body.error, /20/);
  assert.equal(credentialsStore.entries.size, 20);
  assert.equal(credentialsStore.entries.has("oc_test_overflow"), false);
  assert.equal(stateOf(harness).goAccounts.length, 20);
});

test("credentials failures, read-only stores, and state-write failures do not leave half-added accounts or leak keys", async () => {
  const noService = createHarness({ credentialsStore: null });
  const unavailable = await action(noService, {
    action: "add",
    name: "Alpha",
    key: "oc_test_missing_store_secret",
  });
  assert.ok(unavailable.status >= 400 && unavailable.status < 500);
  assert.equal(unavailable.body.ok, false);
  assert.match(unavailable.body.error, /凭据|credentials/i);
  assertNoSecret(unavailable.body, ["oc_test_missing_store_secret"]);

  const readOnlyStore = createCredentialStore();
  readOnlyStore.writable = false;
  const readOnly = createHarness({ credentialsStore: readOnlyStore });
  const denied = await action(readOnly, { action: "add", name: "Alpha", key: "oc_test_readonly_secret" });
  assert.ok(denied.status >= 400 && denied.status < 500);
  assert.equal(denied.body.ok, false);
  assert.match(denied.body.error, /只读|可写|凭据/);
  assertNoSecret(denied.body, ["oc_test_readonly_secret"]);
  assert.equal(readOnlyStore.entries.size, 0);

  const explodingStore = createCredentialStore();
  explodingStore.set = async () => {
    throw new Error("backend error including oc_test_exploding_secret");
  };
  const exploding = createHarness({ credentialsStore: explodingStore });
  const failed = await action(exploding, { action: "add", name: "Alpha", key: "oc_test_exploding_secret" });
  assert.ok(failed.status >= 400 && failed.status < 500);
  assert.equal(failed.body.ok, false);
  assertNoSecret(failed.body, ["oc_test_exploding_secret"]);
  assert.equal(explodingStore.entries.size, 0);

  const blockedStore = createCredentialStore();
  const blocked = createHarness({ credentialsStore: blockedStore });
  const statePath = path.join(blocked.home, "quota-dashboard", "state.json");
  assert.equal(existsSync(statePath), false);
  mkdirSync(statePath, { recursive: true });
  const notSaved = await action(blocked, { action: "add", name: "Alpha", key: "oc_test_unsaved_secret" });
  assert.ok(notSaved.status >= 400 && notSaved.status < 500);
  assert.equal(notSaved.body.ok, false);
  assertNoSecret(notSaved.body, ["oc_test_unsaved_secret"]);
  assert.equal(blockedStore.entries.size, 0, "the newly stored key must be rolled back when state cannot be written");
  assert.ok(blockedStore.calls.some((entry) => entry.op === "unset"));
});

test("managed accounts persist across a fresh host apply and fall back to a legacy environment key only when the list is empty", async () => {
  const home = nextHome();
  const credentialsStore = createCredentialStore({ OPENCODE_GO_API_KEY: "legacy_env_secret" });
  const usageByKey = {
    oc_test_owned_key: usage(30, 40, 50),
    legacy_env_secret: usage(5, 10, 15),
  };

  const first = createHarness({ home, credentialsStore, usageByKey });
  let result = await overview(first);
  assert.deepEqual(
    result.body.go.accounts.map((account) => [account.id, account.name, account.managed, account.status.meters.monthly.percent]),
    [["env", "OpenCode Go", false, 15]],
  );

  const owned = await addAccount(first, "Owned", "oc_test_owned_key");
  result = await overview(first);
  assert.deepEqual(
    result.body.go.accounts.map((account) => [account.name, account.managed, account.id]),
    [["Owned", true, owned.id]],
  );
  assert.equal(result.body.go.accounts[0].status.meters.monthly.percent, 50);
  assert.equal(credentialsStore.entries.get(`DSH_QUOTA_GO_ACCOUNT_${owned.id.toUpperCase()}`), "oc_test_owned_key");
  assert.equal(credentialsStore.entries.get("OPENCODE_GO_API_KEY"), "legacy_env_secret");

  const second = createHarness({ home, credentialsStore, usageByKey });
  result = await overview(second);
  assert.deepEqual(
    result.body.go.accounts.map((account) => [account.id, account.name, account.managed, account.enabled]),
    [[owned.id, "Owned", true, true]],
  );
  assert.equal(result.body.go.accounts[0].status.ok, true);

  assert.deepEqual((await action(second, { action: "remove", id: owned.id })).body, { ok: true });
  result = await overview(second);
  assert.deepEqual(
    result.body.go.accounts.map((account) => [account.name, account.managed, account.status.meters.monthly.percent]),
    [["OpenCode Go", false, 15]],
  );
});
