/**
 * Live probe for dsh-quota-dashboard. Reads the local DSH credentials, calls the same
 * endpoints the host uses, and prints a sanitized snapshot. Not part of the
 * packaged plugin.
 *
 *   node tools/live-probe.mjs [3d|7d|30d]
 */

import fs from "node:fs";
import path from "node:path";

import {
  computeBadge,
  resolveRange,
  shapeDeepSeekBalance,
  shapeDeepSeekUsage,
  shapeGoModels,
  shapeGoStatus,
  shapePlatformSummary,
} from "../lib/data.js";

const HOME = process.env.DSH_HOME || path.join(process.env.USERPROFILE || process.env.HOME || "", ".dsh");
const CREDS = path.join(HOME, ".credentials.yaml");
const OUT_DIR = path.join(process.cwd(), "build");
const OUT = path.join(OUT_DIR, "quota-snapshot.json");

function readCreds() {
  const text = fs.readFileSync(CREDS, "utf8");
  const deepseekKey = /DEEPSEEK_API_KEY:\s*['"]?([^'"\s]+)['"]?/.exec(text)?.[1] ?? null;
  const goKey =
    /OPENCODE_GO_API_KEY:\s*['"]?([^'"\s]+)['"]?/.exec(text)?.[1] ??
    /OPENCODE_API_KEY:\s*['"]?([^'"\s]+)['"]?/.exec(text)?.[1] ??
    null;
  const platformToken =
    /deepseek-account-platform\/default:[\s\S]*?token:\s*(\S+)/.exec(text)?.[1] ?? null;
  return { deepseekKey, goKey, platformToken };
}

async function json(url, headers = {}) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "dsh-quota-dashboard-probe/0.2.2", ...headers },
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text.slice(0, 300) };
  }
  return { status: response.status, body };
}

function unwrap(body) {
  const data = body?.data;
  if (!data || data.biz_code !== 0) throw new Error(JSON.stringify(data ?? body).slice(0, 300));
  return data.biz_data;
}

const preset = process.argv[2] ?? "7d";
const tzSec = -new Date().getTimezoneOffset() * 60;
const range = resolveRange({ preset }, tzSec);
if (!range.ok) {
  console.error(range.error);
  process.exit(2);
}

const creds = readCreds();
const snapshot = {
  generatedAt: new Date().toISOString(),
  range,
  currentModel: {
    provider: "opencode-go",
    model: "deepseek-v4.1-flash",
    label: "DeepSeek V4.1 Flash",
    isGo: true,
  },
};

if (creds.deepseekKey) {
  const balance = await json("https://api.deepseek.com/user/balance", {
    authorization: `Bearer ${creds.deepseekKey}`,
  });
  snapshot.deepseekBalance = balance.status === 200 ? shapeDeepSeekBalance(balance.body) : { status: balance.status };
} else {
  snapshot.deepseekBalance = { ok: false, code: "missing-key" };
}

if (creds.platformToken) {
  const headers = {
    "x-dsh-auth-token": creds.platformToken,
    "x-client-platform": "web",
    "x-client-version": "0.1.0",
    "x-client-locale": "zh_CN",
    "x-client-timezone-offset": String(tzSec),
  };
  const [summary, amount, cost] = await Promise.all([
    json("https://platform.deepseek.com/api/v0/users/get_user_summary", headers),
    json(
      `https://platform.deepseek.com/api/v0/usage/by_api_key/amount?start=${range.start}&end=${range.end}&tz=${range.tzSec}`,
      headers,
    ),
    json(
      `https://platform.deepseek.com/api/v0/usage/by_api_key/cost?start=${range.start}&end=${range.end}&tz=${range.tzSec}`,
      headers,
    ),
  ]);
  snapshot.platformSummary = summary.status === 200 ? shapePlatformSummary(unwrap(summary.body)) : { status: summary.status };
  const amountBiz = amount.status === 200 ? unwrap(amount.body) : null;
  const costBiz = cost.status === 200 ? unwrap(cost.body) : null;
  snapshot.deepseekUsage =
    amountBiz || costBiz
      ? shapeDeepSeekUsage(amountBiz, costBiz, { tzSec: range.tzSec, start: range.start, end: range.end })
      : { status: { amount: amount.status, cost: cost.status } };
} else {
  snapshot.platformSummary = null;
  snapshot.deepseekUsage = { ok: false, code: "no-account" };
}

if (creds.goKey) {
  const headers = { authorization: `Bearer ${creds.goKey}` };
  const [status, usage] = await Promise.all([
    json("https://opencode.ai/console/api/go/status", headers),
    json("https://opencode.ai/console/api/usage/models?range=30d&pageSize=100", headers),
  ]);
  snapshot.goStatus = status.status === 200 ? shapeGoStatus(status.body) : { status: status.status };
  snapshot.goModels =
    usage.status === 200
      ? shapeGoModels(usage.body, { currentModel: snapshot.currentModel })
      : { status: usage.status };
} else {
  snapshot.goStatus = { ok: false, code: "missing-key" };
  snapshot.goModels = { ok: false, code: "missing-key" };
}

snapshot.badge = computeBadge({
  deepseek: {
    balance: snapshot.deepseekBalance,
    summary: snapshot.platformSummary,
  },
  go: {
    status: snapshot.goStatus,
    models: snapshot.goModels,
  },
});

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(snapshot, null, 2), "utf8");

const compact = {
  deepseekBalance: snapshot.deepseekBalance,
  usage: snapshot.deepseekUsage?.totals ?? snapshot.deepseekUsage,
  goStatus: snapshot.goStatus?.month ?? snapshot.goStatus,
  goModels: snapshot.goModels?.rows ?? snapshot.goModels,
  badge: snapshot.badge,
  snapshot: OUT,
};
console.log(JSON.stringify(compact, null, 2));
