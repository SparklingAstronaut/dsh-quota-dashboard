/**
 * dsh-quota-dashboard — pure data shaping.
 *
 * Everything here is deterministic and side-effect free so the host can be
 * tested without Cordis, credentials, or the network. The host passes in the
 * payloads it fetched; this module turns them into the small view model the
 * browser panel renders.
 */

export const BUILD = "0.2.6";

export const GO_PLAN_LABELS = {
  go: "Go",
  "go-plus": "Go Plus",
  "go-teams": "Go Teams",
};

export const GO_PLAN_PRICES = {
  go: "$10/月",
  "go-plus": "$40/月",
  "go-teams": "$20/人/月",
};

export const GO_PLAN_PRICE_USD = {
  go: 10,
  "go-plus": 40,
  "go-teams": 20,
};

/**
 * Historical and current per-model list-price caps seen in OpenCode Go.
 * Used only to snap an inferred quota to a number OpenCode actually offered.
 */
export const GO_QUOTA_CANDIDATES = [
  15, 20, 30, 35, 50, 60, 65, 80, 90, 100, 105, 120, 150, 180, 200, 240,
];

/** Monthly included usage (USD, list-price equivalent) for the models this panel focuses on. */
export const DEFAULT_GO_MODEL_LIMITS = {
  "deepseek-v4.1-flash": 100,
  "glm-5.3-flash": 60,
  "mimo-v2.6-flash": 60,
  "deepseek-v4-pro": 15,
  "glm-5.3": 15,
  "mimo-v2.6-pro": 15,
  "kimi-k3": 15,
  "kimi-k3.1-pro": 15,
  "qwen3.8-max": 15,
  "qwen3.8-flash": 30,
  "minimax-m3.1-flash": 20,
  "minimax-m3": 60,
  "grok-4.7": 15,
  "gpt-6-luna": 15,
  "gpt-5.6-luna": 15,
  "claude-haiku-5-5": 15,
  "gemini-4-argon": 30,
  "hy4": 60,
  "hy4-preview": 30,
  "hy3": 60,
  "longcat-2.0": 60,
  "kimi-k2.7-code": 60,
  "step-5-preview": 15,
  "muse-spark-1.3-contributor": 60,
  "muse-spark-1.2-contributor": 60,
};

export const GO_MODEL_LABELS = {
  "deepseek-v4.1-flash": "DeepSeek V4.1 Flash",
  "deepseek-v4-flash": "DeepSeek V4 Flash",
  "deepseek-v4-pro": "DeepSeek V4 Pro",
  "glm-5.3-flash": "GLM-5.3 Flash",
  "glm-5.3": "GLM-5.3",
  "glm-5.2": "GLM-5.2",
  "mimo-v2.6-flash": "MiMo V2.6 Flash",
  "mimo-v2.6-pro": "MiMo V2.6 Pro",
  "mimo-v2.5": "MiMo V2.5",
  "mimo-v2.5-pro": "MiMo V2.5 Pro",
  "kimi-k3": "Kimi K3",
  "kimi-k3.1-pro": "Kimi K3.1 Pro",
  "kimi-k2.7-code": "Kimi K2.7 Code",
  "qwen3.8-max": "Qwen3.8 Max",
  "qwen3.8-flash": "Qwen3.8 Flash",
  "qwen3.7-plus": "Qwen3.7 Plus",
  "minimax-m3.1-flash": "MiniMax M3.1 Flash",
  "minimax-m3": "MiniMax M3",
  "grok-4.7": "Grok 4.7",
  "gpt-6-luna": "GPT 6 Luna",
  "gpt-5.6-luna": "GPT 5.6 Luna",
  "claude-haiku-5-5": "Claude Haiku 5.5",
  "gemini-4-argon": "Gemini 4 Argon",
  "hy4": "Hy4",
  "hy4-preview": "Hy4 preview",
  "hy3": "Hy3",
  "longcat-2.0": "LongCat-2.0",
  "step-5-preview": "Step 5 Preview",
  "muse-spark-1.3-contributor": "Muse Spark 1.3 Contributor",
  "muse-spark-1.2-contributor": "Muse Spark 1.2 Contributor",
  "deepseek-flash": "DeepSeek Flash",
  "deepseek-reasoner": "DeepSeek Reasoner",
  "deepseek-chat": "DeepSeek Chat",
};

/** Models the panel always shows in the Go tab, in this order. */
export const GO_FOCUS_MODELS = ["deepseek-v4.1-flash", "glm-5.3-flash", "mimo-v2.6-flash"];

const CURRENCY_SYMBOLS = {
  CNY: "¥",
  USD: "$",
  EUR: "€",
  JPY: "¥",
  GBP: "£",
};

export function currencySymbol(currency) {
  return CURRENCY_SYMBOLS[String(currency || "").toUpperCase()] ?? String(currency || "");
}

export function clampTz(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  const clamped = Math.min(14 * 3600, Math.max(-12 * 3600, n));
  return Math.round(clamped / 900) * 900;
}

export function pad2(value) {
  return String(value).padStart(2, "0");
}

export function localDateParts(ms, tzSec) {
  const shifted = new Date(Number(ms) + clampTz(tzSec) * 1000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
}

export function dateKeyFromMs(ms, tzSec) {
  const p = localDateParts(ms, tzSec);
  return `${p.year}-${pad2(p.month + 1)}-${pad2(p.day)}`;
}

export function dateKeyFromSec(sec, tzSec) {
  return dateKeyFromMs(Number(sec) * 1000, tzSec);
}

export function startOfLocalDaySec(ms, tzSec) {
  const p = localDateParts(ms, tzSec);
  return Date.UTC(p.year, p.month, p.day) / 1000 - clampTz(tzSec);
}

export function parseDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const stamp = Date.UTC(year, month - 1, day);
  const check = new Date(stamp);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function dateKeyToSec(value, tzSec) {
  const p = parseDateKey(value);
  if (p === null) return null;
  return Date.UTC(p.year, p.month - 1, p.day) / 1000 - clampTz(tzSec);
}

/**
 * Resolve a range request into local-day boundaries.
 * @param {{preset?: string, from?: string, to?: string}} input
 * @param {number} tzSec east-positive seconds
 * @param {number} nowMs
 * @returns {{ok: true, key: string, label: string, start: number, end: number, days: number, from: string, to: string} | {ok: false, error: string}}
 */
export function resolveRange(input, tzSec, nowMs = Date.now()) {
  const tz = clampTz(tzSec);
  const todayStart = startOfLocalDaySec(nowMs, tz);
  const todayEnd = todayStart + 86400;
  const preset = String(input?.preset ?? "7d");

  if (preset === "custom") {
    const fromSec = dateKeyToSec(input?.from, tz);
    const toSec = dateKeyToSec(input?.to, tz);
    if (fromSec === null || toSec === null) return { ok: false, error: "自定义日期格式应为 YYYY-MM-DD" };
    let start = Math.min(fromSec, toSec);
    let end = Math.max(fromSec, toSec) + 86400;
    if (start < todayStart - 180 * 86400) start = todayStart - 180 * 86400;
    if (end > todayEnd) end = todayEnd;
    if (end <= start) return { ok: false, error: "自定义日期范围为空" };
    const days = Math.round((end - start) / 86400);
    return {
      ok: true,
      key: `custom:${dateKeyFromSec(start, tz)}:${dateKeyFromSec(end - 86400, tz)}:${tz}`,
      label: "自定义",
      start,
      end,
      days,
      from: dateKeyFromSec(start, tz),
      to: dateKeyFromSec(end - 86400, tz),
      tzSec: tz,
    };
  }

  const presets = { "3d": 3, "7d": 7, "30d": 30 };
  const days = presets[preset];
  if (days === undefined) return { ok: false, error: "不支持的日期范围" };
  const start = todayStart - (days - 1) * 86400;
  const end = todayEnd;
  return {
    ok: true,
    key: `${preset}:${tz}`,
    label: preset === "3d" ? "近3天" : preset === "7d" ? "近7天" : "近30天",
    start,
    end,
    days,
    from: dateKeyFromSec(start, tz),
    to: dateKeyFromSec(end - 86400, tz),
    tzSec: tz,
  };
}

export function microToDollars(value) {
  try {
    return Number(BigInt(String(value ?? "0"))) / 1e8;
  } catch {
    const n = Number(value);
    return Number.isFinite(n) ? n / 1e8 : 0;
  }
}

export function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function formatMoney(value, currency = "CNY", options = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const digits = options.digits ?? 2;
  const abs = Math.abs(n);
  const body =
    abs > 0 && abs < 0.01
      ? "<0.01"
      : abs.toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sign = n < 0 ? "-" : "";
  if (options.plain) return sign + body;
  return currencySymbol(currency) + sign + body;
}

export function formatTokens(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e4) return (n / 1e4).toFixed(1) + "K";
  return Math.round(n).toLocaleString("zh-CN");
}

export function formatPercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n >= 100 ? "100%" : n > 0 && n < 1 ? "<1%" : `${Math.round(n)}%`;
}

export function formatCount(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return Math.round(n).toLocaleString("zh-CN");
}

function emptyDailyRow(time, tzSec) {
  return {
    time,
    date: dateKeyFromSec(time, tzSec),
    cost: 0,
    costByCurrency: {},
    tokens: 0,
    input: 0,
    cacheHit: 0,
    output: 0,
    requests: 0,
    functions: 0,
    functionCostByCurrency: {},
  };
}

function bumpCurrency(map, currency, amount) {
  if (!currency || !Number.isFinite(amount) || amount === 0) return;
  map[currency] = (map[currency] ?? 0) + amount;
}

function pickPrimaryCurrency(currencies, preferred) {
  const list = Object.entries(currencies)
    .filter(([, amount]) => Number(amount) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]));
  if (preferred) {
    const key = String(preferred).toUpperCase();
    if (currencies[key] !== undefined || list.length === 0) return key;
  }
  if (list.length > 0) return list[0][0];
  return "CNY";
}

/**
 * Shape the Platform `by_api_key/amount` and `by_api_key/cost` payloads into
 * daily buckets plus per-model and per-key totals.
 * @param {any} amountBiz `biz_data` of the amount response
 * @param {any} costBiz `biz_data` of the cost response
 * @param {{tzSec: number, start?: number, end?: number, currency?: string}} options
 */
export function shapeDeepSeekUsage(amountBiz, costBiz, options = {}) {
  const tzSec = clampTz(options.tzSec);
  const start = Number(amountBiz?.start ?? costBiz?.start ?? options.start ?? 0);
  const end = Number(amountBiz?.end ?? costBiz?.end ?? options.end ?? start + 86400);
  const exactDays = Math.max(1, Math.round((end - start) / 86400));
  const daily = [];
  const indexByTime = new Map();
  for (let i = 0; i < exactDays; i += 1) {
    const time = start + i * 86400;
    indexByTime.set(time, i);
    daily.push(emptyDailyRow(time, tzSec));
  }

  const models = new Map();
  const keys = new Map();
  const currencyTotals = {};
  const functionCost = {};

  function modelRow(model) {
    const key = String(model || "unknown");
    if (!models.has(key)) {
      models.set(key, {
        model: key,
        label: GO_MODEL_LABELS[key] ?? key,
        cost: 0,
        costByCurrency: {},
        tokens: 0,
        input: 0,
        cacheHit: 0,
        output: 0,
        requests: 0,
      });
    }
    return models.get(key);
  }

  function keyRow(apiKey) {
    const trackingId = String(apiKey?.tracking_id ?? apiKey?.trackingId ?? "unknown");
    const name = String(apiKey?.name ?? "");
    const key = trackingId + "|" + name;
    if (!keys.has(key)) {
      keys.set(key, {
        trackingId,
        name,
        keyType: String(apiKey?.key_type ?? apiKey?.keyType ?? ""),
        valid: apiKey?.valid !== false,
        cost: 0,
        costByCurrency: {},
        tokens: 0,
        requests: 0,
      });
    }
    return keys.get(key);
  }

  for (const series of Array.isArray(amountBiz?.series) ? amountBiz.series : []) {
    const model = String(series?.model ?? "unknown");
    const apiKey = series?.api_key ?? {};
    const m = modelRow(model);
    const k = keyRow(apiKey);
    for (const bucket of Array.isArray(series?.buckets) ? series.buckets : []) {
      const index = indexByTime.get(Number(bucket?.time));
      if (index === undefined) continue;
      const usage = bucket?.usage ?? {};
      const input = toNumber(usage.PROMPT_CACHE_MISS_TOKEN);
      const cacheHit = toNumber(usage.PROMPT_CACHE_HIT_TOKEN);
      const output = toNumber(usage.RESPONSE_TOKEN);
      const requests = toNumber(usage.REQUEST);
      const tokens = input + cacheHit + output;
      const row = daily[index];
      row.input += input;
      row.cacheHit += cacheHit;
      row.output += output;
      row.tokens += tokens;
      row.requests += requests;
      m.input += input;
      m.cacheHit += cacheHit;
      m.output += output;
      m.tokens += tokens;
      m.requests += requests;
      k.tokens += tokens;
      k.requests += requests;
    }
  }

  for (const block of Array.isArray(costBiz?.data) ? costBiz.data : []) {
    const currency = String(block?.currency ?? "CNY").toUpperCase();
    for (const series of Array.isArray(block?.series) ? block.series : []) {
      const model = String(series?.model ?? "unknown");
      const m = modelRow(model);
      const k = keyRow(series?.api_key ?? {});
      for (const bucket of Array.isArray(series?.buckets) ? series.buckets : []) {
        const index = indexByTime.get(Number(bucket?.time));
        if (index === undefined) continue;
        const cost = toNumber(bucket?.cost);
        const row = daily[index];
        row.costByCurrency[currency] = (row.costByCurrency[currency] ?? 0) + cost;
        m.costByCurrency[currency] = (m.costByCurrency[currency] ?? 0) + cost;
        k.costByCurrency[currency] = (k.costByCurrency[currency] ?? 0) + cost;
        bumpCurrency(currencyTotals, currency, cost);
      }
    }
    for (const series of Array.isArray(block?.function_series) ? block.function_series : []) {
      const model = String(series?.model ?? "function");
      const k = keyRow(series?.api_key ?? {});
      for (const bucket of Array.isArray(series?.buckets) ? series.buckets : []) {
        const index = indexByTime.get(Number(bucket?.time));
        if (index === undefined) continue;
        const cost = toNumber(bucket?.cost);
        const row = daily[index];
        row.functionCostByCurrency[currency] = (row.functionCostByCurrency[currency] ?? 0) + cost;
        row.costByCurrency[currency] = (row.costByCurrency[currency] ?? 0) + cost;
        k.costByCurrency[currency] = (k.costByCurrency[currency] ?? 0) + cost;
        bumpCurrency(functionCost, currency, cost);
        bumpCurrency(currencyTotals, currency, cost);
      }
    }
  }

  const currencies = Object.keys(currencyTotals);
  const primaryCurrency = pickPrimaryCurrency(currencyTotals, options.currency);
  for (const row of daily) {
    row.cost = row.costByCurrency[primaryCurrency] ?? 0;
    const totalRows = Object.entries(row.costByCurrency);
    row.hasOtherCurrencies = totalRows.some(([currency]) => currency !== primaryCurrency);
  }
  for (const row of models.values()) {
    row.cost = row.costByCurrency[primaryCurrency] ?? 0;
  }
  for (const row of keys.values()) {
    row.cost = row.costByCurrency[primaryCurrency] ?? 0;
  }

  const totals = {
    days: exactDays,
    cost: currencyTotals[primaryCurrency] ?? 0,
    costByCurrency: currencyTotals,
    tokens: 0,
    input: 0,
    cacheHit: 0,
    output: 0,
    requests: 0,
    functionCost: functionCost[primaryCurrency] ?? 0,
    functionCostByCurrency: functionCost,
  };
  for (const row of daily) {
    totals.tokens += row.tokens;
    totals.input += row.input;
    totals.cacheHit += row.cacheHit;
    totals.output += row.output;
    totals.requests += row.requests;
  }

  const modelList = [...models.values()].sort(
    (a, b) => b.cost - a.cost || b.tokens - a.tokens || a.model.localeCompare(b.model),
  );
  const keyList = [...keys.values()].sort((a, b) => b.cost - a.cost || b.tokens - a.tokens);

  return {
    ok: true,
    start,
    end,
    days: exactDays,
    tzSec,
    currencies,
    primaryCurrency,
    daily,
    totals,
    models: modelList,
    keys: keyList,
  };
}

export function shapeDeepSeekBalance(payload) {
  const infos = (Array.isArray(payload?.balance_infos) ? payload.balance_infos : []).map((info) => ({
    currency: String(info?.currency ?? "CNY").toUpperCase(),
    total: toNumber(info?.total_balance),
    granted: toNumber(info?.granted_balance),
    toppedUp: toNumber(info?.topped_up_balance),
    totalRaw: String(info?.total_balance ?? ""),
    grantedRaw: String(info?.granted_balance ?? ""),
    toppedUpRaw: String(info?.topped_up_balance ?? ""),
  }));
  const primary = infos[0] ?? null;
  return {
    ok: true,
    isAvailable: payload?.is_available === true,
    infos,
    primary,
  };
}

export function shapePlatformSummary(payload) {
  const normal = (Array.isArray(payload?.normal_wallets) ? payload.normal_wallets : []).map((wallet) => ({
    currency: String(wallet?.currency ?? "CNY").toUpperCase(),
    balance: toNumber(wallet?.balance),
    tokenEstimation: toNumber(wallet?.token_estimation),
    raw: String(wallet?.balance ?? ""),
  }));
  const bonus = (Array.isArray(payload?.bonus_wallets) ? payload.bonus_wallets : []).map((wallet) => ({
    currency: String(wallet?.currency ?? "CNY").toUpperCase(),
    balance: toNumber(wallet?.balance),
    tokenEstimation: toNumber(wallet?.token_estimation),
    raw: String(wallet?.balance ?? ""),
  }));
  const totalCosts = (Array.isArray(payload?.total_costs) ? payload.total_costs : []).map((cost) => ({
    currency: String(cost?.currency ?? "CNY").toUpperCase(),
    amount: toNumber(cost?.amount),
  }));
  return { normal, bonus, totalCosts };
}

export function shapePlatformProfile(payload) {
  return {
    id: typeof payload?.id === "string" ? payload.id : null,
    name: typeof payload?.name === "string" ? payload.name : null,
    email: typeof payload?.email === "string" ? payload.email : null,
    phone: typeof payload?.phone === "string" ? payload.phone : null,
    avatarUrl: typeof payload?.avatar_url === "string" ? payload.avatar_url : null,
  };
}

function shapeMeter(meter) {
  if (!meter) return null;
  const limit = microToDollars(meter.limitMicroCents);
  const used = microToDollars(meter.usedMicroCents);
  const remaining = Math.max(0, limit - used);
  return {
    limit,
    used,
    remaining,
    over: used > limit,
    percent: limit > 0 ? Math.min(100, Math.max(0, (used / limit) * 100)) : 0,
    rawPercent: limit > 0 ? (used / limit) * 100 : 0,
    startsAt: meter.startsAt ?? null,
    resetsAt: meter.resetsAt ?? null,
  };
}

export function shapeGoStatus(payload) {
  const product = String(payload?.product ?? "go");
  const access = payload?.access ?? null;
  const meters = access?.meters ?? null;
  const monthly = shapeMeter(meters?.month);
  return {
    ok: true,
    product,
    productLabel: GO_PLAN_LABELS[product] ?? product,
    priceLabel: GO_PLAN_PRICES[product] ?? "",
    renewalProduct: payload?.renewalProduct ?? null,
    renewalCurrency: payload?.renewalCurrency ?? null,
    cancelAtPeriodEnd: payload?.cancelAtPeriodEnd === true,
    useBalance: payload?.useBalance === true,
    access: access
      ? {
          startsAt: access.startsAt ?? null,
          endsAt: access.endsAt ?? null,
          cancelAtPeriodEnd: access.cancelAtPeriodEnd === true,
          meters: {
            rolling: shapeMeter(meters?.fiveHour),
            weekly: shapeMeter(meters?.week),
            monthly,
          },
        }
      : null,
    meters: access
      ? {
          rolling: shapeMeter(meters?.fiveHour),
          weekly: shapeMeter(meters?.week),
          monthly,
        }
      : null,
    month: monthly,
    upgradePrice: payload?.upgradePrice ?? null,
    teamsUpgradePrice: payload?.teamsUpgradePrice ?? null,
  };
}

const GO_USAGE_WINDOWS = ["rolling", "weekly", "monthly"];

function shapeGoUsageMeter(meter, name) {
  if (!meter || typeof meter !== "object") throw new Error(`OpenCode Go usage 缺少 ${name} 窗口`);
  const percent = Number(meter.percent);
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error(`OpenCode Go usage ${name}.percent 非法`);
  }
  if (meter.status !== "ok" && meter.status !== "rate-limited") {
    throw new Error(`OpenCode Go usage ${name}.status 非法`);
  }
  const resetsAt =
    typeof meter.resetsAt === "string" && Number.isFinite(Date.parse(meter.resetsAt)) ? meter.resetsAt : null;
  if (!resetsAt) throw new Error(`OpenCode Go usage ${name}.resetsAt 非法`);
  return {
    limit: null,
    used: null,
    remaining: null,
    over: meter.status === "rate-limited",
    percent,
    rawPercent: percent,
    startsAt: null,
    resetsAt,
    status: meter.status,
  };
}

/**
 * Shape the official OpenCode Go usage response.
 *
 * Unlike the old Console status response, this API only reports
 * percent/status/resetsAt per window. Keep amounts null instead of inventing
 * a dollar limit or used amount.
 */
export function shapeGoUsage(payload) {
  const usage = payload?.usage;
  if (!usage || typeof usage !== "object") throw new Error("OpenCode Go usage 响应格式异常");
  const meters = {};
  for (const name of GO_USAGE_WINDOWS) meters[name] = shapeGoUsageMeter(usage[name], name);
  return {
    ok: true,
    source: "usage-api",
    product: "go",
    productLabel: "OpenCode Go",
    priceLabel: "",
    meters,
    month: meters.monthly,
  };
}

function effectiveGoPercent(meter) {
  if (!meter) return null;
  const percent = Number(meter.percent);
  if (!Number.isFinite(percent)) return null;
  if (meter.status === "rate-limited" || percent >= 100) return 100;
  return Math.max(0, Math.min(100, percent));
}

/**
 * Summarize the OpenCode Go account pool without touching credentials.
 *
 * Only enabled, distinct keys take part in the pool average. Accounts marked
 * `duplicate: true` by the host share an earlier enabled account's key.
 * Averages are deliberately withheld while any active key is unreadable, so
 * a partial reading is never presented as the whole pool.
 */
export function summarizeGoPool(accounts) {
  const list = (Array.isArray(accounts) ? accounts : []).filter(
    (account) => account !== null && typeof account === "object",
  );
  const enabled = list.filter((account) => account.enabled !== false);
  const canonical = enabled.filter((account) => account.duplicate !== true);
  const readable = canonical.filter(
    (account) => account.status?.ok === true && account.status.meters && typeof account.status.meters === "object",
  );

  let maxPercent = null;
  let limited = false;
  for (const account of readable) {
    for (const key of GO_USAGE_WINDOWS) {
      const meter = account.status.meters[key];
      const percent = effectiveGoPercent(meter);
      if (percent === null) continue;
      if (percent >= 100 || meter.status === "rate-limited") limited = true;
      maxPercent = maxPercent === null ? percent : Math.max(maxPercent, percent);
    }
  }

  const complete = canonical.length > 0 && readable.length === canonical.length;
  let averages = null;
  if (complete) {
    averages = {};
    for (const key of GO_USAGE_WINDOWS) {
      const total = readable.reduce((sum, account) => sum + (effectiveGoPercent(account.status.meters[key]) ?? 0), 0);
      averages[key] = Math.round(total / readable.length);
    }
  }

  return {
    enabledAccounts: enabled.length,
    readable: readable.length,
    total: canonical.length,
    complete,
    disabledAccounts: list.filter((account) => account.enabled === false).length,
    duplicateAccounts: enabled.length - canonical.length,
    averages,
    maxPercent,
    limited,
  };
}

function modelLabel(id) {
  return GO_MODEL_LABELS[id] ?? id;
}

/**
 * Merge Console per-model usage with the configured monthly limits.
 * `totalCostMicroCents` is list price; Go's allowance meter is the authority,
 * so these rows are labelled as a list-price reference in the UI.
 */
export function shapeGoModels(usagePayload, options = {}) {
  const autoQuotas = options.autoQuotas ?? {};
  const limits = { ...DEFAULT_GO_MODEL_LIMITS, ...autoQuotas, ...(options.limits ?? {}) };
  const manualQuotas = options.manualQuotas ?? {};
  const focus = Array.isArray(options.focus) && options.focus.length > 0 ? options.focus : GO_FOCUS_MODELS;
  const currentModel = options.currentModel ?? null;
  const items = Array.isArray(usagePayload?.items) ? usagePayload.items : [];
  const byId = new Map();
  for (const item of items) {
    if (String(item?.provider ?? "") !== "opencode-go") continue;
    const id = String(item?.model ?? "");
    if (!id) continue;
    byId.set(id, item);
  }

  const rows = [];
  const seen = new Set();
  for (const id of focus) {
    const item = byId.get(id);
    const limit = Number(limits[id]);
    const used = microToDollars(item?.totalCostMicroCents);
    const hasLimit = Number.isFinite(limit) && limit > 0;
    rows.push({
      id,
      label: modelLabel(id),
      limit: hasLimit ? limit : null,
      used,
      remaining: hasLimit ? Math.max(0, limit - used) : null,
      over: hasLimit ? used > limit : false,
      percent: hasLimit ? Math.min(100, Math.max(0, (used / limit) * 100)) : null,
      requests: toNumber(item?.totalRequests),
      tokens:
        toNumber(item?.totalInputTokens) +
        toNumber(item?.totalOutputTokens) +
        toNumber(item?.totalCacheReadTokens) +
        toNumber(item?.totalCacheWrite5mTokens) +
        toNumber(item?.totalCacheWrite1hTokens),
      current: Boolean(currentModel && currentModel.model === id),
      configured: hasLimit,
      known: Boolean(item),
      source: manualQuotas[id] !== undefined ? "manual" : autoQuotas[id] !== undefined ? "auto" : "default",
    });
    seen.add(id);
  }

  for (const [id, item] of byId.entries()) {
    if (seen.has(id)) continue;
    const limit = Number(limits[id]);
    const hasLimit = Number.isFinite(limit) && limit > 0;
    const used = microToDollars(item.totalCostMicroCents);
    rows.push({
      id,
      label: modelLabel(id),
      limit: hasLimit ? limit : null,
      used,
      remaining: hasLimit ? Math.max(0, limit - used) : null,
      over: hasLimit ? used > limit : false,
      percent: hasLimit ? Math.min(100, Math.max(0, (used / limit) * 100)) : null,
      requests: toNumber(item.totalRequests),
      tokens:
        toNumber(item.totalInputTokens) +
        toNumber(item.totalOutputTokens) +
        toNumber(item.totalCacheReadTokens) +
        toNumber(item.totalCacheWrite5mTokens) +
        toNumber(item.totalCacheWrite1hTokens),
      current: Boolean(currentModel && currentModel.model === id),
      configured: hasLimit,
      known: true,
      source: manualQuotas[id] !== undefined ? "manual" : autoQuotas[id] !== undefined ? "auto" : "default",
    });
  }

  const configured = rows.filter((row) => row.configured);
  const unconfigured = rows.filter((row) => !row.configured);
  return {
    ok: true,
    rows,
    configured,
    unconfigured,
    current: rows.find((row) => row.current) ?? null,
    totalUsed: rows.reduce((sum, row) => sum + row.used, 0),
  };
}

/**
 * Go exposes one shared monthly allowance (`month.limit`) and each model's
 * current list-price cap. Accounts that subscribed before a cap changed keep
 * the old cap, so the documented default can be wrong. When one model dominates
 * the period's usage, infer its real cap from the official pool:
 *
 *   planUsed ≈ listUsed / modelCap * poolLimit
 *   modelCap ≈ listUsed * poolLimit / planUsed
 *
 * Snap the estimate to a quota OpenCode actually offered. A manual override
 * (`source: "manual"`) always wins and is never recalibrated.
 */
export function calibrateGoModels(models, status, options = {}) {
  const month = status?.month ?? null;
  const rows = Array.isArray(models?.rows) ? models.rows : [];
  if (!month || !(month.limit > 0) || !(month.used > 0) || rows.length === 0) {
    return { ...models, calibration: { applied: false, reason: "no-pool" } };
  }
  if (options.autoCalibrate === false) {
    return { ...models, calibration: { applied: false, reason: "disabled" } };
  }

  const totalListCost = rows.reduce((sum, row) => sum + Math.max(0, Number(row.used) || 0), 0);
  if (!(totalListCost > 0)) {
    return { ...models, calibration: { applied: false, reason: "no-usage" } };
  }

  let dominant = null;
  for (const row of rows) {
    if (row.source === "manual") continue;
    if (!(row.used > 0)) continue;
    if (dominant === null || row.used > dominant.used) dominant = row;
  }
  if (dominant === null) {
    return { ...models, calibration: { applied: false, reason: "manual-only" } };
  }
  const share = dominant.used / totalListCost;
  const periodCost = Number(options.periodCost);
  const periodScale = Number.isFinite(periodCost) && periodCost > 0 ? periodCost / totalListCost : 1;
  const dominantPeriodUsed = dominant.used * periodScale;
  const rawEstimate = (dominantPeriodUsed * month.limit) / month.used;

  if (share < 0.7) {
    return {
      ...models,
      calibration: {
        applied: false,
        reason: "usage-spread",
        share,
        rawEstimate,
      },
    };
  }

  const candidates = [...new Set(
    [
      ...GO_QUOTA_CANDIDATES,
      ...rows.map((row) => Number(row.limit)).filter((value) => Number.isFinite(value) && value > 0),
      Number(DEFAULT_GO_MODEL_LIMITS[dominant.id]),
      Number(dominant.limit),
    ].filter((value) => Number.isFinite(value) && value > 0),
  )].sort((a, b) => a - b);

  const otherExpected = rows
    .filter((row) => row !== dominant && row.limit > 0 && row.used > 0)
    .reduce((sum, row) => sum + (row.used * periodScale * month.limit) / row.limit, 0);

  let best = null;
  for (const candidate of candidates) {
    const expected = (dominantPeriodUsed * month.limit) / candidate + otherExpected;
    const error = Math.abs(expected - month.used);
    const distance = Math.abs(candidate - (Number(dominant.limit) || candidate));
    if (
      best === null ||
      error < best.error - 1e-9 ||
      (Math.abs(error - best.error) < 1e-9 && distance < best.distance)
    ) {
      best = { candidate, expected, error, distance };
    }
  }
  if (best === null) {
    return { ...models, calibration: { applied: false, reason: "no-candidate", rawEstimate } };
  }

  const errorRatio = best.error / month.used;
  const confidence = errorRatio < 0.06 ? "high" : errorRatio < 0.15 ? "medium" : "low";
  if (confidence === "low") {
    return {
      ...models,
      calibration: {
        applied: false,
        reason: "low-confidence",
        share,
        rawEstimate,
        candidate: best.candidate,
        errorRatio,
      },
    };
  }

  const calibrated = {
    ...dominant,
    limit: best.candidate,
    remaining: Math.max(0, best.candidate - dominant.used),
    over: dominant.used > best.candidate,
    percent: Math.min(100, Math.max(0, (dominant.used / best.candidate) * 100)),
    source: "auto",
    calibrated: true,
    calibration: {
      rawEstimate,
      candidate: best.candidate,
      expectedPlan: best.expected,
      error: best.error,
      errorRatio,
      confidence,
      share,
      periodScale,
    },
  };
  const calibratedRows = rows.map((row) => (row === dominant ? calibrated : row));
  return {
    ...models,
    rows: calibratedRows,
    configured: calibratedRows.filter((row) => row.configured),
    unconfigured: calibratedRows.filter((row) => !row.configured),
    current: calibratedRows.find((row) => row.current) ?? null,
    totalUsed: calibratedRows.reduce((sum, row) => sum + row.used, 0),
    calibration: {
      applied: true,
      model: dominant.id,
      rawEstimate,
      candidate: best.candidate,
      expectedPlan: best.expected,
      error: best.error,
      errorRatio,
      confidence,
      share,
      periodScale,
    },
  };
}

function isoFromEpoch(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  const ms = n > 1e12 ? n : n * 1000;
  return new Date(ms).toISOString();
}

/** 智谱账户余额：availableBalance 优先，退回 balance；0 是有效值。 */
export function shapeGlmBalance(payload) {
  const body = payload && typeof payload === "object" ? payload : {};
  if (body.success === false || (body.code !== undefined && toNumber(body.code) !== 200)) {
    throw new Error(body.msg ? String(body.msg) : "GLM 余额查询失败");
  }
  const data = body.data && typeof body.data === "object" ? body.data : body;
  const available = toNumber(data.availableBalance ?? data.balance);
  return {
    ok: true,
    currency: "CNY",
    available,
    balance: toNumber(data.balance),
    recharge: toNumber(data.rechargeAmount),
    gift: toNumber(data.giveAmount),
    spent: toNumber(data.totalSpendAmount),
    frozen: toNumber(data.frozenBalance),
    today: data.todaySpendAmount === null || data.todaySpendAmount === undefined ? null : toNumber(data.todaySpendAmount),
    isAvailable: available > 0,
  };
}

/**
 * 智谱 Coding Plan 窗口。没有订阅时上游返回 success:false / code 500，
 * 这不是错误，只是 hasPlan:false。
 */
export function shapeGlmQuota(payload) {
  const body = payload && typeof payload === "object" ? payload : {};
  if (body.success === false || (body.code !== undefined && toNumber(body.code) !== 200)) {
    return {
      ok: false,
      hasPlan: false,
      windows: [],
      error: body.msg ? String(body.msg) : "未开通 Coding Plan",
    };
  }
  const data = body.data && typeof body.data === "object" ? body.data : {};
  const limits = Array.isArray(data.limits) ? data.limits : [];
  const windows = [];
  let search = null;
  for (const limit of limits) {
    if (!limit || typeof limit !== "object") continue;
    const type = String(limit.type ?? "");
    if (type === "TIME_LIMIT") {
      const used = toNumber(limit.currentValue);
      const total = toNumber(limit.usage);
      search = {
        used,
        limit: total,
        remaining: limit.remaining !== undefined ? toNumber(limit.remaining) : Math.max(0, total - used),
        percent: limit.percentage !== undefined ? toNumber(limit.percentage) : total > 0 ? (used / total) * 100 : 0,
        resetAt: isoFromEpoch(limit.nextResetTime),
      };
      continue;
    }
    if (type !== "TOKENS_LIMIT" && type !== "CREDIT_LIMIT") continue;
    const unit = toNumber(limit.unit);
    const number = toNumber(limit.number);
    const used = toNumber(limit.currentValue);
    const total = toNumber(limit.usage);
    const percent = limit.percentage !== undefined ? toNumber(limit.percentage) : total > 0 ? (used / total) * 100 : 0;
    windows.push({
      label: unit === 3 ? `${number > 0 ? number : 5} 小时窗口` : unit === 6 ? "本周窗口" : "额度窗口",
      used,
      limit: total,
      remaining: limit.remaining !== undefined ? toNumber(limit.remaining) : Math.max(0, total - used),
      percent: Math.min(100, Math.max(0, percent)),
      resetAt: isoFromEpoch(limit.nextResetTime),
    });
  }
  windows.sort((a, b) => {
    const rank = (label) => (label.includes("小时") ? 0 : label.includes("本周") ? 1 : 2);
    return rank(a.label) - rank(b.label);
  });
  return {
    ok: true,
    hasPlan: windows.length > 0,
    planName: data.planName ? String(data.planName) : null,
    windows,
    search,
  };
}

/** 小米 MiMo 余额：balance_infos[0]，金额都是字符串。 */
export function shapeMimoBalance(payload) {
  const body = payload && typeof payload === "object" ? payload : {};
  const info = Array.isArray(body.balance_infos) ? body.balance_infos[0] : null;
  if (!info || typeof info !== "object") throw new Error("MiMo 余额响应缺少 balance_infos");
  return {
    ok: true,
    isAvailable: body.is_available === true,
    currency: info.currency ? String(info.currency) : "CNY",
    cash: toNumber(info.cash_balance),
    gift: toNumber(info.gift_balance),
    frozen: toNumber(info.frozen_balance),
    creditLimit: toNumber(info.credit_limit),
    creditAvailable: toNumber(info.credit_available),
    total: toNumber(info.total_available),
  };
}

/** 小米 MiMo Token Plan：credits 套餐与周期。 */
export function shapeMimoPlan(payload) {
  const body = payload && typeof payload === "object" ? payload : {};
  const quota = body.quota && typeof body.quota === "object" ? body.quota : null;
  if (!quota) throw new Error("MiMo Token Plan 响应缺少 quota");
  const total = toNumber(quota.total_credits);
  const used = toNumber(quota.used_credits);
  const remaining = quota.remaining_credits !== undefined ? toNumber(quota.remaining_credits) : Math.max(0, total - used);
  const period = body.period && typeof body.period === "object" ? body.period : {};
  return {
    ok: true,
    planCode: body.plan_code ? String(body.plan_code) : null,
    startAt: period.start_at ? String(period.start_at) : null,
    endAt: period.end_at ? String(period.end_at) : null,
    total,
    used,
    remaining,
    percent: total > 0 ? Math.min(100, Math.max(0, (used / total) * 100)) : 0,
    autoRenew: body.auto_renew === true,
  };
}

/** 小米 MiMo 日用量：按币种汇总金额，并累计 tokens / 请求数。 */
export function shapeMimoUsage(payload) {
  const body = payload && typeof payload === "object" ? payload : {};
  const rows = Array.isArray(body.data) ? body.data : [];
  const byCurrency = {};
  const dailyMap = new Map();
  let tokens = 0;
  let requests = 0;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const currency = row.currency ? String(row.currency) : "CNY";
    const cost = toNumber(row.consumed_amount);
    const rowTokens = toNumber(row.total_tokens);
    const rowRequests = toNumber(row.request_count);
    byCurrency[currency] = (byCurrency[currency] ?? 0) + cost;
    tokens += rowTokens;
    requests += rowRequests;
    const date = row.date ? String(row.date) : "";
    if (date !== "") {
      const day = dailyMap.get(date) ?? { date, cost: 0, costByCurrency: {}, tokens: 0, requests: 0 };
      day.cost += cost;
      day.costByCurrency[currency] = (day.costByCurrency[currency] ?? 0) + cost;
      day.tokens += rowTokens;
      day.requests += rowRequests;
      dailyMap.set(date, day);
    }
  }
  const currency = Object.keys(byCurrency)[0] ?? "CNY";
  return {
    ok: true,
    currency,
    cost: byCurrency[currency] ?? 0,
    costByCurrency: byCurrency,
    tokens,
    requests,
    rows: rows.length,
    daily: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/**
 * GLM 官方 API 只返回累计消费，没有按日用量；这里把本地采样得到的
 * 每日累计消费差分成日柱。第一天用 firstSpent 做基线，之后按天差。
 */
export function shapeGlmHistory(history, range) {
  const days = Math.max(1, Math.min(180, Number(range?.days) || 7));
  const start = Number(range?.start) || 0;
  const tz = Number(range?.tzSec) || 0;
  const map = history?.days && typeof history.days === "object" ? history.days : {};
  const daily = [];
  let previousSpent = null;
  for (let index = 0; index < days; index += 1) {
    const date = dateKeyFromSec(start + index * 86400, tz);
    const stored = map[date];
    const spentValue = stored && typeof stored === "object" ? stored.spent : stored;
    const firstValue = stored && typeof stored === "object" ? stored.firstSpent : undefined;
    const spent = Number.isFinite(Number(spentValue)) ? Number(spentValue) : null;
    const baseline = previousSpent !== null
      ? previousSpent
      : Number.isFinite(Number(firstValue))
        ? Number(firstValue)
        : null;
    let cost = 0;
    if (spent !== null && baseline !== null && baseline !== undefined) cost = Math.max(0, spent - baseline);
    if (spent !== null) previousSpent = spent;
    daily.push({
      date,
      cost,
      costByCurrency: { CNY: cost },
      tokens: 0,
      requests: 0,
    });
  }
  const total = daily.reduce((sum, row) => sum + row.cost, 0);
  return {
    ok: true,
    currency: "CNY",
    days,
    daily,
    cost: total,
    costByCurrency: { CNY: total },
    tokens: 0,
    requests: 0,
    sampling: true,
  };
}

export function computeBadge(overview) {
  const ds = overview?.deepseek ?? {};
  const go = overview?.go ?? {};
  const balanceInfo = ds?.balance?.primary ?? null;
  const summaryWallet = ds?.summary?.normal?.[0] ?? null;
  const hasDeepSeek = ds?.balance?.ok === true || summaryWallet !== null;
  const deepseekBalance = balanceInfo ? balanceInfo.total : summaryWallet ? summaryWallet.balance : null;
  const deepseekCurrency = balanceInfo?.currency ?? summaryWallet?.currency ?? "CNY";
  const deepseekAvailable = ds?.balance?.ok === true ? ds.balance.isAvailable : deepseekBalance !== null && deepseekBalance > 0;
  const deepseekCritical =
    (ds?.balance?.ok === true || summaryWallet !== null) &&
    (!deepseekAvailable || (deepseekBalance !== null && deepseekBalance <= 0));
  const glm = overview?.other?.glm ?? {};
  const mimo = overview?.other?.mimo ?? {};
  const glmConfigured = glm?.configured === true;
  const mimoConfigured = mimo?.configured === true;
  const glmBalance = glm?.balance?.ok === true ? Number(glm.balance.available) : null;
  const mimoBalance = mimo?.balance?.ok === true ? Number(mimo.balance.total) : null;
  const glmCritical = glmConfigured && (glmBalance === null || glmBalance <= 0);
  const mimoCritical = mimoConfigured && (mimoBalance === null || mimoBalance <= 0);

  const rawGoAccounts = Array.isArray(go.accounts) ? go.accounts : null;
  let goProduct = null;
  let goProductLabel = null;
  let hasGo = false;
  let goPercent = null;
  let goRemaining = null;
  let goLimit = null;
  let goError = null;
  let goCritical = false;
  let goWarn = false;
  let goAccounts;
  let goPool;

  if (rawGoAccounts !== null) {
    goPool = summarizeGoPool(rawGoAccounts);
    goAccounts = rawGoAccounts.map((account, index) => {
      const status = account?.status ?? {};
      const ok = status.ok === true;
      return {
        id: typeof account?.id === "string" && account.id !== "" ? account.id : `account-${index}`,
        name: typeof account?.name === "string" && account.name.trim() !== "" ? account.name : `账号 ${index + 1}`,
        enabled: account?.enabled !== false,
        ...(account?.duplicate === true ? { duplicate: true } : {}),
        ok,
        ...(ok
          ? {
              meters: Object.fromEntries(
                GO_USAGE_WINDOWS.flatMap((key) => {
                  const meter = status.meters?.[key];
                  return meter ? [[key, { percent: Number(meter.percent), status: meter.status }]] : [];
                }),
              ),
            }
          : { error: typeof status.error === "string" ? status.error : "Go 额度读取失败" }),
      };
    });
    const primaryReading = rawGoAccounts.find(
      (account) => account?.enabled !== false && account?.duplicate !== true && account?.status?.ok === true,
    );
    const anyReading = rawGoAccounts.find((account) => account?.enabled !== false && account?.status?.ok === true);
    const sourceReading = primaryReading ?? anyReading;
    hasGo = anyReading !== undefined;
    goProduct = sourceReading?.status?.product ?? rawGoAccounts[0]?.status?.product ?? null;
    goProductLabel = sourceReading?.status?.productLabel ?? rawGoAccounts[0]?.status?.productLabel ?? "OpenCode Go";
    if (goPool.averages) {
      goPercent =
        goPool.total === 1 && primaryReading?.status?.meters?.monthly
          ? Number(primaryReading.status.meters.monthly.percent)
          : goPool.averages.monthly;
    } else if (rawGoAccounts.length === 1 && anyReading?.status?.meters?.monthly) {
      goPercent = Number(anyReading.status.meters.monthly.percent);
    }
    goError = hasGo
      ? null
      : (goAccounts.find((account) => account.enabled !== false && !account.ok)?.error ??
        goAccounts.find((account) => !account.ok)?.error ??
        go.status?.error ??
        "Go 额度读取失败");
    goCritical = goPool.limited || (goPool.maxPercent !== null && goPool.maxPercent >= 90);
    goWarn =
      (goPool.maxPercent !== null && goPool.maxPercent >= 70) || (goPool.total > 0 && !goPool.complete);
  } else {
    const goMonth = go?.status?.month ?? null;
    hasGo = go?.status?.ok === true;
    goProduct = go?.status?.product ?? null;
    goProductLabel = go?.status?.productLabel ?? null;
    goPercent = goMonth ? goMonth.percent : null;
    goRemaining = goMonth ? goMonth.remaining : null;
    goLimit = goMonth?.limit ?? null;
    goError = go?.status?.error ?? (go?.status?.ok === false ? "Go 额度读取失败" : null);
    goCritical = goPercent !== null && goPercent >= 90;
    goWarn = goPercent !== null && goPercent >= 70;
  }

  return {
    deepseek: {
      configured: hasDeepSeek,
      ok: ds?.balance?.ok === true,
      currency: deepseekCurrency,
      balance: deepseekBalance,
      available: deepseekAvailable,
      error: ds?.balance?.error ?? (ds?.balance?.ok === false ? "余额读取失败" : null),
    },
    go: {
      configured: hasGo,
      ok: hasGo,
      product: goProduct,
      productLabel: goProductLabel,
      percent: goPercent,
      remaining: goRemaining,
      limit: goLimit,
      error: goError,
      ...(rawGoAccounts !== null ? { accounts: goAccounts, pool: goPool } : {}),
    },
    glm: {
      configured: glmConfigured,
      ok: glm?.balance?.ok === true,
      currency: "CNY",
      balance: glmBalance,
      available: glmBalance !== null && glmBalance > 0,
      error: glm?.balance?.error ?? null,
    },
    mimo: {
      configured: mimoConfigured,
      ok: mimo?.balance?.ok === true,
      currency: mimo?.balance?.currency ?? "CNY",
      balance: mimoBalance,
      available: mimoBalance !== null && mimoBalance > 0,
      error: mimo?.balance?.error ?? null,
    },
    critical: deepseekCritical || goCritical || glmCritical || mimoCritical,
    warn: goWarn,
    deepseekCritical,
    goCritical,
    goWarn,
    glmCritical,
    mimoCritical,
  };
}

export function safeErrorMessage(error) {
  if (error === null || error === undefined) return "";
  if (typeof error === "string") return error;
  const message = typeof error.message === "string" ? error.message : String(error);
  return message.replace(/\s+/g, " ").trim().slice(0, 240);
}
