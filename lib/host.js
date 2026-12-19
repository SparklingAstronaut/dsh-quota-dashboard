/**
 * dsh-quota-dashboard — Host half.
 *
 * Reads the DeepSeek API balance and official Platform usage (through the
 * already-signed-in DeepSeek account session), plus the OpenCode Go allowance
 * and per-model Console usage. Everything secret stays here: the browser only
 * receives the shaped numbers and status flags.
 */

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  BUILD,
  DEFAULT_GO_MODEL_LIMITS,
  GO_FOCUS_MODELS,
  calibrateGoModels,
  clampTz,
  computeBadge,
  dateKeyFromSec,
  microToDollars,
  resolveRange,
  safeErrorMessage,
  shapeDeepSeekBalance,
  shapeDeepSeekUsage,
  shapeGlmBalance,
  shapeGlmHistory,
  shapeGlmQuota,
  shapeGoModels,
  shapeGoStatus,
  shapeGoUsage,
  shapeMimoBalance,
  shapeMimoPlan,
  shapeMimoUsage,
  shapePlatformSummary,
  summarizeGoPool,
} from "./data.js";

export const name = "quota-dashboard";
export const inject = ["webServer"];

const ROUTE = "/dsh-quota-dashboard";
const MAX_BODY = 64 * 1024;
const DEFAULT_CONFIG = {
  refreshMinutes: 5,
  fabMode: "both",
  deepseekBaseUrl: "https://api.deepseek.com",
  deepseekUsage: true,
  goUsage: true,
  autoCalibrate: true,
  modelQuotas: {},
};
const REFRESH_CHOICES = new Set([1, 5, 15, 30, 60]);
const FAB_MODES = new Set(["both", "deepseek", "go"]);
const BLOCKED_HEADERS = new Set(["host", "content-length", "connection", "transfer-encoding"]);
const GO_ACCOUNT_REF_PREFIX = "DSH_QUOTA_GO_ACCOUNT_";
const GO_ACCOUNT_ID_PATTERN = /^[a-f0-9]{32}$/;
const GO_MAX_ACCOUNTS = 20;

class QuotaError extends Error {
  constructor(message, code = "error", status = 0) {
    super(message);
    this.name = "QuotaError";
    this.code = code;
    this.status = status;
  }
}

class HttpError extends QuotaError {
  constructor(status, detail, payload) {
    super(httpMessage(status, detail), "http", status);
    this.name = "HttpError";
    this.detail = detail;
    this.payload = payload;
  }
}

class AccountActionError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "AccountActionError";
    this.status = status;
  }
}

function httpMessage(status, detail) {
  if (status === 401) return "认证失败（HTTP 401）";
  if (status === 403) return "无权访问（HTTP 403）";
  if (status === 404) return "接口不存在（HTTP 404）";
  if (status === 429) return "请求过于频繁（HTTP 429）";
  if (status >= 500) return `上游服务错误（HTTP ${status}）`;
  const extra = typeof detail === "string" && detail.trim() !== "" ? `：${detail.trim().slice(0, 120)}` : "";
  return `请求失败（HTTP ${status}）${extra}`;
}

function detailFrom(payload, text) {
  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.detail) && payload.detail.length > 0) {
      const first = payload.detail[0];
      if (typeof first === "string") return first;
      if (first && typeof first === "object") {
        const loc = Array.isArray(first.loc) ? first.loc.join(".") : "";
        return [loc, first.msg].filter(Boolean).join(" ");
      }
    }
    if (typeof payload.detail === "string") return payload.detail;
    if (typeof payload.error === "string") return payload.error;
    if (payload.error && typeof payload.error.message === "string") return payload.error.message;
    if (typeof payload.msg === "string") return payload.msg;
    if (typeof payload.message === "string") return payload.message;
  }
  return typeof text === "string" ? text.slice(0, 160) : "";
}

function homeDir() {
  return process.env.DSH_HOME && process.env.DSH_HOME.trim() !== ""
    ? process.env.DSH_HOME
    : path.join(os.homedir(), ".dsh");
}

function dataDir() {
  return path.join(homeDir(), "quota-dashboard");
}

function ensureDir(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    /* state degrades to defaults */
  }
}

function normalizeAutoQuotas(input) {
  const result = {};
  if (!input || typeof input !== "object") return result;
  for (const [id, value] of Object.entries(input)) {
    if (typeof id !== "string" || id.length === 0 || id.length > 100) continue;
    const limit = Number(value?.limit ?? value);
    if (!Number.isFinite(limit) || limit <= 0 || limit > 10_000) continue;
    result[id] = {
      limit,
      calibratedAt: Number(value?.calibratedAt) || 0,
      periodStart: typeof value?.periodStart === "string" ? value.periodStart : null,
    };
  }
  return result;
}

function normalizeGoAccounts(input) {
  const list = Array.isArray(input) ? input : [];
  const accounts = [];
  const ids = new Set();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    if (typeof item.id !== "string" || !GO_ACCOUNT_ID_PATTERN.test(item.id) || ids.has(item.id)) continue;
    if (typeof item.name !== "string" || item.name.trim() === "" || item.name.length > 80) continue;
    if (item.enabled !== undefined && typeof item.enabled !== "boolean") continue;
    ids.add(item.id);
    accounts.push({ id: item.id, name: item.name.trim(), enabled: item.enabled !== false });
    if (accounts.length >= GO_MAX_ACCOUNTS) break;
  }
  return accounts;
}

function loadState(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return {
      config: normalizeConfig(parsed?.config),
      autoQuotas: normalizeAutoQuotas(parsed?.autoQuotas),
      goAccounts: normalizeGoAccounts(parsed?.goAccounts),
    };
  } catch {
    return { config: normalizeConfig(undefined), autoQuotas: {}, goAccounts: [] };
  }
}

function saveState(file, runtime) {
  const tmp = file + ".tmp";
  try {
    ensureDir(path.dirname(file));
    fs.writeFileSync(
      tmp,
      JSON.stringify(
        {
          version: 1,
          config: runtime.config,
          autoQuotas: runtime.autoQuotas,
          goAccounts: runtime.goAccounts ?? [],
        },
        null,
        2,
      ),
      "utf8",
    );
    fs.renameSync(tmp, file);
    return true;
  } catch {
    try {
      fs.rmSync(tmp, { force: true });
    } catch {
      /* best effort cleanup */
    }
    /* running with an in-memory config is better than failing the panel */
    return false;
  }
}

function loadGlmHistory(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    if (parsed && typeof parsed === "object" && parsed.days && typeof parsed.days === "object") {
      return { version: 1, days: parsed.days };
    }
  } catch {
    /* first run */
  }
  return { version: 1, days: {} };
}

function saveGlmHistory(file, history) {
  try {
    ensureDir(path.dirname(file));
    const tmp = file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(history, null, 2), "utf8");
    fs.renameSync(tmp, file);
  } catch {
    /* history is an enhancement, never fail the panel over it */
  }
}

function recordGlmSpend(runtime, spent, tzSec) {
  if (!Number.isFinite(spent)) return;
  const date = dateKeyFromSec(Math.floor(Date.now() / 1000), tzSec);
  const days = runtime.glmHistory.days;
  const existing = days[date];
  if (existing && typeof existing === "object") {
    existing.spent = spent;
  } else {
    days[date] = { spent, firstSpent: spent, firstAt: Date.now() };
  }
  const keys = Object.keys(days).sort();
  for (const key of keys.slice(0, Math.max(0, keys.length - 180))) delete days[key];
  saveGlmHistory(runtime.glmHistoryFile, runtime.glmHistory);
}

function normalizeConfig(input) {
  const c = input && typeof input === "object" ? input : {};
  const refresh = Number(c.refreshMinutes);
  const modelQuotas = {};
  if (c.modelQuotas && typeof c.modelQuotas === "object") {
    for (const [id, value] of Object.entries(c.modelQuotas)) {
      if (typeof id !== "string" || id.length === 0 || id.length > 100) continue;
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0 && n <= 10_000) modelQuotas[id] = n;
    }
  }
  const base =
    typeof c.deepseekBaseUrl === "string" && /^https?:\/\/[^\s]+$/i.test(c.deepseekBaseUrl.trim())
      ? c.deepseekBaseUrl.trim().replace(/\/+$/, "")
      : DEFAULT_CONFIG.deepseekBaseUrl;
  return {
    refreshMinutes: REFRESH_CHOICES.has(refresh) ? refresh : DEFAULT_CONFIG.refreshMinutes,
    fabMode: FAB_MODES.has(c.fabMode) ? c.fabMode : DEFAULT_CONFIG.fabMode,
    deepseekBaseUrl: base,
    deepseekUsage: c.deepseekUsage !== false,
    goUsage: c.goUsage !== false,
    autoCalibrate: c.autoCalibrate !== false,
    modelQuotas,
  };
}

function publicConfig(config, autoQuotas = {}) {
  return {
    refreshMinutes: config.refreshMinutes,
    fabMode: config.fabMode,
    deepseekBaseUrl: config.deepseekBaseUrl,
    deepseekUsage: config.deepseekUsage,
    goUsage: config.goUsage,
    autoCalibrate: config.autoCalibrate !== false,
    modelQuotas: { ...DEFAULT_GO_MODEL_LIMITS, ...config.modelQuotas },
    modelQuotaOverrides: { ...config.modelQuotas },
    autoQuotas,
    focusModels: [...GO_FOCUS_MODELS],
  };
}

function getService(ctx, serviceName) {
  try {
    if (ctx && typeof ctx.get === "function") {
      const value = ctx.get(serviceName);
      if (value !== undefined && value !== null) return value;
    }
  } catch {
    /* service may not be mounted */
  }
  try {
    return ctx?.[serviceName] ?? null;
  } catch {
    return null;
  }
}

async function resolveCredential(runtime, ref) {
  const credentials = getService(runtime.ctx, "credentials");
  if (credentials && typeof credentials.resolve === "function") {
    try {
      const hit = await credentials.resolve(ref);
      if (typeof hit === "string" && hit.trim() !== "") return { value: hit.trim(), source: "store" };
      if (hit && typeof hit.value === "string" && hit.value.trim() !== "") {
        return { value: hit.value.trim(), source: hit.source ?? "store" };
      }
    } catch {
      /* fall through to the process environment */
    }
  }
  const env = process.env[ref];
  if (typeof env === "string" && env.trim() !== "") return { value: env.trim(), source: "env" };
  return null;
}

async function credentialConfigured(runtime, ref) {
  const hit = await resolveCredential(runtime, ref);
  return hit !== null;
}

async function firstCredential(runtime, refs) {
  for (const ref of refs) {
    const hit = await resolveCredential(runtime, ref).catch(() => null);
    if (hit) return { ...hit, ref };
  }
  return null;
}

async function platformSession(runtime) {
  const account = getService(runtime.ctx, "deepseekAccount");
  if (!account || typeof account.getPlatformSession !== "function") return null;
  try {
    const session = await account.getPlatformSession();
    if (!session || typeof session.token !== "string" || typeof session.origin !== "string") return null;
    return session;
  } catch {
    return null;
  }
}

function currentModel(runtime) {
  const fallback = () => {
    const service = getService(runtime.ctx, "agentDefaultModel");
    if (!service || typeof service.currentSelection !== "function") return null;
    try {
      const selection = service.currentSelection();
      if (!selection || typeof selection.model !== "string") return null;
      return {
        provider: typeof selection.provider === "string" ? selection.provider : null,
        model: selection.model,
        reasoningEffort: selection.reasoningEffort ?? null,
        source: "default",
      };
    } catch {
      return null;
    }
  };

  const agents = getService(runtime.ctx, "agents");
  if (agents && typeof agents.list === "function") {
    let list = [];
    try {
      const value = agents.list();
      list = Array.isArray(value) ? value : value && typeof value[Symbol.iterator] === "function" ? [...value] : [];
    } catch {
      list = [];
    }
    let best = null;
    for (const agent of list) {
      let selection = null;
      try {
        selection = agent?.model?.current?.() ?? null;
      } catch {
        selection = null;
      }
      if (!selection || typeof selection.model !== "string") continue;
      const status = typeof agent.status === "string" ? agent.status : "";
      const header = agent?.session?.header ?? {};
      const stamp = Number(header.updatedAt ?? header.createdAt ?? 0) || 0;
      const score = (status === "running" ? 2 : status === "idle" ? 1 : 0) * 1e15 + stamp;
      if (best === null || score > best.score) {
        best = {
          score,
          provider: typeof selection.provider === "string" ? selection.provider : null,
          model: selection.model,
          reasoningEffort: selection.reasoningEffort ?? null,
          source: "agent",
        };
      }
    }
    if (best !== null) {
      return {
        provider: best.provider,
        model: best.model,
        reasoningEffort: best.reasoningEffort,
        source: best.source,
      };
    }
  }

  return fallback();
}

function modelLabel(model) {
  return model ?? null;
}

function sameOrigin(request) {
  const origin = request.headers.origin;
  if (typeof origin !== "string" || origin === "") return true;
  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

function sendJson(response, status, body) {
  try {
    response.statusCode = status;
    response.setHeader("content-type", "application/json; charset=utf-8");
    response.setHeader("cache-control", "no-store");
    response.end(JSON.stringify(body));
  } catch {
    /* client went away */
  }
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new QuotaError("请求体过大", "body"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new QuotaError("请求体不是 JSON", "body"));
      }
    });
    request.on("error", reject);
  });
}

function safeHeaders(input) {
  const output = {};
  if (!input || typeof input !== "object") return output;
  for (const [key, value] of Object.entries(input)) {
    if (typeof value !== "string") continue;
    if (BLOCKED_HEADERS.has(key.toLowerCase())) continue;
    output[key] = value;
  }
  return output;
}

async function fetchJson(url, options = {}) {
  const timeoutMs = options.timeoutMs ?? 20_000;
  const maxBytes = options.maxBytes ?? 8 * 1024 * 1024;
  const headers = {
    accept: "application/json",
    "user-agent": `dsh-quota-dashboard/${BUILD}`,
    ...safeHeaders(options.headers),
  };
  const response = await fetch(url, {
    method: "GET",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  if (Buffer.byteLength(text, "utf8") > maxBytes) throw new QuotaError("响应体过大", "protocol");
  let payload = null;
  try {
    payload = text === "" ? null : JSON.parse(text);
  } catch {
    payload = null;
  }
  if (!response.ok) throw new HttpError(response.status, detailFrom(payload, text), payload);
  if (payload === null) throw new QuotaError("响应不是 JSON", "protocol");
  return payload;
}

function errorView(error, serviceName) {
  if (error instanceof HttpError) {
    if (error.status === 401 && serviceName === "deepseek") {
      return { ok: false, code: "auth", status: 401, error: "DeepSeek 认证失败，请检查 API Key 或重新登录账号" };
    }
    if (error.status === 401 && serviceName === "opencode") {
      return { ok: false, code: "auth", status: 401, error: "OpenCode 认证失败，请检查 API Key" };
    }
    if (error.status === 401 && serviceName === "glm") {
      return { ok: false, code: "auth", status: 401, error: "GLM 认证失败，请检查 ZAI_API_KEY" };
    }
    if (error.status === 401 && serviceName === "mimo") {
      return { ok: false, code: "auth", status: 401, error: "MiMo 认证失败，请检查 XIAOMI_API_KEY" };
    }
    if (error.status === 403 && serviceName === "opencode") {
      return { ok: false, code: "forbidden", status: 403, error: "该 Key 没有 OpenCode Go 订阅或无权读取" };
    }
    return { ok: false, code: "http", status: error.status, error: error.message };
  }
  if (error instanceof QuotaError) {
    return { ok: false, code: error.code, error: error.message };
  }
  if (error?.name === "TimeoutError" || error?.name === "AbortError") {
    return { ok: false, code: "timeout", error: "请求超时，请稍后重试" };
  }
  return { ok: false, code: "error", error: safeErrorMessage(error) || "未知错误" };
}

async function settle(promise) {
  try {
    return { ok: true, value: await promise };
  } catch (error) {
    return { ok: false, error };
  }
}

function cached(runtime, key, ttlMs, force, loader) {
  const now = Date.now();
  const hit = runtime.cache.get(key);
  if (!force && hit && now - hit.at < ttlMs) return hit.value;
  if (!force && runtime.inflight.has(key)) return runtime.inflight.get(key);
  const promise = Promise.resolve()
    .then(loader)
    .then((value) => {
      runtime.cache.set(key, { at: Date.now(), value });
      return value;
    })
    .finally(() => {
      runtime.inflight.delete(key);
    });
  runtime.inflight.set(key, promise);
  return promise;
}

function unwrapBiz(payload, endpoint) {
  const data = payload?.data;
  if (!data || typeof data !== "object") throw new QuotaError(`${endpoint} 响应格式异常`, "protocol");
  if (data.biz_code !== 0) {
    const message = String(data.biz_msg ?? "");
    if (message === "INVALID_PARAM") {
      throw new QuotaError("用量查询参数无效（INVALID_PARAM）", "invalid-param");
    }
    if (message.includes("AUTH") || message.includes("TOKEN") || message.includes("DENIED")) {
      throw new QuotaError("DeepSeek 账号登录态失效，请重新登录", "auth");
    }
    throw new QuotaError(message === "" ? `平台错误 ${data.biz_code}` : `平台错误：${message}`, "biz");
  }
  if (data.biz_data === null || data.biz_data === undefined) {
    throw new QuotaError("平台返回空数据", "protocol");
  }
  return data.biz_data;
}

function platformHeaders(session, tzSec) {
  return {
    ...safeHeaders(session.requestHeaders),
    "x-dsh-auth-token": session.token,
    "x-client-platform": "web",
    "x-client-version": BUILD,
    "x-client-locale": "zh_CN",
    "x-client-timezone-offset": String(clampTz(tzSec)),
  };
}

async function platformRequest(session, pathname, tzSec) {
  const url = new URL(pathname, session.origin).href;
  const payload = await fetchJson(url, {
    headers: platformHeaders(session, tzSec),
    timeoutMs: 20_000,
  });
  return unwrapBiz(payload, pathname.split("?")[0]);
}

async function fetchBalance(runtime, key) {
  const base = runtime.config.deepseekBaseUrl;
  const payload = await fetchJson(`${base}/user/balance`, {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 15_000,
  });
  return shapeDeepSeekBalance(payload);
}

async function fetchSummary(runtime, session, tzSec) {
  const payload = await platformRequest(session, "/api/v0/users/get_user_summary", tzSec);
  return shapePlatformSummary(payload);
}

async function fetchUsage(runtime, session, range) {
  const query = new URLSearchParams({
    start: String(range.start),
    end: String(range.end),
    tz: String(range.tzSec),
  });
  const amountPath = `/api/v0/usage/by_api_key/amount?${query.toString()}`;
  const costPath = `/api/v0/usage/by_api_key/cost?${query.toString()}`;
  const [amountR, costR] = await Promise.all([
    settle(platformRequest(session, amountPath, range.tzSec)),
    settle(platformRequest(session, costPath, range.tzSec)),
  ]);
  if (!amountR.ok && !costR.ok) {
    throw amountR.error instanceof QuotaError ? amountR.error : costR.error;
  }
  const warnings = [];
  if (!amountR.ok) warnings.push("Token 用量读取失败：" + (errorView(amountR.error, "deepseek").error ?? "未知错误"));
  if (!costR.ok) warnings.push("金额用量读取失败：" + (errorView(costR.error, "deepseek").error ?? "未知错误"));
  const shaped = shapeDeepSeekUsage(amountR.ok ? amountR.value : null, costR.ok ? costR.value : null, {
    tzSec: range.tzSec,
    start: range.start,
    end: range.end,
  });
  shaped.range = {
    start: range.start,
    end: range.end,
    days: range.days,
    from: range.from,
    to: range.to,
    label: range.label,
    key: range.key,
  };
  shaped.warnings = warnings;
  shaped.source = "platform";
  return shaped;
}

function syntheticBalanceFromSummary(summary) {
  const bonusByCurrency = {};
  for (const wallet of summary.bonus ?? []) bonusByCurrency[wallet.currency] = wallet.balance;
  const infos = (summary.normal ?? []).map((wallet) => {
    const granted = bonusByCurrency[wallet.currency] ?? 0;
    return {
      currency: wallet.currency,
      total: wallet.balance,
      granted,
      toppedUp: wallet.balance - granted,
      totalRaw: wallet.raw,
      grantedRaw: String(granted),
      toppedUpRaw: String(wallet.balance - granted),
    };
  });
  return {
    ok: true,
    isAvailable: infos.some((info) => info.total > 0),
    infos,
    primary: infos[0] ?? null,
    source: "platform",
  };
}

function normalizeBonus(deepseseek) {
  const byCurrency = {};
  const balance = deepseseek?.balance;
  if (balance?.ok && Array.isArray(balance.infos)) {
    for (const info of balance.infos) {
      if (info.granted > 0) byCurrency[info.currency] = (byCurrency[info.currency] ?? 0) + info.granted;
    }
  }
  if (Object.keys(byCurrency).length === 0 && deepseseek?.summary) {
    for (const wallet of deepseseek.summary.bonus ?? []) {
      if (wallet.balance > 0) byCurrency[wallet.currency] = (byCurrency[wallet.currency] ?? 0) + wallet.balance;
    }
  }
  return byCurrency;
}

async function loadDeepSeek(runtime, range, force, options = {}) {
  const [keyHit, session] = await Promise.all([
    resolveCredential(runtime, "DEEPSEEK_API_KEY").catch(() => null),
    platformSession(runtime),
  ]);

  const balanceTask = keyHit
    ? cached(runtime, "ds:balance", 60_000, force, () => fetchBalance(runtime, keyHit.value))
    : Promise.resolve(null);
  const summaryTask = session
    ? cached(runtime, "ds:summary", 300_000, force, () => fetchSummary(runtime, session, range.tzSec))
    : Promise.resolve(null);
  const usageTask =
    session && options.usage !== false && runtime.config.deepseekUsage
      ? cached(runtime, `ds:usage:${range.key}`, 180_000, force, () => fetchUsage(runtime, session, range))
      : Promise.resolve(null);

  const [balanceR, summaryR, usageR] = await Promise.all([
    settle(balanceTask),
    settle(summaryTask),
    settle(usageTask),
  ]);

  const summary = summaryR.ok ? summaryR.value : null;
  let balance = null;
  let apiBalanceError = null;
  if (balanceR.ok && balanceR.value) {
    balance = balanceR.value;
    balance.source = "api";
  } else {
    if (!balanceR.ok) apiBalanceError = errorView(balanceR.error, "deepseek");
    if (summary && (summary.normal ?? []).length > 0) {
      balance = syntheticBalanceFromSummary(summary);
      if (apiBalanceError) balance.warning = apiBalanceError.error;
    } else {
      balance = apiBalanceError ?? {
        ok: false,
        code: "missing-key",
        error: "未配置 DEEPSEEK_API_KEY，且没有可用的 DeepSeek 账号登录态",
      };
    }
  }

  let usage;
  if (!session) {
    usage = {
      ok: false,
      code: "no-account",
      error: "未登录 DeepSeek 账号，无法读取官网用量；API Key 余额仍可读取",
    };
  } else if (!runtime.config.deepseekUsage) {
    usage = { ok: false, code: "disabled", error: "官网用量已在设置中关闭" };
  } else if (usageR.ok && usageR.value) {
    usage = usageR.value;
  } else {
    usage = errorView(usageR.ok ? new QuotaError("用量读取失败", "protocol") : usageR.error, "deepseek");
  }

  const deepseek = {
    balance,
    summary,
    usage,
    bonusByCurrency: normalizeBonus({ balance, summary }),
    credentials: {
      apiKey: keyHit !== null,
      account: session !== null,
    },
    account: {
      loggedIn: session !== null,
      origin: session?.origin ?? "https://platform.deepseek.com",
      usageUrl: `${session?.origin ?? "https://platform.deepseek.com"}/usage`,
      userId: session?.userId ?? null,
    },
  };
  return deepseek;
}

async function fetchGoStatus(runtime, key) {
  const payload = await fetchJson("https://opencode.ai/inference/go/v1/usage", {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 15_000,
  });
  return shapeGoUsage(payload);
}

async function fetchGoUsage(runtime, key) {
  const url = "https://opencode.ai/console/api/usage/models?range=30d&pageSize=100";
  const payload = await fetchJson(url, {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 20_000,
  });
  return payload;
}

async function fetchGoActivity(runtime, key) {
  const payload = await fetchJson("https://opencode.ai/console/api/activity/go?range=mtd", {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 15_000,
  });
  let periodCost = 0;
  for (const row of Array.isArray(payload?.daily) ? payload.daily : []) {
    periodCost += microToDollars(row?.totalCostMicroCents);
  }
  return { ...payload, periodCost };
}

function goAccountRef(id) {
  return GO_ACCOUNT_REF_PREFIX + id.toUpperCase();
}

function publicManagedAccount(account) {
  return { id: account.id, name: account.name, enabled: account.enabled !== false };
}

function validGoAccountName(raw) {
  if (typeof raw !== "string") throw new AccountActionError("请填写账号名称");
  const name = raw.trim();
  if (name === "") throw new AccountActionError("账号名称不能为空");
  if (name.length > 80) throw new AccountActionError("账号名称不能超过 80 个字符");
  if (/[\u0000-\u001f\u007f]/.test(name)) throw new AccountActionError("账号名称不能包含控制字符");
  return name;
}

function validGoAccountKey(raw) {
  if (typeof raw !== "string") throw new AccountActionError("请填写 API Key");
  const key = raw.trim();
  if (key === "") throw new AccountActionError("API Key 不能为空");
  if (key.length > 4096) throw new AccountActionError("API Key 过长");
  if (!/^[\x21-\x7e]+$/.test(key)) {
    throw new AccountActionError("API Key 只能包含可见的 ASCII 字符，不能有空格或换行");
  }
  return key;
}

function requireCredentialStore(runtime, writable = false) {
  const service = getService(runtime.ctx, "credentials");
  if (!service || typeof service.resolve !== "function" || typeof service.describe !== "function") {
    throw new AccountActionError("当前 DSH 没有可用的凭据服务，无法管理 OpenCode Go 账号");
  }
  if (writable && (typeof service.set !== "function" || typeof service.unset !== "function")) {
    throw new AccountActionError("当前 DSH 的凭据存储不支持写入，无法保存 API Key");
  }
  return service;
}

async function ensureWritableCredential(service, ref) {
  let info;
  try {
    info = await service.describe(ref);
  } catch {
    throw new AccountActionError("无法检查 DSH 凭据存储，请稍后重试");
  }
  if (info?.writable === false) {
    throw new AccountActionError("DSH 凭据存储是只读的，无法保存 API Key");
  }
}

function findManagedGoAccount(runtime, id) {
  if (typeof id !== "string" || !GO_ACCOUNT_ID_PATTERN.test(id)) {
    throw new AccountActionError("账号不存在", 404);
  }
  const account = runtime.goAccounts.find((entry) => entry.id === id);
  if (!account) throw new AccountActionError("账号不存在", 404);
  return account;
}

function commitManagedGoAccounts(runtime, next, failureMessage) {
  const previous = runtime.goAccounts;
  runtime.goAccounts = next;
  if (!saveState(runtime.stateFile, runtime)) {
    runtime.goAccounts = previous;
    throw new AccountActionError(failureMessage);
  }
  runtime.cache.clear();
}

async function executeGoAccountAction(runtime, raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new AccountActionError("请求格式不正确");
  }
  switch (raw.action) {
    case "add": {
      const name = validGoAccountName(raw.name);
      const key = validGoAccountKey(raw.key);
      if (runtime.goAccounts.length >= GO_MAX_ACCOUNTS) {
        throw new AccountActionError(`最多只能添加 ${GO_MAX_ACCOUNTS} 个 OpenCode Go 账号`);
      }
      const service = requireCredentialStore(runtime, true);
      const id = randomUUID().replace(/-/g, "");
      const ref = goAccountRef(id);
      await ensureWritableCredential(service, ref);
      try {
        await service.set(ref, key);
      } catch {
        throw new AccountActionError("保存 API Key 失败，请确认 DSH 凭据存储可写");
      }
      const account = { id, name, enabled: true };
      const previous = runtime.goAccounts;
      runtime.goAccounts = [...previous, account];
      if (!saveState(runtime.stateFile, runtime)) {
        runtime.goAccounts = previous;
        try {
          await service.unset(ref);
        } catch {
          /* rollback is best effort; never echo the submitted key */
        }
        throw new AccountActionError("账号列表保存失败，未添加账号");
      }
      runtime.cache.clear();
      return { ok: true, account: publicManagedAccount(account) };
    }
    case "rename": {
      const account = findManagedGoAccount(runtime, raw.id);
      const name = validGoAccountName(raw.name);
      const next = runtime.goAccounts.map((entry) => (entry.id === account.id ? { ...entry, name } : entry));
      commitManagedGoAccounts(runtime, next, "账号名称保存失败，请稍后重试");
      return { ok: true, account: publicManagedAccount({ ...account, name }) };
    }
    case "set-enabled": {
      if (typeof raw.enabled !== "boolean") throw new AccountActionError("启用状态必须是布尔值");
      const account = findManagedGoAccount(runtime, raw.id);
      const next = runtime.goAccounts.map((entry) =>
        entry.id === account.id ? { ...entry, enabled: raw.enabled } : entry,
      );
      commitManagedGoAccounts(runtime, next, "账号状态保存失败，请稍后重试");
      return { ok: true, account: publicManagedAccount({ ...account, enabled: raw.enabled }) };
    }
    case "replace-key": {
      const account = findManagedGoAccount(runtime, raw.id);
      const key = validGoAccountKey(raw.key);
      const service = requireCredentialStore(runtime, true);
      const ref = goAccountRef(account.id);
      await ensureWritableCredential(service, ref);
      try {
        await service.set(ref, key);
      } catch {
        throw new AccountActionError("保存 API Key 失败，请确认 DSH 凭据存储可写");
      }
      runtime.cache.clear();
      return { ok: true, account: publicManagedAccount(account) };
    }
    case "remove": {
      const account = findManagedGoAccount(runtime, raw.id);
      const previous = runtime.goAccounts;
      const next = previous.filter((entry) => entry.id !== account.id);
      runtime.goAccounts = next;
      if (!saveState(runtime.stateFile, runtime)) {
        runtime.goAccounts = previous;
        throw new AccountActionError("删除账号失败，请稍后重试");
      }
      runtime.cache.clear();
      const service = getService(runtime.ctx, "credentials");
      if (service && typeof service.unset === "function") {
        try {
          await service.unset(goAccountRef(account.id));
        } catch {
          runtime.goAccounts = previous;
          saveState(runtime.stateFile, runtime);
          throw new AccountActionError("删除账号凭据失败，账号仍保留");
        }
      }
      return { ok: true };
    }
    default:
      throw new AccountActionError("未知的账号操作");
  }
}

async function discoverGoAccounts(runtime) {
  if (runtime.goAccounts.length > 0) {
    return runtime.goAccounts.map((account) => ({
      id: account.id,
      name: account.name,
      ref: goAccountRef(account.id),
      enabled: account.enabled !== false,
      managed: true,
    }));
  }
  for (const ref of ["OPENCODE_GO_API_KEY", "OPENCODE_API_KEY"]) {
    const hit = await resolveCredential(runtime, ref).catch(() => null);
    if (hit) {
      return [{ id: "env", name: "OpenCode Go", ref, enabled: true, managed: false }];
    }
  }
  return [];
}

async function readGoAccountStatus(runtime, account, keyHit, force) {
  const loader = async () => {
    if (!keyHit) throw new QuotaError("未配置该账号的 API Key", "missing-key");
    return fetchGoStatus(runtime, keyHit.value);
  };
  const statusR = await settle(
    cached(runtime, `go:status:${account.ref}`, 60_000, force, loader),
  );
  if (statusR.ok && statusR.value) return { ...statusR.value, ok: true };
  return errorView(statusR.ok ? new QuotaError("Go 额度读取失败", "protocol") : statusR.error, "opencode");
}

async function loadGo(runtime, current, force, options = {}) {
  const accounts = await discoverGoAccounts(runtime);
  if (accounts.length === 0) {
    const missing = {
      ok: false,
      code: "missing-key",
      error: "尚未配置 OpenCode Go API Key",
    };
    return {
      status: missing,
      accounts: [],
      pool: summarizeGoPool([]),
      models: missing,
      consoleUrl: "https://opencode.ai/console",
      credentials: { key: false },
    };
  }

  const keyHits = await Promise.all(
    accounts.map((account) =>
      account.enabled === false
        ? Promise.resolve(null)
        : resolveCredential(runtime, account.ref).catch(() => null),
    ),
  );
  const seenKeys = new Map();
  const duplicates = accounts.map((account, index) => {
    if (account.enabled === false || !keyHits[index]) return false;
    const value = keyHits[index].value;
    if (seenKeys.has(value)) return true;
    seenKeys.set(value, account.id);
    return false;
  });
  const entries = await Promise.all(
    accounts.map(async (account, index) => {
      const base = {
        id: account.id,
        name: account.name,
        enabled: account.enabled !== false,
        managed: account.managed === true,
        ...(duplicates[index] ? { duplicate: true } : {}),
      };
      if (account.enabled === false) {
        return {
          ...base,
          hasKey: false,
          status: { ok: false, code: "disabled", error: "该账号已停用，不参与额度读取与账号池平均" },
        };
      }
      const status = await readGoAccountStatus(runtime, account, keyHits[index], force);
      return { ...base, hasKey: keyHits[index] !== null || status.ok === true, status };
    }),
  );

  const status = (entries.find((entry) => entry.enabled !== false) ?? entries[0]).status;
  return {
    status,
    accounts: entries,
    pool: summarizeGoPool(entries),
    // The official /usage endpoint only provides the three account-wide
    // windows. Per-model data came from the old Console API, which no longer
    // accepts this API key; hide that card instead of showing a stale 403.
    models: status.ok
      ? { ok: true, skipped: true, rows: [], configured: [], unconfigured: [] }
      : { ok: false, code: status.code, error: status.error },
    consoleUrl: "https://opencode.ai/console",
    usageUrl: "https://opencode.ai/console/activity/usage",
    credentials: {
      key: entries.some(
        (entry, index) => entry.enabled !== false && (entry.status.ok === true || keyHits[index] !== null),
      ),
    },
  };
}

async function fetchGlmBalance(key) {
  const payload = await fetchJson("https://open.bigmodel.cn/api/biz/account/query-customer-account-report", {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 15_000,
  });
  return shapeGlmBalance(payload);
}

async function fetchGlmQuota(key) {
  const payload = await fetchJson("https://open.bigmodel.cn/api/monitor/usage/quota/limit", {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 15_000,
  });
  return shapeGlmQuota(payload);
}

async function fetchMimoBalance(key) {
  const payload = await fetchJson("https://api.xiaomimimo.com/v1/platform/balance", {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 15_000,
  });
  return shapeMimoBalance(payload);
}

async function fetchMimoPlan(key) {
  const payload = await fetchJson("https://token-plan-cn.xiaomimimo.com/v1/platform/token_plan", {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 15_000,
  });
  return shapeMimoPlan(payload);
}

function mimoDate(offsetDays) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

async function fetchMimoUsage(key, days) {
  const span = Math.max(1, Math.min(31, Number(days) || 7));
  const url = `https://api.xiaomimimo.com/v1/platform/usage/daily?start_date=${mimoDate(-(span - 1))}&end_date=${mimoDate(0)}`;
  const payload = await fetchJson(url, {
    headers: { authorization: `Bearer ${key}` },
    timeoutMs: 20_000,
  });
  return shapeMimoUsage(payload);
}

function fillMimoDaily(usage, days) {
  const span = Math.max(1, Math.min(31, Number(days) || 7));
  const byDate = new Map((usage.daily ?? []).map((row) => [row.date, row]));
  const currency = usage.currency ?? "CNY";
  const daily = [];
  for (let offset = span - 1; offset >= 0; offset -= 1) {
    const date = mimoDate(-offset);
    daily.push(
      byDate.get(date) ?? {
        date,
        cost: 0,
        costByCurrency: { [currency]: 0 },
        tokens: 0,
        requests: 0,
      },
    );
  }
  return { ...usage, daily, days: span };
}

const GLM_REFS = ["ZAI_API_KEY", "ZHIPU_API_KEY", "BIGMODEL_API_KEY", "GLM_API_KEY"];
const MIMO_REFS = ["XIAOMI_API_KEY", "MIMO_API_KEY"];
const MIMO_TP_REFS = ["XIAOMI_TOKEN_PLAN_API_KEY", "MIMO_TOKEN_PLAN_API_KEY", "MIMO_TP_API_KEY"];

async function loadGlm(runtime, range, force, options = {}) {
  const hit = await firstCredential(runtime, GLM_REFS);
  if (!hit) {
    return {
      configured: false,
      ok: false,
      code: "missing-key",
      error: "未配置 GLM Key",
      balance: null,
      quota: null,
      usage: null,
      consoleUrl: "https://open.bigmodel.cn/",
    };
  }
  const quotaTask = options.quota === false
    ? Promise.resolve(null)
    : settle(cached(runtime, "glm:quota", 300_000, force, () => fetchGlmQuota(hit.value)));
  const [balanceR, quotaR] = await Promise.all([
    settle(cached(runtime, "glm:balance", 60_000, force, () => fetchGlmBalance(hit.value))),
    quotaTask,
  ]);
  const balance = balanceR.ok ? balanceR.value : { ok: false, ...errorView(balanceR.error, "glm") };
  if (balance.ok === true) recordGlmSpend(runtime, balance.spent, range.tzSec);
  const quota = quotaR === null
    ? null
    : quotaR.ok
      ? quotaR.value
      : { ok: false, hasPlan: false, windows: [], error: safeErrorMessage(quotaR.error) || "Coding Plan 读取失败" };
  const usage = options.usage === false ? null : shapeGlmHistory(runtime.glmHistory, range);
  return {
    configured: true,
    ok: balance.ok === true,
    balance,
    quota,
    usage,
    credentials: { key: true },
    consoleUrl: "https://open.bigmodel.cn/",
  };
}

async function loadMimo(runtime, range, force, options = {}) {
  const hit = await firstCredential(runtime, MIMO_REFS);
  if (!hit) {
    return {
      configured: false,
      ok: false,
      code: "missing-key",
      error: "未配置 MiMo Key",
      balance: null,
      usage: null,
      plan: null,
      consoleUrl: "https://platform.xiaomimimo.com/console/balance",
    };
  }
  const tokenPlan = options.plan === false ? null : await firstCredential(runtime, MIMO_TP_REFS);
  const span = Math.max(1, Math.min(31, range.days));
  const usageTask = options.usage === false
    ? Promise.resolve(null)
    : settle(cached(runtime, `mimo:usage:${span}d`, 300_000, force, () => fetchMimoUsage(hit.value, span)));
  const [balanceR, usageR, planR] = await Promise.all([
    settle(cached(runtime, "mimo:balance", 60_000, force, () => fetchMimoBalance(hit.value))),
    usageTask,
    tokenPlan
      ? settle(cached(runtime, "mimo:token-plan", 300_000, force, () => fetchMimoPlan(tokenPlan.value)))
      : Promise.resolve(null),
  ]);
  const balance = balanceR.ok ? balanceR.value : { ok: false, ...errorView(balanceR.error, "mimo") };
  const usage = usageR === null
    ? null
    : usageR.ok
      ? fillMimoDaily(usageR.value, range.days)
      : { ok: false, ...errorView(usageR.error, "mimo") };
  const plan = planR === null ? null : planR.ok ? planR.value : { ok: false, ...errorView(planR.error, "mimo") };
  return {
    configured: true,
    ok: balance.ok === true,
    balance,
    usage,
    plan,
    credentials: { key: true, tokenPlan: tokenPlan !== null },
    consoleUrl: "https://platform.xiaomimimo.com/console/balance",
  };
}

async function loadOther(runtime, range, force, options = {}) {
  const [glm, mimo] = await Promise.all([
    loadGlm(runtime, range, force, options),
    loadMimo(runtime, range, force, options),
  ]);
  return { glm, mimo };
}

function publicCurrentModel(current) {
  if (!current || typeof current.model !== "string") return null;
  return {
    provider: current.provider ?? null,
    model: current.model,
    label: modelLabel(current.model),
    reasoningEffort: current.reasoningEffort ?? null,
    source: current.source ?? null,
    isGo: typeof current.provider === "string" && current.provider.includes("opencode"),
    isDeepSeek: typeof current.provider === "string" && current.provider.startsWith("deepseek"),
    isGlm: typeof current.provider === "string" && /zai|zhipu|glm|bigmodel/i.test(current.provider),
    isMimo: typeof current.provider === "string" && /xiaomi|mimo/i.test(current.provider),
  };
}

async function buildOverview(runtime, query, force) {
  const tzSec = clampTz(query.get("tz") ?? 0);
  const range = resolveRange(
    {
      preset: query.get("range") ?? "7d",
      from: query.get("from") ?? undefined,
      to: query.get("to") ?? undefined,
    },
    tzSec,
  );
  if (!range.ok) return { status: 400, body: { ok: false, error: range.error } };

  const current = currentModel(runtime);
  const [deepseek, go, other] = await Promise.all([
    loadDeepSeek(runtime, range, force, { usage: true }),
    loadGo(runtime, current, force, { usage: true }),
    loadOther(runtime, range, force),
  ]);
  const badge = computeBadge({ deepseek, go });
  return {
    status: 200,
    body: {
      ok: true,
      build: BUILD,
      serverTime: Date.now(),
      range: {
        preset: query.get("range") ?? "7d",
        from: range.from,
        to: range.to,
        days: range.days,
        label: range.label,
        start: range.start,
        end: range.end,
        tzSec,
      },
      currentModel: publicCurrentModel(current),
      deepseek,
      go,
      other,
      badge,
      config: publicConfig(runtime.config, runtime.autoQuotas),
    },
  };
}

async function buildBadge(runtime, query, force) {
  const tzSec = clampTz(query.get("tz") ?? 0);
  const range = resolveRange({ preset: "7d" }, tzSec);
  if (!range.ok) return { status: 400, body: { ok: false, error: range.error } };
  const current = currentModel(runtime);
  const [deepseek, go, other] = await Promise.all([
    loadDeepSeek(runtime, range, force, { usage: false }),
    loadGo(runtime, current, force, { usage: false }),
    loadOther(runtime, range, force, { usage: false, quota: false, plan: false }),
  ]);
  return {
    status: 200,
    body: {
      ok: true,
      build: BUILD,
      serverTime: Date.now(),
      currentModel: publicCurrentModel(current),
      badge: computeBadge({ deepseek, go, other }),
    },
  };
}

async function configView(runtime) {
  const [apiKey, goKey, goKeyFallback, glmKey, mimoKey, mimoTpKey, session, ownGoKeys] = await Promise.all([
    credentialConfigured(runtime, "DEEPSEEK_API_KEY").catch(() => false),
    credentialConfigured(runtime, "OPENCODE_GO_API_KEY").catch(() => false),
    credentialConfigured(runtime, "OPENCODE_API_KEY").catch(() => false),
    firstCredential(runtime, GLM_REFS).then((hit) => hit !== null).catch(() => false),
    firstCredential(runtime, MIMO_REFS).then((hit) => hit !== null).catch(() => false),
    firstCredential(runtime, MIMO_TP_REFS).then((hit) => hit !== null).catch(() => false),
    platformSession(runtime),
    Promise.all(
      runtime.goAccounts.map((account) =>
        credentialConfigured(runtime, goAccountRef(account.id)).catch(() => false),
      ),
    ),
  ]);
  return {
    ok: true,
    build: BUILD,
    config: publicConfig(runtime.config, runtime.autoQuotas),
    credentials: {
      deepseekApiKey: apiKey,
      deepseekAccount: session !== null,
      opencodeGoKey: goKey || goKeyFallback || ownGoKeys.some(Boolean),
      glmKey,
      mimoKey,
      mimoTokenPlanKey: mimoTpKey,
    },
    managedGoAccounts: runtime.goAccounts.map(publicManagedAccount),
  };
}

function registerRoutes(runtime) {
  const webServer = runtime.webServer;
  if (!webServer || typeof webServer.register !== "function") return () => {};
  const releases = [];
  const route = (method, sub, handler) => {
    const release = webServer.register({
      kind: "exact",
      path: ROUTE + sub,
      handler: (request, response) => {
        if (!sameOrigin(request)) {
          sendJson(response, 403, { ok: false, error: "origin" });
          return;
        }
        if (String(request.method ?? "GET").toUpperCase() !== method) {
          sendJson(response, 405, { ok: false, error: "method" });
          return;
        }
        Promise.resolve(handler(request, response)).catch((error) => {
          sendJson(response, 500, { ok: false, error: safeErrorMessage(error) || "internal error" });
        });
      },
    });
    releases.push(() => {
      try {
        release();
      } catch {
        /* already released */
      }
    });
  };

  route("GET", "/health", async (request, response) => {
    sendJson(response, 200, {
      ok: true,
      build: BUILD,
      serverTime: Date.now(),
      services: {
        credentials: getService(runtime.ctx, "credentials") !== null,
        deepseekAccount: getService(runtime.ctx, "deepseekAccount") !== null,
        agents: getService(runtime.ctx, "agents") !== null,
        agentDefaultModel: getService(runtime.ctx, "agentDefaultModel") !== null,
      },
    });
  });

  route("GET", "/overview", async (request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    const force = url.searchParams.get("force") === "1";
    const result = await buildOverview(runtime, url.searchParams, force);
    sendJson(response, result.status, result.body);
  });

  route("GET", "/badge", async (request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    const force = url.searchParams.get("force") === "1";
    const result = await buildBadge(runtime, url.searchParams, force);
    sendJson(response, result.status, result.body);
  });

  route("GET", "/config", async (request, response) => {
    sendJson(response, 200, await configView(runtime));
  });

  route("POST", "/config/save", async (request, response) => {
    const body = await readBody(request);
    runtime.config = normalizeConfig({ ...runtime.config, ...body });
    saveState(runtime.stateFile, runtime);
    runtime.cache.clear();
    sendJson(response, 200, { ok: true, config: publicConfig(runtime.config, runtime.autoQuotas) });
  });

  route("POST", "/go-accounts", async (request, response) => {
    try {
      const body = await readBody(request);
      sendJson(response, 200, await executeGoAccountAction(runtime, body));
    } catch (error) {
      if (error instanceof AccountActionError) {
        sendJson(response, error.status, { ok: false, error: error.message });
      } else if (error instanceof QuotaError && error.code === "body") {
        sendJson(response, 400, { ok: false, error: error.message });
      } else {
        sendJson(response, 500, { ok: false, error: "账号操作失败，请稍后重试" });
      }
    }
  });

  route("POST", "/refresh", async (request, response) => {
    runtime.cache.clear();
    sendJson(response, 200, { ok: true });
  });

  return () => {
    for (const release of releases) release();
  };
}

export function apply(ctx, config) {
  const stateFile = path.join(dataDir(), "state.json");
  const saved = loadState(stateFile);
  const glmHistoryFile = path.join(dataDir(), "glm-history.json");
  const runtime = {
    ctx,
    stateFile,
    config: saved.config,
    autoQuotas: saved.autoQuotas,
    goAccounts: saved.goAccounts,
    glmHistoryFile,
    glmHistory: loadGlmHistory(glmHistoryFile),
    cache: new Map(),
    inflight: new Map(),
    webServer: null,
  };
  if (config && typeof config === "object") {
    runtime.config = normalizeConfig({ ...runtime.config, ...config });
  }
  ensureDir(dataDir());

  ctx.inject(["webServer"], (scope) => {
    runtime.webServer = scope.get?.("webServer") ?? scope.webServer ?? null;
    scope.effect(() => registerRoutes(runtime), "quota-dashboard: HTTP surface");
  });

  ctx.effect(() => () => {
    runtime.cache.clear();
    runtime.inflight.clear();
  }, "quota-dashboard: cache lifetime");

  console.info(`[quota-dashboard] host ${BUILD} loaded (state: ${runtime.stateFile})`);
}
