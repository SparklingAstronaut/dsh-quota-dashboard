import assert from "node:assert/strict";
import { Readable } from "node:stream";
import test from "node:test";

import { apply } from "../lib/host.js";

const TZ = 8 * 3600;
const START = 1793635200;
const END = START + 7 * 86400;

const payloads = {
  balance: {
    is_available: false,
    balance_infos: [
      { currency: "CNY", total_balance: "-0.01", granted_balance: "0.00", topped_up_balance: "-0.01" },
    ],
  },
  summary: {
    normal_wallets: [{ currency: "CNY", balance: "-0.0161302600000000", token_estimation: "0" }],
    bonus_wallets: [{ currency: "CNY", balance: "0", token_estimation: "0" }],
    total_costs: [{ currency: "CNY", amount: "1340.4951131400000000" }],
  },
  amount: {
    start: START,
    end: END,
    bucket: 86400,
    models: ["deepseek-flash"],
    series: [
      {
        api_key: { tracking_id: "key-a", name: "DeepSeek Harness", key_type: "DSH", valid: true },
        model: "deepseek-flash",
        buckets: [
          {
            time: START,
            usage: {
              RESPONSE_TOKEN: 100,
              REQUEST: 2,
              PROMPT_CACHE_HIT_TOKEN: 1000,
              PROMPT_CACHE_MISS_TOKEN: 10,
            },
          },
        ],
      },
    ],
    functions: [],
    function_series: [],
  },
  cost: {
    start: START,
    end: END,
    bucket: 86400,
    models: ["deepseek-flash"],
    data: [
      {
        currency: "CNY",
        series: [
          {
            api_key: { tracking_id: "key-a", name: "DeepSeek Harness", key_type: "DSH", valid: true },
            model: "deepseek-flash",
            buckets: [{ time: START, cost: "1.5" }],
          },
        ],
        function_series: [],
      },
    ],
  },
  goStatus: {
    subscriberUserId: "user_test",
    product: "go",
    renewalProduct: "go",
    cancelAtPeriodEnd: false,
    access: {
      startsAt: "2026-10-14T05:35:13.000Z",
      endsAt: "2026-11-14T05:35:13.000Z",
      cancelAtPeriodEnd: false,
      meters: {
        fiveHour: {
          startsAt: "2026-11-09T02:12:01.000Z",
          resetsAt: "2026-11-09T07:12:01.000Z",
          limitMicroCents: "1200000000",
          usedMicroCents: "12000000",
        },
        week: {
          startsAt: "2026-11-09T00:00:00.000Z",
          resetsAt: "2026-11-16T00:00:00.000Z",
          limitMicroCents: "3000000000",
          usedMicroCents: "12000000",
        },
        month: {
          resetsAt: "2026-11-14T05:35:13.000Z",
          limitMicroCents: "6000000000",
          usedMicroCents: "5700000000",
        },
      },
    },
  },
  goUsage: {
    items: [
      {
        model: "deepseek-v4.1-flash",
        provider: "opencode-go",
        totalRequests: "10",
        totalInputTokens: "100",
        totalOutputTokens: "20",
        totalCacheReadTokens: "1000",
        totalCacheWrite5mTokens: "0",
        totalCacheWrite1hTokens: "0",
        totalCostMicroCents: "7968228366",
      },
    ],
  },
  glmBalance: {
    code: 200,
    success: true,
    data: {
      balance: 0,
      availableBalance: 0,
      rechargeAmount: 336,
      giveAmount: 0,
      totalSpendAmount: 336,
      frozenBalance: 0,
      todaySpendAmount: null,
    },
  },
  glmQuota: { code: 500, success: false, msg: "当前用户没有coding plan" },
  mimoBalance: {
    object: "balance",
    is_available: false,
    balance_infos: [
      {
        currency: "CNY",
        cash_balance: "0.00",
        gift_balance: "0.00",
        frozen_balance: "0.00",
        credit_limit: "0.00",
        credit_available: "0.00",
        total_available: "0.00",
      },
    ],
  },
  mimoUsage: { object: "list", data: [] },
};

function jsonResponse(body) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => "application/json" },
    text: async () => JSON.stringify(body),
    json: async () => body,
  };
}

globalThis.fetch = async function (input) {
  const url = String(input);
  if (url.includes("api.deepseek.com/user/balance")) return jsonResponse(payloads.balance);
  if (url.includes("/api/v0/users/get_user_summary")) {
    return jsonResponse({ code: 0, msg: "", data: { biz_code: 0, biz_msg: "", biz_data: payloads.summary } });
  }
  if (url.includes("/api/v0/usage/by_api_key/amount")) {
    return jsonResponse({ code: 0, msg: "", data: { biz_code: 0, biz_msg: "", biz_data: payloads.amount } });
  }
  if (url.includes("/api/v0/usage/by_api_key/cost")) {
    return jsonResponse({ code: 0, msg: "", data: { biz_code: 0, biz_msg: "", biz_data: payloads.cost } });
  }
  if (url.includes("opencode.ai/console/api/go/status")) return jsonResponse(payloads.goStatus);
  if (url.includes("opencode.ai/console/api/usage/models")) return jsonResponse(payloads.goUsage);
  if (url.includes("open.bigmodel.cn/api/biz/account/query-customer-account-report")) return jsonResponse(payloads.glmBalance);
  if (url.includes("open.bigmodel.cn/api/monitor/usage/quota/limit")) return jsonResponse(payloads.glmQuota);
  if (url.includes("api.xiaomimimo.com/v1/platform/balance")) return jsonResponse(payloads.mimoBalance);
  if (url.includes("api.xiaomimimo.com/v1/platform/usage/daily")) return jsonResponse(payloads.mimoUsage);
  throw new Error("unexpected URL " + url);
};

function createHarness() {
  const routes = new Map();
  const releases = [];
  const server = {
    register({ path, handler }) {
      routes.set(path, handler);
      return () => {
        routes.delete(path);
      };
    },
  };

  const services = {
    credentials: {
      async resolve(ref) {
        if (ref === "DEEPSEEK_API_KEY") return { value: "sk-test", source: "store" };
        if (ref === "OPENCODE_GO_API_KEY") return { value: "oc_sk_test", source: "store" };
        if (ref === "ZAI_API_KEY") return { value: "glm_test", source: "store" };
        if (ref === "XIAOMI_API_KEY") return { value: "mimo_test", source: "store" };
        return undefined;
      },
    },
    deepseekAccount: {
      async getPlatformSession() {
        return {
          origin: "https://platform.deepseek.com",
          token: "platform-token",
          userId: "user_test",
          requestHeaders: {},
        };
      },
    },
    agents: { list: () => [] },
    agentDefaultModel: {
      currentSelection: () => ({ provider: "opencode-go", model: "deepseek-v4.1-flash" }),
    },
  };

  const ctx = {
    get(name) {
      return services[name] ?? null;
    },
    inject(names, callback) {
      const scope = {
        get(name) {
          if (name === "webServer") return server;
          return services[name] ?? null;
        },
        effect(fn) {
          const cleanup = fn();
          if (typeof cleanup === "function") releases.push(cleanup);
          return () => {};
        },
      };
      callback(scope);
    },
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") releases.push(cleanup);
      return () => {};
    },
  };

  apply(ctx, { refreshMinutes: 5, fabMode: "both", deepseekUsage: true, goUsage: true });

  return { routes, releases };
}

function call(route, options = {}) {
  const handler = harness.routes.get(route);
  assert.ok(handler, `missing route ${route}`);
  const response = {
    statusCode: 0,
    headers: {},
    body: "",
    setHeader(key, value) {
      this.headers[key] = value;
    },
    end(body) {
      this.body = body;
      this.done?.();
    },
  };
  const finished = new Promise((resolve) => {
    response.done = resolve;
  });
  const method = options.method ?? "GET";
  const request = {
    url: options.url ?? route,
    method,
    headers: { host: "127.0.0.1:51874", ...(options.headers ?? {}) },
  };
  if (method === "POST") {
    // Use a real Readable so the route's readBody() sees data/end events.
    const stream = Readable.from([Buffer.from(JSON.stringify(options.body ?? {}))]);
    request.on = stream.on.bind(stream);
    request.destroy = stream.destroy.bind(stream);
  }
  Promise.resolve(handler(request, response)).catch((error) => {
    response.statusCode = 500;
    response.end(JSON.stringify({ ok: false, error: String(error) }));
  });
  return finished.then(() => ({
    status: response.statusCode,
    headers: response.headers,
    body: response.body ? JSON.parse(response.body) : null,
  }));
}

const harness = createHarness();

test("health lists the hosting services", async () => {
  const result = await call("/dsh-quota-dashboard/health");
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.services.credentials, true);
  assert.equal(result.body.services.deepseekAccount, true);
  assert.equal(result.body.services.agentDefaultModel, true);
});

test("overview combines DeepSeek balance, official usage and Go meters", async () => {
  const result = await call("/dsh-quota-dashboard/overview", {
    url: `/dsh-quota-dashboard/overview?range=7d&tz=${TZ}`,
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.range.days, 7);
  assert.equal(result.body.range.tzSec, TZ);

  assert.equal(result.body.deepseek.credentials.apiKey, true);
  assert.equal(result.body.deepseek.credentials.account, true);
  assert.equal(result.body.deepseek.balance.ok, true);
  assert.equal(result.body.deepseek.balance.primary.total, -0.01);
  assert.equal(result.body.deepseek.balance.isAvailable, false);

  assert.equal(result.body.deepseek.usage.ok, true);
  assert.equal(result.body.deepseek.usage.days, 7);
  assert.equal(result.body.deepseek.usage.totals.tokens, 1110);
  assert.equal(result.body.deepseek.usage.totals.cost, 1.5);
  assert.equal(result.body.deepseek.usage.models[0].model, "deepseek-flash");

  assert.equal(result.body.go.status.ok, true);
  assert.equal(result.body.go.status.product, "go");
  assert.equal(result.body.go.status.month.limit, 60);
  assert.equal(result.body.go.status.month.remaining, 3);
  assert.equal(result.body.go.models.ok, true);
  assert.equal(result.body.go.models.rows.length, 3);
  assert.equal(result.body.go.models.rows[0].id, "deepseek-v4.1-flash");
  assert.equal(result.body.go.models.rows[0].limit, 80);
  assert.equal(result.body.go.models.rows[0].source, "auto");
  assert.equal(result.body.go.models.rows[0].current, true);
  assert.equal(result.body.go.models.calibration.applied, true);

  assert.equal(result.body.other.glm.configured, true);
  assert.equal(result.body.other.glm.balance.ok, true);
  assert.equal(result.body.other.glm.balance.available, 0);
  assert.equal(result.body.other.glm.balance.spent, 336);
  assert.equal(result.body.other.glm.quota.hasPlan, false);
  assert.equal(result.body.other.mimo.configured, true);
  assert.equal(result.body.other.mimo.balance.ok, true);
  assert.equal(result.body.other.mimo.balance.total, 0);
  assert.equal(result.body.other.mimo.usage.cost, 0);
  assert.equal(result.body.other.mimo.credentials.tokenPlan, false);

  assert.equal(result.body.currentModel.model, "deepseek-v4.1-flash");
  assert.equal(result.body.badge.critical, true);
});

test("badge is a light response without usage rows", async () => {
  const result = await call("/dsh-quota-dashboard/badge", {
    url: `/dsh-quota-dashboard/badge?tz=${TZ}`,
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.badge.deepseek.balance, -0.01);
  assert.equal(result.body.badge.go.percent, 95);
  assert.equal(result.body.badge.critical, true);
});

test("overview picks the funded wallet when balance falls back to the platform summary", async () => {
  const originalFetch = globalThis.fetch;
  const summary = {
    normal_wallets: [
      { currency: "USD", balance: "0.00", token_estimation: "0" },
      { currency: "CNY", balance: "50.49", token_estimation: "0" },
    ],
    bonus_wallets: [],
    total_costs: [
      { currency: "USD", amount: "0.00" },
      { currency: "CNY", amount: "88.00" },
    ],
  };
  globalThis.fetch = async function (input, init) {
    const url = String(input);
    if (url.includes("api.deepseek.com/user/balance")) {
      return {
        ok: false,
        status: 503,
        headers: { get: () => "application/json" },
        text: async () => "service unavailable",
        json: async () => ({}),
      };
    }
    if (url.includes("/api/v0/users/get_user_summary")) {
      return jsonResponse({ code: 0, msg: "", data: { biz_code: 0, biz_msg: "", biz_data: summary } });
    }
    return originalFetch(input, init);
  };
  try {
    const result = await call("/dsh-quota-dashboard/overview", {
      url: `/dsh-quota-dashboard/overview?range=7d&tz=${TZ}&force=1`,
    });
    assert.equal(result.status, 200);
    const balance = result.body.deepseek.balance;
    assert.equal(balance.ok, true);
    assert.equal(balance.source, "platform");
    assert.equal(balance.primary.currency, "CNY");
    assert.equal(balance.primary.total, 50.49);
    assert.equal(balance.isAvailable, true);
    assert.deepEqual(balance.infos.map((info) => info.currency), ["USD", "CNY"]);
    assert.equal(result.body.badge.deepseek.balance, 50.49);
    assert.equal(result.body.badge.deepseek.currency, "CNY");
    assert.equal(result.body.badge.deepseek.available, true);
    assert.equal(result.body.badge.deepseekCritical, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("config can be read and updated", async () => {
  const before = await call("/dsh-quota-dashboard/config");
  assert.equal(before.status, 200);
  assert.equal(before.body.config.refreshMinutes, 5);

  const updated = await call("/dsh-quota-dashboard/config/save", {
    method: "POST",
    body: {
      refreshMinutes: 15,
      fabMode: "go",
      deepseekUsage: false,
      goUsage: true,
      modelQuotas: { "glm-5.3-flash": 80 },
    },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.config.refreshMinutes, 15);
  assert.equal(updated.body.config.fabMode, "go");
  assert.equal(updated.body.config.deepseekUsage, false);
  assert.equal(updated.body.config.modelQuotas["glm-5.3-flash"], 80);
  assert.equal(updated.body.config.modelQuotas["deepseek-v4.1-flash"], 100);

  const after = await call("/dsh-quota-dashboard/config");
  assert.equal(after.body.config.refreshMinutes, 15);
  assert.equal(after.body.config.fabMode, "go");
});

test("range validation and origin checks fail closed", async () => {
  const badRange = await call("/dsh-quota-dashboard/overview", {
    url: `/dsh-quota-dashboard/overview?range=custom&from=bad&to=2026-11-09&tz=${TZ}`,
  });
  assert.equal(badRange.status, 400);
  assert.equal(badRange.body.ok, false);

  const badOrigin = await call("/dsh-quota-dashboard/overview", {
    url: `/dsh-quota-dashboard/overview?range=7d&tz=${TZ}`,
    headers: { origin: "http://evil.example" },
  });
  assert.equal(badOrigin.status, 403);
  assert.equal(badOrigin.body.error, "origin");
});

test("refresh clears the cache and succeeds", async () => {
  const result = await call("/dsh-quota-dashboard/refresh", { method: "POST", body: {} });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
});
