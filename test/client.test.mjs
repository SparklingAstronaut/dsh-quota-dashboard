import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { shapeGoUsage } from "../lib/data.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_SOURCE = fs.readFileSync(path.join(HERE, "..", "lib", "client.js"), "utf8");

const RESETS = {
  rolling: "2026-11-09T07:12:01.000Z",
  weekly: "2026-11-16T00:00:00.000Z",
  monthly: "2026-12-14T05:35:13.000Z",
};

const CURRENT_MODEL = {
  provider: "opencode-go",
  model: "deepseek-v4.1-flash",
  label: "DeepSeek V4.1 Flash",
  isGo: true,
};

// Minimal DOM for the bundled client: enough nodes/selectors to mount the
// panel and inspect the Go tab without a browser dependency.
class FakeText {
  constructor(text) {
    this.nodeType = 3;
    this.textContent = String(text);
    this.parentNode = null;
  }

  remove() {
    if (!this.parentNode) return;
    const index = this.parentNode.childNodes.indexOf(this);
    if (index >= 0) this.parentNode.childNodes.splice(index, 1);
    this.parentNode = null;
  }
}

function matchesSimple(node, simple) {
  if (!node || node.nodeType !== 1) return false;
  let rest = simple;
  for (const match of simple.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
    const [, key, expected] = match;
    let actual;
    if (key.startsWith("data-")) {
      const prop = key.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase());
      actual = node.dataset?.[prop];
    } else {
      actual = node.attributes.get(key);
    }
    if (actual === undefined || actual === null) return false;
    if (expected !== undefined && String(actual) !== expected) return false;
  }
  rest = rest.replace(/\[[^\]]*\]/g, "");
  const classes = [...rest.matchAll(/\.([\w-]+)/g)].map((match) => match[1]);
  rest = rest.replace(/\.[\w-]+/g, "");
  const tag = rest.trim().toLowerCase();
  if (tag && tag !== node.tagName.toLowerCase()) return false;
  const own = String(node.className ?? "").split(/\s+/).filter(Boolean);
  return classes.every((name) => own.includes(name));
}

class FakeElement {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = String(tag).toLowerCase();
    this.className = "";
    this.dataset = {};
    this.attributes = new Map();
    this.childNodes = [];
    this.parentNode = null;
    this.listeners = new Map();
    this.title = "";
    this.scrollTop = 0;
  }

  get textContent() {
    return this.childNodes.map((child) => child.textContent).join("");
  }

  set textContent(value) {
    this.childNodes = [];
    const text = String(value);
    if (text !== "") this.appendChild(new FakeText(text));
  }

  setAttribute(key, value) {
    this.attributes.set(String(key), String(value));
  }

  getAttribute(key) {
    return this.attributes.has(key) ? this.attributes.get(key) : null;
  }

  appendChild(child) {
    if (child === null || child === undefined) return child;
    if (child.parentNode) child.remove();
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  append(...nodes) {
    for (const node of nodes) {
      if (node === null || node === undefined) continue;
      this.appendChild(typeof node === "string" ? new FakeText(node) : node);
    }
  }

  remove() {
    if (!this.parentNode) return;
    const index = this.parentNode.childNodes.indexOf(this);
    if (index >= 0) this.parentNode.childNodes.splice(index, 1);
    this.parentNode = null;
  }

  replaceWith(next) {
    const parent = this.parentNode;
    if (!parent) return;
    const index = parent.childNodes.indexOf(this);
    if (index < 0) return;
    if (next.parentNode) next.remove();
    next.parentNode = parent;
    parent.childNodes[index] = next;
    this.parentNode = null;
  }

  addEventListener(type, listener) {
    const list = this.listeners.get(type) ?? [];
    list.push(listener);
    this.listeners.set(type, list);
  }

  removeEventListener(type, listener) {
    this.listeners.set(
      type,
      (this.listeners.get(type) ?? []).filter((item) => item !== listener),
    );
  }

  click() {
    for (const listener of [...(this.listeners.get("click") ?? [])]) {
      listener({ currentTarget: this, target: this, preventDefault() {}, stopPropagation() {} });
    }
  }

  focus() {}

  querySelectorAll(selector) {
    const matches = [];
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType !== 1) continue;
        if (matchesSimple(child, selector)) matches.push(child);
        walk(child);
      }
    };
    walk(this);
    return matches;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

function createDocument() {
  const head = new FakeElement("head");
  const body = new FakeElement("body");
  return {
    hidden: false,
    activeElement: null,
    head,
    body,
    createElement(tag) {
      return new FakeElement(tag);
    },
    createElementNS(_namespace, tag) {
      return new FakeElement(tag);
    },
    createTextNode(text) {
      return new FakeText(text);
    },
    querySelector(selector) {
      return head.querySelector(selector) ?? body.querySelector(selector);
    },
    querySelectorAll(selector) {
      return [...head.querySelectorAll(selector), ...body.querySelectorAll(selector)];
    },
    addEventListener() {},
    removeEventListener() {},
  };
}

function officialStatus(overrides = {}) {
  return shapeGoUsage({
    usage: {
      rolling: { percent: 40, status: "ok", resetsAt: RESETS.rolling },
      weekly: { percent: 70, status: "ok", resetsAt: RESETS.weekly },
      monthly: { percent: 95, status: "ok", resetsAt: RESETS.monthly },
      ...overrides,
    },
  });
}

function overviewFor(status) {
  return {
    ok: true,
    build: "0.2.5",
    serverTime: Date.now(),
    range: { preset: "7d", from: "2026-11-03", to: "2026-11-09", days: 7, label: "近 7 天", start: 0, end: 0, tzSec: 28800 },
    currentModel: CURRENT_MODEL,
    deepseek: {
      balance: { ok: true, isAvailable: true, primary: { currency: "CNY", total: 10 }, infos: [] },
      summary: null,
      usage: { ok: false, code: "disabled", error: "disabled" },
    },
    go: {
      status,
      models: status.ok
        ? { ok: true, skipped: true, rows: [], configured: [], unconfigured: [] }
        : { ok: false, code: status.code, error: status.error },
      consoleUrl: "https://opencode.ai/console",
      usageUrl: "https://opencode.ai/console/activity/usage",
      credentials: { key: true },
    },
    other: { glm: { configured: false }, mimo: { configured: false } },
    badge: {
      deepseek: { configured: true, ok: true, balance: 10, currency: "CNY", available: true },
      go: {
        configured: true,
        ok: true,
        product: "go",
        productLabel: "OpenCode Go",
        percent: status.ok ? status.month.percent : null,
        remaining: null,
        limit: null,
      },
      critical: false,
      warn: false,
      goCritical: false,
      goWarn: false,
    },
    config: {
      refreshMinutes: 5,
      fabMode: "both",
      deepseekUsage: true,
      goUsage: true,
      autoCalibrate: true,
      modelQuotas: {},
    },
  };
}

function respond(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

async function flush() {
  for (let i = 0; i < 10; i += 1) await new Promise((resolve) => setImmediate(resolve));
}

async function mountGoTab(status) {
  const document = createDocument();
  const overview = overviewFor(status);
  const badgeBody = {
    ok: true,
    build: "0.2.5",
    serverTime: Date.now(),
    currentModel: overview.currentModel,
    badge: overview.badge,
  };
  const fetchMock = async (input) => {
    const target = String(input);
    if (target.startsWith("/dsh-quota-dashboard/badge")) return respond(badgeBody);
    if (target.startsWith("/dsh-quota-dashboard/overview")) return respond(overview);
    if (target.startsWith("/dsh-quota-dashboard/config")) {
      return respond({ ok: true, build: "0.2.5", config: overview.config });
    }
    return respond({ ok: false, error: "mock 404" }, 404);
  };
  const windowObject = {
    __ModuleLoader__: null,
    setTimeout: () => 1,
    clearTimeout() {},
    setInterval: () => 1,
    clearInterval() {},
  };
  let entry = null;
  windowObject.__ModuleLoader__ = {
    load(registered) {
      entry = registered;
    },
  };
  const sandbox = {
    window: windowObject,
    document,
    fetch: fetchMock,
    URLSearchParams,
    console: { info() {}, log() {}, warn() {}, error: console.error },
  };
  vm.createContext(sandbox);
  vm.runInContext(CLIENT_SOURCE, sandbox, { filename: "lib/client.js" });
  assert.equal(entry?.id, "dsh-quota-dashboard");
  const exports = entry.factory(() => {
    throw new Error("the client must not require modules");
  });
  exports.apply({
    effect(effect) {
      effect();
    },
  });
  await flush();

  const fab = document.body.querySelector(".dsh-q-fab");
  assert.ok(fab, "floating button should mount");
  fab.click();
  await flush();
  const panel = document.body.querySelector(".dsh-q-panel");
  assert.ok(panel, "panel should open");
  const body = panel.querySelector(".dsh-q-body");
  assert.ok(body, "panel body should exist");
  return { body };
}

function resetLabel(iso) {
  return new Date(iso).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function readMeterRows(body) {
  const grid = body.querySelector(".dsh-q-mini");
  assert.ok(grid, "Go usage card should render a meter grid");
  return grid.childNodes.map((row) => {
    const [label, value, bar] = row.childNodes;
    const fill = bar.childNodes[0];
    return {
      label: label.textContent,
      value: value.textContent,
      style: fill.getAttribute("style"),
    };
  });
}

test("official Go usage renders three percentage windows without fake money or model rows", async () => {
  const { body } = await mountGoTab(officialStatus());
  assert.equal(body.querySelectorAll(".dsh-q-card").length, 1, "skipped models must not render a second card");
  assert.equal(body.querySelectorAll(".dsh-q-pill").length, 1);

  const text = body.textContent;
  assert.ok(text.includes("OpenCode Go"));
  assert.ok(text.includes("即将用尽"));
  assert.ok(!text.includes("分模型"));
  assert.ok(!text.includes("自动校准"));
  assert.ok(!text.includes("DeepSeek V4.1 Flash"));
  assert.ok(!text.includes("$"));
  assert.ok(!text.includes("¥"));
  assert.ok(!text.includes("USD"));
  assert.ok(!text.includes("— / —"));
  assert.ok(text.includes("来源：OpenCode Go 官方 usage 接口（仅提供百分比）"));

  const head = body.querySelector(".dsh-q-card-head");
  assert.equal(head.querySelector(".dsh-q-card-title").textContent, "OpenCode Go");
  const pill = head.querySelector(".dsh-q-pill");
  assert.equal(pill.textContent, "即将用尽");
  assert.equal(pill.dataset.tone, "critical");

  const rows = readMeterRows(body);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].label, "5 小时40% 已用");
  assert.equal(rows[0].value, `${resetLabel(RESETS.rolling)} 重置`);
  assert.equal(rows[0].style, "width:40%;");
  assert.equal(rows[1].label, "本周70% 已用");
  assert.equal(rows[1].value, `${resetLabel(RESETS.weekly)} 重置`);
  assert.equal(rows[1].style, "width:70%;background:#f0b429");
  assert.equal(rows[2].label, "本月95% 已用");
  assert.equal(rows[2].value, `${resetLabel(RESETS.monthly)} 重置`);
  assert.equal(rows[2].style, "width:95%;background:#f87171");
});

test("official Go usage marks rate-limited windows in the pill and meter rows", async () => {
  const status = officialStatus({
    rolling: { percent: 100, status: "rate-limited", resetsAt: RESETS.rolling },
    weekly: { percent: 0, status: "ok", resetsAt: RESETS.weekly },
    monthly: { percent: 50, status: "ok", resetsAt: RESETS.monthly },
  });
  const { body } = await mountGoTab(status);
  const pill = body.querySelector(".dsh-q-pill");
  assert.equal(pill.textContent, "已限流");
  assert.equal(pill.dataset.tone, "critical");
  const rows = readMeterRows(body);
  assert.equal(rows[0].label, "5 小时100% 已用 · 已限流");
  assert.equal(rows[0].style, "width:100%;background:#f87171");
  assert.equal(rows[1].label, "本周0% 已用");
  assert.equal(rows[1].style, "width:0%;");
  assert.equal(rows[2].label, "本月50% 已用");
  assert.equal(rows[2].style, "width:50%;");
});

test("official Go usage stays active below the warning threshold", async () => {
  const status = officialStatus({
    rolling: { percent: 12.5, status: "ok", resetsAt: RESETS.rolling },
    weekly: { percent: 0, status: "ok", resetsAt: RESETS.weekly },
    monthly: { percent: 69.9, status: "ok", resetsAt: RESETS.monthly },
  });
  const { body } = await mountGoTab(status);
  const head = body.querySelector(".dsh-q-card-head");
  const pill = head.querySelector(".dsh-q-pill");
  assert.equal(pill.textContent, "生效中");
  assert.equal(pill.dataset.tone, "accent");
  const rows = readMeterRows(body);
  assert.equal(rows[0].label, "5 小时13% 已用");
  assert.equal(rows[0].style, "width:12.5%;");
  assert.equal(rows[1].label, "本周0% 已用");
  assert.equal(rows[2].label, "本月70% 已用");
  assert.equal(rows[2].style, "width:69.9%;");
});
