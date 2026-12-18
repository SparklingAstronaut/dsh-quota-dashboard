import fs from "node:fs";
import vm from "node:vm";

const CLIENT_SOURCE = fs.readFileSync(new URL("../lib/client.js", import.meta.url), "utf8");

function camelCaseAttribute(name) {
  return name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}

class FakeTextNode {
  constructor(text, ownerDocument) {
    this.nodeType = 3;
    this.nodeName = "#text";
    this.ownerDocument = ownerDocument;
    this.parentNode = null;
    this.textContent = String(text);
  }

  remove() {
    if (!this.parentNode) return;
    this.parentNode.childNodes = this.parentNode.childNodes.filter((child) => child !== this);
    this.parentNode = null;
  }
}

class FakeElement {
  constructor(tagName, ownerDocument) {
    this.nodeType = 1;
    this.tagName = String(tagName).toUpperCase();
    this.nodeName = this.tagName;
    this.ownerDocument = ownerDocument;
    this.parentNode = null;
    this.childNodes = [];
    this.attributes = new Map();
    this.dataset = {};
    this.listeners = new Map();
    this.scrollTop = 0;
  }

  get className() {
    return this.attributes.get("class") ?? "";
  }

  set className(value) {
    this.attributes.set("class", String(value));
  }

  get textContent() {
    return this.childNodes.map((child) => child.textContent).join("");
  }

  set textContent(value) {
    for (const child of this.childNodes) child.parentNode = null;
    this.childNodes = [];
    if (value !== "") this.appendChild(new FakeTextNode(value, this.ownerDocument));
  }

  setAttribute(name, value) {
    const text = String(value);
    this.attributes.set(name, text);
    if (name.startsWith("data-")) this.dataset[camelCaseAttribute(name)] = text;
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  appendChild(child) {
    if (child.parentNode) child.parentNode.childNodes = child.parentNode.childNodes.filter((item) => item !== child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  append(...nodes) {
    for (const node of nodes) this.appendChild(node);
  }

  replaceWith(next) {
    const parent = this.parentNode;
    if (!parent) return;
    const index = parent.childNodes.indexOf(this);
    if (index === -1) return;
    if (next.parentNode) next.parentNode.childNodes = next.parentNode.childNodes.filter((item) => item !== next);
    parent.childNodes[index] = next;
    next.parentNode = parent;
    this.parentNode = null;
  }

  remove() {
    if (!this.parentNode) return;
    this.parentNode.childNodes = this.parentNode.childNodes.filter((child) => child !== this);
    this.parentNode = null;
  }

  contains(node) {
    for (let current = node; current; current = current.parentNode) {
      if (current === this) return true;
    }
    return false;
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }

  removeEventListener(type, listener) {
    const list = this.listeners.get(type);
    if (list) this.listeners.set(type, list.filter((item) => item !== listener));
  }

  dispatch(type) {
    const event = { type, target: this, currentTarget: this, preventDefault() {}, stopPropagation() {} };
    for (const listener of [...(this.listeners.get(type) ?? [])]) listener(event);
  }

  click() {
    this.dispatch("click");
  }

  focus() {
    this.ownerDocument.activeElement = this;
  }

  matches(selector) {
    const match = /^([a-zA-Z][\w-]*)?(?:\.([\w-]+))?(?:\[([\w-]+)=["']?([^"'\]]+)["']?\])?$/.exec(selector.trim());
    if (!match) throw new Error(`test DOM shim does not support selector ${selector}`);
    const [, tag, className, attribute, expected] = match;
    if (tag && this.tagName !== tag.toUpperCase()) return false;
    if (className && !this.className.split(/\s+/).includes(className)) return false;
    if (attribute) {
      const value = attribute.startsWith("data-")
        ? this.dataset[camelCaseAttribute(attribute)]
        : this.attributes.get(attribute);
      if (String(value) !== expected) return false;
    }
    return true;
  }

  querySelectorAll(selector) {
    const found = [];
    const visit = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType !== 1) continue;
        if (child.matches(selector)) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

class FakeDocument {
  constructor() {
    this.head = new FakeElement("head", this);
    this.body = new FakeElement("body", this);
    this.hidden = false;
    this.activeElement = null;
    this.listeners = new Map();
  }

  createElement(tagName) {
    return new FakeElement(tagName, this);
  }

  createElementNS(_namespace, tagName) {
    return new FakeElement(tagName, this);
  }

  createTextNode(text) {
    return new FakeTextNode(text, this);
  }

  querySelector(selector) {
    return this.head.querySelector(selector) ?? this.body.querySelector(selector);
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }

  removeEventListener(type, listener) {
    const list = this.listeners.get(type);
    if (list) this.listeners.set(type, list.filter((item) => item !== listener));
  }
}

async function flush() {
  for (let index = 0; index < 8; index += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

/**
 * Load the shipped browser bundle with a tiny dependency-free DOM shim, open
 * the drawer through the same controls a user clicks, and return the live DOM.
 */
export async function openDrawer({ overview, badge }) {
  const document = new FakeDocument();
  const timers = new Map();
  let timerId = 0;
  const window = {
    __ModuleLoader__: { entry: null, load(entry) { this.entry = entry; } },
    setTimeout(callback) { timerId += 1; timers.set(timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    setInterval(callback) { timerId += 1; timers.set(timerId, callback); return timerId; },
    clearInterval(id) { timers.delete(id); },
  };
  const requests = [];
  const fetch = async (input) => {
    const url = String(input);
    requests.push(url);
    let body;
    if (url.startsWith("/dsh-quota-dashboard/overview")) body = overview;
    else if (url.startsWith("/dsh-quota-dashboard/badge")) body = badge;
    else if (url.startsWith("/dsh-quota-dashboard/config")) body = { ok: true, config: overview.config };
    else body = { ok: false, error: "mock 404" };
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  };
  const quietConsole = { info() {}, warn() {}, error() {}, log() {} };
  const context = vm.createContext({
    window,
    document,
    fetch,
    URLSearchParams,
    console: quietConsole,
    Node: FakeElement,
  });
  vm.runInContext(CLIENT_SOURCE, context, { filename: "lib/client.js" });
  const entry = window.__ModuleLoader__.entry;
  if (!entry) throw new Error("client bundle did not register with the module loader");
  const module = entry.factory(() => {
    throw new Error("the client bundle must not require other modules");
  });
  const cleanups = [];
  module.apply({
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") cleanups.push(cleanup);
      return () => {};
    },
  });
  await flush();
  const fab = document.body.querySelector(".dsh-q-fab");
  if (!fab) throw new Error("client did not mount the floating button");
  fab.click();
  await flush();
  return {
    document,
    requests,
    async openTab(label) {
      const tab = document.body.querySelectorAll(".dsh-q-tab").find((item) => item.textContent.trim() === label);
      if (!tab) throw new Error(`missing tab ${label}`);
      tab.click();
      await flush();
    },
    cleanup() {
      for (const cleanup of cleanups) cleanup();
    },
  };
}
