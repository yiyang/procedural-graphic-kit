/* PGK browser runtime: paints a static Canvas 2D scene, one frame per slide.
 *
 * A scene registers itself with:
 *   PGK.scene({ from: 0, to: 5, draw(ctx, t) { ... } })
 * and may draw directly on ctx, or call PGK.drawOps(ctx, ops) with the JSON
 * operation list emitted by the built-in Python layout engine.
 */
(function () {
  "use strict";

  const FONTS = {
    serif: '"Noto Serif CJK SC", "Songti SC", "STSong", serif',
    sans: '"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    mono: '"DejaVu Sans Mono", "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace',
  };

  const state = {
    canvas: null,
    ctx: null,
    width: 1080,
    height: 1440,
    bg: "#F4EEE2",
    scene: null,
    assets: {},
    assetsReady: null,
    logo: null,
    logoW: 150,
    logoRight: 60,
    logoTop: 54,
  };

  function init(opts) {
    opts = opts || {};
    state.width = opts.width || 1080;
    state.height = opts.height || 1440;
    state.bg = opts.bg || "#F4EEE2";
    const cv = document.getElementById("stage");
    cv.width = state.width;
    cv.height = state.height;
    cv.style.width = state.width + "px";
    cv.style.height = state.height + "px";
    state.canvas = cv;
    state.ctx = cv.getContext("2d", { alpha: false });
    clear();
    return state;
  }

  function clear() {
    const ctx = state.ctx;
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = state.bg;
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.restore();
  }

  function loadAssets(assets) {
    state.assets = {};
    const entries = Object.entries(assets || {});
    if (!entries.length) {
      state.assetsReady = Promise.resolve(state.assets);
      return;
    }
    const jobs = entries.map(([key, src]) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => { state.assets[key] = img; resolve(); };
      img.onerror = () => reject(new Error("PGK asset failed to load: " + key + " (" + src + ")"));
      img.src = src;
    }));
    state.assetsReady = Promise.all(jobs).then(() => state.assets);
  }

  function scene(def) {
    state.scene = def || {};
    loadAssets(state.scene.assets);
    if (def && def.bg) state.bg = def.bg;
    if (def && def.logo) {
      // Optional scene-level logo: { uri, width, right, top }
      state.logo = null;
      state.logoW = def.logo.width || state.logoW;
      state.logoRight = def.logo.right == null ? state.logoRight : def.logo.right;
      state.logoTop = def.logo.top == null ? state.logoTop : def.logo.top;
      if (def.logo.uri) {
        const img = new Image();
        img.src = def.logo.uri;
        img.onload = () => { state.logo = img; };
      }
    }
  }

  function pageCount() {
    const sc = state.scene;
    if (!sc) return 0;
    if (typeof sc.pages === "number") return sc.pages;
    if (typeof sc.to === "number") return Math.max(0, Math.ceil(sc.to - (sc.from || 0)));
    return 0;
  }

  async function setLogo(uri, width, right, top, alpha) {
    if (!uri) {
      state.logo = null;
      return false;
    }
    state.logoW = width || state.logoW;
    state.logoRight = right == null ? state.logoRight : right;
    state.logoTop = top == null ? state.logoTop : top;
    state.logoAlpha = alpha == null ? 0.94 : alpha;
    await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => { state.logo = img; resolve(true); };
      img.onerror = () => reject(new Error("logo failed to load"));
      img.src = uri;
    });
    return true;
  }

  function paint(ctx, theme) {
    if (theme === "tech") {
      // top-left blue glow
      let g = ctx.createRadialGradient(120, 30, 0, 120, 30, 1000);
      g.addColorStop(0, "rgba(54,140,255,0.15)");
      g.addColorStop(0.5, "rgba(30,80,170,0.05)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.restore();
      // bottom-right warm glow
      let g2 = ctx.createRadialGradient(1020, 1400, 0, 1020, 1400, 760);
      g2.addColorStop(0, "rgba(255,170,80,0.07)");
      g2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.restore();
      // dot grid
      ctx.save();
      ctx.fillStyle = "rgba(125,175,235,0.07)";
      for (let y = 36; y < state.height; y += 36) {
        for (let x = 36; x < state.width; x += 36) {
          ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
        }
      }
      ctx.restore();
    }
  }

  function drawLogo(ctx) {
    const im = state.logo;
    if (!im || !im.complete || !im.naturalWidth) return;
    const w = state.logoW;
    const h = w * im.naturalHeight / im.naturalWidth;
    ctx.save();
    ctx.globalAlpha = state.logoAlpha == null ? 0.94 : state.logoAlpha;
    ctx.drawImage(im, state.width - state.logoRight - w, state.logoTop, w, h);
    ctx.restore();
  }

  function drawOps(ctx, ops) {
    for (const o of ops) {
      if (o.k === "t") {
        ctx.save();
        if (o.alpha != null) ctx.globalAlpha = o.alpha;
        ctx.font = (o.weight || 400) + " " + (o.size || 28) + "px " +
          (FONTS[o.family] || FONTS.sans);
        ctx.textAlign = o.align || "left";
        ctx.textBaseline = "alphabetic";
        if (o.ls && "letterSpacing" in ctx) ctx.letterSpacing = o.ls + "px";
        if (o.glow) {
          ctx.shadowColor = o.glowColor || o.color || "#000";
          ctx.shadowBlur = o.glow;
        }
        ctx.fillStyle = o.color || "#000";
        ctx.fillText(o.s, o.x, o.y);
        ctx.restore();
      } else if (o.k === "r") {
        ctx.save();
        if (o.alpha != null) ctx.globalAlpha = o.alpha;
        ctx.beginPath();
        const r = Math.min(o.radius || 0, Math.min(o.w, o.h) / 2);
        if (r > 0 && ctx.roundRect) ctx.roundRect(o.x, o.y, o.w, o.h, r);
        else ctx.rect(o.x, o.y, o.w, o.h);
        if (o.fill) {
          ctx.fillStyle = o.fill;
          ctx.fill();
        }
        if (o.stroke) {
          ctx.strokeStyle = o.stroke;
          ctx.lineWidth = o.sw || 1;
          ctx.stroke();
        }
        ctx.restore();
      } else if (o.k === "l") {
        ctx.save();
        if (o.alpha != null) ctx.globalAlpha = o.alpha;
        ctx.strokeStyle = o.color || "#000";
        ctx.lineWidth = o.w || 1;
        if (o.dash) ctx.setLineDash(o.dash);
        ctx.beginPath();
        ctx.moveTo(o.x1, o.y1);
        ctx.lineTo(o.x2, o.y2);
        ctx.stroke();
        ctx.restore();
      } else if (o.k === "c") {
        ctx.save();
        if (o.alpha != null) ctx.globalAlpha = o.alpha;
        if (o.glow) {
          ctx.shadowColor = o.fill || o.stroke || "#fff";
          ctx.shadowBlur = o.glow;
        }
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        if (o.fill) {
          ctx.fillStyle = o.fill;
          ctx.fill();
        }
        if (o.stroke) {
          ctx.strokeStyle = o.stroke;
          ctx.lineWidth = o.sw || 1;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function frame(t) {
    if (state.scene) {
      clear();
      const D = {
        ctx: state.ctx,
        width: state.width,
        height: state.height,
        assets: state.assets,
        imgs: state.assets,
      };
      if (typeof state.scene.draw === "function") state.scene.draw(D, t);
      drawLogo(state.ctx);
    }
    return true;
  }

  function ready() {
    return state.assetsReady || Promise.resolve(state.assets);
  }

  window.PGK = {
    init,
    scene,
    frame,
    paint,
    drawOps,
    setLogo,
    pageCount,
    ready,
    state,
  };
  window.renderFrame = frame;
  window.captureFrame = function (q) {
    return state.canvas.toDataURL("image/jpeg", q || 0.92);
  };
  window.__pgkPageCount = pageCount;
})();