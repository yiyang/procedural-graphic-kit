/* Node smoke tests for PGK.pixel and the pixel-art-cards scene.
 * Runs without a browser: a tiny Canvas 2D stub records drawing calls.
 * Usage: node tests/pixel_runtime_test.js
 */
"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const RUNTIME = path.join(ROOT, "pgk", "runtime", "pixel.js");
const SCENE = path.join(ROOT, "examples", "pixel-art-cards", "scene.js");

class MockContext {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.calls = [];
    this.fillStyle = "#000";
    this.font = "10px sans-serif";
    this.textAlign = "left";
    this.textBaseline = "alphabetic";
    this.imageSmoothingEnabled = true;
  }
  save() {}
  restore() {}
  fillRect(x, y, w, h) {
    this.calls.push(["rect", x, y, w, h, this.fillStyle]);
  }
  fillText(text, x, y) {
    this.calls.push(["text", String(text), x, y, this.fillStyle, this.font]);
  }
  drawImage(image, x, y, w, h) {
    this.calls.push(["image", x, y, w, h, this.imageSmoothingEnabled, image]);
  }
  clear() { this.calls.length = 0; }
  rects() { return this.calls.filter((c) => c[0] === "rect"); }
  texts() { return this.calls.filter((c) => c[0] === "text"); }
  images() { return this.calls.filter((c) => c[0] === "image"); }
}

class MockCanvas {
  constructor() {
    this.width = 0;
    this.height = 0;
    this._ctx = null;
  }
  getContext(kind) {
    assert.strictEqual(kind, "2d");
    if (!this._ctx || this._ctx.width !== this.width || this._ctx.height !== this.height) {
      this._ctx = new MockContext(this.width, this.height);
    }
    return this._ctx;
  }
}

function makeSandbox(withScene) {
  let captured = null;
  const sandbox = {
    console,
    Math,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Error,
    Promise,
    document: {
      createElement(tag) {
        assert.strictEqual(tag, "canvas");
        return new MockCanvas();
      },
      fonts: { ready: Promise.resolve() },
    },
    PGK: {
      scene(cfg) { captured = cfg; return cfg; },
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(RUNTIME, "utf8"), sandbox, { filename: RUNTIME });
  assert.ok(sandbox.PGK.pixel, "PGK.pixel should be registered");
  if (withScene) {
    vm.runInContext(fs.readFileSync(SCENE, "utf8"), sandbox, { filename: SCENE });
    assert.ok(captured, "scene should call PGK.scene()");
  }
  return { sandbox, scene: captured };
}

function testRuntimePrimitives() {
  const { sandbox } = makeSandbox(false);
  const { create, DEFAULTS } = sandbox.PGK.pixel;

  const P = create({
    width: 64,
    height: 48,
    scale: 3,
    palette: { PAPER: "#FFFFFF", RED: "#FF0000", INK: "#111111" },
    style: { brand: "测试栏目", mark: "测", date: "二〇二七" },
  });
  assert.strictEqual(P.LW, 64);
  assert.strictEqual(P.LH, 48);
  assert.strictEqual(P.SCALE, 3);
  assert.strictEqual(P.C.PAPER, "#FFFFFF");
  assert.strictEqual(P.C.FAR, DEFAULTS.palette.FAR, "unset palette entries keep defaults");
  assert.strictEqual(P.STYLE.mark, "测");
  assert.strictEqual(DEFAULTS.style.mark, "观", "defaults must not be mutated");
  assert.strictEqual(DEFAULTS.palette.PAPER, "#F4EBD8");

  // deterministic hash, stable across toolkits
  const Q = create({});
  for (const [x, y] of [[0, 0], [1, 2], [37, 91], [-4, 12]]) {
    const h = P.hash(x, y);
    assert.ok(h >= 0 && h < 1);
    assert.strictEqual(h, Q.hash(x, y));
  }
  assert.notStrictEqual(P.hash(1, 2), P.hash(2, 1));

  // pixel snaps to integer coordinates and 1x1 rect
  const c = new MockContext(64, 48);
  P.px(c, 3.9, -1.2, "#FF0000");
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c.rects()[0])), ["rect", 3, -1, 1, 1, "#FF0000"]);

  // paper fills the logical canvas then adds sparse deterministic fibres
  c.clear();
  P.paper(c);
  const first = c.rects()[0];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(first)), ["rect", 0, 0, 64, 48, "#FFFFFF"]);
  assert.ok(c.rects().length > 1, "paper should add fibre pixels");
  const countA = c.rects().length;
  c.clear();
  P.paper(c);
  assert.strictEqual(c.rects().length, countA, "paper must be deterministic");

  // ordered-dither wash fades with distance from the ridge
  c.clear();
  P.wash(c, () => 10, "#111111", 0);
  const full = c.rects().length;
  c.clear();
  P.wash(c, () => 10, "#111111", 12);
  const faded = c.rects().length;
  assert.ok(full === 64 * 38, "full wash should cover ridge..bottom");
  assert.ok(faded > 0 && faded < full, "fade wash should thin out");
  assert.ok(c.rects().every((r) => r[2] >= 10 && r[2] < 22));

  // sun draws a red disc and a halo
  c.clear();
  P.sun(c, 20, 20, 3, 4);
  const colors = new Set(c.rects().map((r) => r[5]));
  assert.ok(colors.has("#FF0000"));
  assert.ok(colors.has(P.C.SUN_HALO));
  assert.ok(c.rects().some((r) => r[1] === 20 && r[2] === 20 && r[5] === "#FF0000"));

  // line is continuous: diagonal has one pixel per step
  c.clear();
  P.line(c, 1, 1, 6, 6, "#111111");
  assert.strictEqual(c.rects().length, 6);

  // vertical text + seal use the configured style/mark
  c.clear();
  P.vcol(c, "一二三，", 4, 6, 12, "#111111", 12);
  assert.strictEqual(c.texts().length, 4, "punctuation draws but does not consume a slot");
  c.clear();
  P.seal(c, 2, 2, 18);
  assert.strictEqual(c.rects()[0][5], P.C.RED);
  assert.ok(c.texts().some((t) => t[1] === "测" && t[5].includes("12px")));
  c.clear();
  P.header(c);
  const headerTexts = c.texts().map((t) => t[1]);
  assert.ok(headerTexts.includes("测试栏目"));
  assert.ok(headerTexts.includes("二〇二七"));

  // nearest-neighbor upscale and render()
  c.clear();
  P.lowCanvas().ctx.fillStyle = "#FFFFFF";
  P.render((ctx) => { P.px(ctx, 0, 0, "#FF0000"); }, c, 3);
  const img = c.images()[0];
  assert.ok(img, "render should blit the low canvas");
  assert.strictEqual(img[1], 0);
  assert.strictEqual(img[2], 0);
  assert.strictEqual(img[3], 64 * 3);
  assert.strictEqual(img[4], 48 * 3);
  assert.strictEqual(img[5], false, "imageSmoothingEnabled must be false");
  const lowCtx = img[6].getContext("2d");
  assert.ok(lowCtx.rects().some((r) => r[5] === "#FF0000"));
}

function testPixelCardsScene() {
  const { sandbox, scene } = makeSandbox(true);
  assert.strictEqual(scene.from, 0);
  assert.strictEqual(scene.to, 9);
  assert.strictEqual(typeof scene.draw, "function");
  assert.strictEqual(typeof sandbox.__drawCard, "function");
  assert.strictEqual(Object.keys(sandbox.__cards).length, 8);

  const seen = [];
  for (let page = 0; page < 9; page++) {
    const out = new MockCanvas();
    out.width = 1080;
    out.height = 1440;
    const outCtx = out.getContext("2d");
    scene.draw({ ctx: outCtx }, page);
    const img = outCtx.images().at(-1);
    assert.ok(img, `page ${page + 1} should blit a low canvas`);
    assert.strictEqual(img[1], 0);
    assert.strictEqual(img[2], 0);
    assert.strictEqual(img[3], 1080);
    assert.strictEqual(img[4], 1440);
    assert.strictEqual(img[5], false, "upscale must disable smoothing");
    const lowCtx = img[6].getContext("2d");
    assert.ok(lowCtx.rects().length > 5000, `page ${page + 1} should draw real pixel content`);
    assert.ok(lowCtx.texts().length >= 2, `page ${page + 1} should draw header/caption text`);
    seen.push({ rects: lowCtx.rects().length, texts: lowCtx.texts().length });
  }
  assert.ok(seen.every((s) => s.rects > 5000));
  assert.ok(new Set(seen.map((s) => s.rects)).size > 1, "pages should not be identical");
}

testRuntimePrimitives();
testPixelCardsScene();
console.log("pixel runtime tests: ok");
