import assert from "node:assert/strict";
import test from "node:test";

import { computeBadge } from "../lib/data.js";
import { openDrawer } from "./client-harness.mjs";

const CURRENT_MODEL = { provider: "deepseek-account", model: "deepseek-chat", label: "DeepSeek" };
const USD_ZERO = { currency: "USD", total: 0, granted: 0, toppedUp: 0, totalRaw: "0.00", grantedRaw: "0.00", toppedUpRaw: "0.00" };
const CNY_FUNDED = { currency: "CNY", total: 50.49, granted: 0, toppedUp: 50.49, totalRaw: "50.49", grantedRaw: "0.00", toppedUpRaw: "50.49" };
const SUMMARY = {
  normal: [],
  bonus: [],
  totalCosts: [
    { currency: "USD", amount: 0 },
    { currency: "CNY", amount: 88 },
  ],
};

function drawerFor(walletOrder) {
  // Host hands the client the shaped primary; the card still has to agree with
  // it and exclude the real primary from the secondary-wallet line.
  const balance = { ok: true, source: "api", isAvailable: true, infos: walletOrder, primary: CNY_FUNDED };
  const deepseek = {
    balance,
    summary: SUMMARY,
    usage: { ok: false, code: "disabled", error: "官网用量已在设置中关闭" },
    bonusByCurrency: { CNY: 0 },
    credentials: { apiKey: true, account: false },
  };
  const badge = { ok: true, currentModel: CURRENT_MODEL, badge: computeBadge({ deepseek, go: { status: { ok: false } } }) };
  const overview = {
    ok: true,
    currentModel: CURRENT_MODEL,
    range: { preset: "7d", from: "2026-12-12", to: "2026-12-18", days: 7, label: "近 7 天", start: 1797000000, end: 1797600000, tzSec: 28800 },
    deepseek,
    go: { status: { ok: false, error: "未配置 OPENCODE_GO_API_KEY" }, models: { ok: false, error: "未配置 OPENCODE_GO_API_KEY" }, credentials: { key: false } },
    other: { glm: { configured: false }, mimo: { configured: false } },
    badge: badge.badge,
    config: { refreshMinutes: 5, fabMode: "both", goUsage: true, autoCalibrate: true },
  };
  return { overview, badge };
}

for (const [name, order] of [
  ["zero USD wallet first", [USD_ZERO, CNY_FUNDED]],
  ["funded CNY wallet first", [CNY_FUNDED, USD_ZERO]],
]) {
  test(`DeepSeek balance card shows the funded wallet when ${name}`, async () => {
    const drawer = await openDrawer(drawerFor(order));
    try {
      const balanceCard = drawer.document.body.querySelectorAll(".dsh-q-card")[0];
      assert.ok(balanceCard, "missing DeepSeek balance card");
      const pill = balanceCard.querySelector(".dsh-q-pill");
      assert.equal(pill.textContent, "可用");
      assert.equal(pill.dataset.tone, "ok");

      const values = balanceCard.querySelectorAll(".dsh-q-balance-value");
      assert.equal(values[0].textContent, "¥50.49");
      assert.equal(values[0].dataset.tone, "ok");
      assert.equal(values[1].textContent, "¥88.00");

      const meta = balanceCard.querySelector(".dsh-q-balance-meta");
      assert.equal(meta.textContent, "USD $0.00");
    } finally {
      drawer.cleanup();
    }
  });
}
