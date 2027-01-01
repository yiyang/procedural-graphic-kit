/* PGK pixel-art runtime (browser, Canvas 2D)
 *
 * Turns the pixel-water-ink toolkit used by examples/pixel-art-cards into a
 * reusable scene primitive: a logical low-resolution canvas, pixel-exact
 * brushes, ordered dithering, deterministic noise, vertical type and seals,
 * then nearest-neighbor upscaling to the output canvas.
 *
 * Usage:
 *   const P = PGK.pixel.create({ width: 270, height: 360, palette: {...}, style: {...} });
 *   P.render((ctx) => { P.paper(ctx); P.sun(ctx, 196, 162, 23); ... }, outputCtx);
 */
(function (global) {
  "use strict";

  const PGK = global.PGK = global.PGK || {};

  const DEFAULT_PALETTE = {
    PAPER: "#F4EBD8", PAPER2: "#EBDFC8",
    INK: "#22231D", INK2: "#4A4A3F",
    FAR2: "#D2D5C1", FAR2_LINE: "#BAC0AB",
    FAR: "#BFCCBD", FAR_LINE: "#9BAE9E",
    MID: "#8AA392", MID_LINE: "#5F7C6B",
    NEAR: "#24302A", NEAR_LINE: "#111815",
    NEAR_CUN: "#1B2620", MID_CUN: "#7B957F",
    RED: "#C2482C", RED_D: "#9E3620",
    WARM: "#E0A24A", SUN_HALO: "#F1DBB8"
  };

  const DEFAULT_STYLE = {
    brand: "生活观察",
    mark: "观",
    date: "二〇二七·元旦"
  };

  const DEFAULT_BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  const DEFAULTS = {
    width: 270,
    height: 360,
    scale: 4,
    font: '"Fusion Pixel 12px Prop zh-Hans"',
    palette: DEFAULT_PALETTE,
    style: DEFAULT_STYLE,
    bayer: DEFAULT_BAYER
  };

  function create(options) {
    options = options || {};
    const LW = options.width || DEFAULTS.width;
    const LH = options.height || DEFAULTS.height;
    const SCALE = options.scale || DEFAULTS.scale;
    const C = Object.assign({}, DEFAULT_PALETTE, options.palette || {});
    const FONT = options.font || DEFAULTS.font;
    const STYLE = Object.assign({}, DEFAULT_STYLE, options.style || {});
    const BAYER = options.bayer || DEFAULT_BAYER;

    function hash(x, y) {
      let n = (x * 374761393 + y * 668265263) | 0;
      n = (n ^ (n >> 13)) * 1274126177;
      n = n ^ (n >> 16);
      return ((n >>> 0) % 100000) / 100000;
    }

    function px(c, x, y, col) {
      c.fillStyle = col;
      c.fillRect(x | 0, y | 0, 1, 1);
    }

    function lineFn(pts) {
      return function (x) {
        if (x <= pts[0][0]) return pts[0][1];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          if (x <= b[0]) {
            const t = (x - a[0]) / (b[0] - a[0]);
            return a[1] + (b[1] - a[1]) * t;
          }
        }
        return pts[pts.length - 1][1];
      };
    }

    /* 纸 */
    function paper(c) {
      c.fillStyle = C.PAPER;
      c.fillRect(0, 0, LW, LH);
      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < LW; x++) {
          const h = hash(x, y);
          if (h < 0.012) {
            px(c, x, y, C.PAPER2);
            if (hash(x + 7, y + 3) < 0.5) px(c, x + 1, y, C.PAPER2);
          }
        }
      }
    }

    /* 日轮：红日 + 晕 */
    function sun(c, cx, cy, r, halo) {
      const hh = halo === undefined ? 16 : halo;
      if (hh > 0) {
        for (let dy = -r - hh; dy <= r + hh; dy++) {
          for (let dx = -r - hh; dx <= r + hh; dx++) {
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d <= r + hh && d > r) {
              const q = 1 - (d - r) / hh;
              const p = q * q * 0.7;
              const th = (BAYER[(cy + dy) & 3][(cx + dx) & 3] + 0.5) / 16;
              if (p > th) px(c, cx + dx, cy + dy, C.SUN_HALO);
            }
          }
        }
      }
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy <= r * r) px(c, cx + dx, cy + dy, C.RED);
        }
      }
    }

    /* 月：弯月（右上亮） */
    function moon(c, cx, cy, r) {
      for (let dy = -r - 1; dy <= r + 1; dy++) {
        for (let dx = -r - 1; dx <= r + 1; dx++) {
          const d1 = dx * dx + dy * dy <= r * r;
          const d2 = (dx - r * 0.45) * (dx - r * 0.45) + (dy + r * 0.15) * (dy + r * 0.15) <= r * r * 0.86;
          if (d1 && !d2) px(c, cx + dx, cy + dy, C.INK);
        }
      }
    }

    /* 铺墨：从脊线向下，有序抖动，山脚化进纸里 */
    function wash(c, ridge, color, fade) {
      for (let x = 0; x < LW; x++) {
        const yt = Math.round(ridge(x));
        if (yt >= LH) continue;
        const end = fade > 0 ? Math.min(LH, yt + fade) : LH;
        for (let y = yt; y < end; y++) {
          if (fade > 0) {
            const p = 1 - (y - yt) / fade;
            const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
            if (p <= th) continue;
          }
          px(c, x, y, color);
        }
      }
    }

    function outline(c, ridge, color) {
      for (let x = 0; x < LW; x++) {
        const yt = Math.round(ridge(x));
        if (yt < LH) px(c, x, yt, color);
      }
    }

    /* 点苔 */
    function moss(c, ridge, color, step, seed) {
      for (let x = 2; x < LW - 2; x++) {
        const yt = Math.round(ridge(x));
        if (yt >= LH - 4) continue;
        if (hash(x, seed) < step) {
          px(c, x, yt - 1, color);
          if (hash(x + 11, seed + 3) < 0.35) px(c, x + 1, yt - 1, color);
          if (hash(x + 5, seed + 7) < 0.25) px(c, x, yt - 2, color);
        }
      }
    }

    /* 皴：山身上的短笔 */
    function cun(c, ridge, color, n, seed, x0, x1, depth) {
      for (let i = 0; i < n; i++) {
        const x = x0 + Math.floor(hash(i, seed) * (x1 - x0));
        const yt = Math.round(ridge(x));
        const y = yt + 6 + Math.floor(hash(i, seed + 1) * depth);
        if (y >= LH - 3) continue;
        const len = 2 + Math.floor(hash(i, seed + 2) * 3);
        const dir = hash(i, seed + 3) < 0.5 ? -1 : 1;
        for (let k = 0; k < len; k++) {
          px(c, x + dir * k, y + k * 2, color);
        }
      }
    }

    /* 精灵绘制：'.' 透明 */
    function sprite(c, rows, x0, y0, color) {
      for (let r = 0; r < rows.length; r++) {
        for (let x = 0; x < rows[r].length; x++) {
          if (rows[r][x] === "#") px(c, x0 + x, y0 + r, color);
        }
      }
    }

    const PINE = [
      ".....##.....",
      "....####....",
      "...######...",
      "....####....",
      "...######...",
      "..########..",
      "...######...",
      "..########..",
      ".##########.",
      "..########..",
      ".##########.",
      "############",
      ".....##.....",
      ".....##.....",
      ".....##.....",
      ".....##....."
    ];

    function pine(c, cx, topY, color) {
      const w = PINE[0].length;
      sprite(c, PINE, Math.round(cx - w / 2), topY, color);
    }

    /* 风松：整体右倾的松（逐行错位） */
    function pineLeaning(c, cx, topY, color, lean) {
      const w = PINE[0].length;
      const hgt = PINE.length;
      for (let r = 0; r < hgt; r++) {
        const t = (hgt - 1 - r) / (hgt - 1);   // 顶部 1 → 根 0
        const shift = Math.round(lean * t * t * 8);
        for (let x = 0; x < w; x++) {
          if (PINE[r][x] === "#") px(c, Math.round(cx - w / 2) + x + shift, topY + r, color);
        }
      }
    }

    /* 鸟 */
    function bird(c, x, y, color, size) {
      if (size >= 5) {
        px(c, x, y, color); px(c, x + 1, y + 1, color); px(c, x + 2, y + 1, color); px(c, x + 3, y, color);
        px(c, x - 1, y - 1, color); px(c, x + 4, y - 1, color);
      } else {
        px(c, x, y, color); px(c, x + 1, y + 1, color); px(c, x + 2, y, color);
      }
    }

    /* 竖排一列 */
    function vcol(c, str, x, yTop, size, color, step) {
      c.save();
      c.font = size + 'px ' + FONT;
      c.textBaseline = "top";
      c.textAlign = "left";
      c.fillStyle = color;
      let y = yTop;
      for (const ch of str) {
        if (ch === "，" || ch === "。" || ch === "、" || ch === "；") {
          c.fillText(ch, x + size * 0.5, y - size * 0.72);
        } else if (ch === " ") {
          // 空格留白
        } else {
          c.fillText(ch, x, y);
        }
        y += (step || size) * (/[A-Za-z0-9]/.test(ch) ? 0.66 : 1);
      }
      c.restore();
    }

    function hline(c, str, x, yTop, size, color, align) {
      c.save();
      c.font = size + 'px ' + FONT;
      c.textBaseline = "top";
      c.textAlign = align || "left";
      c.fillStyle = color;
      c.fillText(str, x, yTop);
      c.restore();
    }

    function seal(c, x, y, s) {
      c.fillStyle = C.RED;
      c.fillRect(x, y, s, s);
      c.fillStyle = C.PAPER;
      c.font = "12px " + FONT;
      c.textBaseline = "top";
      c.textAlign = "center";
      c.fillText(STYLE.mark, x + s / 2, y + 3);
    }

    /* 页眉 */
    function header(c) {
      hline(c, STYLE.brand, 20, 12, 12, C.INK, "left");
      hline(c, STYLE.date, LW - 20, 12, 12, C.INK2, "right");
    }

    /* 题款：多列竖排（自左向右），末列下方落印 */
    function textBlock(c, cols, x0, yTop, size, step, colStep, sealOn) {
      let lastX = x0, lastY = yTop;
      cols.forEach((s, i) => {
        const x = x0 + i * colStep;
        vcol(c, s, x, yTop, size, C.INK, step);
        lastX = x;
        lastY = yTop + s.length * step;
      });
      if (sealOn !== false) {
        let sy = lastY + 6;
        if (sy + 18 > LH - 96) sy = LH - 96 - 18;
        seal(c, lastX, sy, 18);
      }
    }

    /* 亭 */
    const PAV = [
      "....#....",
      "...###...",
      "..#####..",
      "#########",
      ".#.....#.",
      ".#.....#.",
      ".#.....#.",
      "#########"
    ];
    function pavilion(c, cx, baseY, color) {
      const w = PAV[0].length;
      sprite(c, PAV, Math.round(cx - w / 2), baseY - PAV.length, color);
    }

    /* 水纹短线 */
    function ripple(c, x, y, len, color) {
      for (let i = 0; i < len; i++) px(c, x + i, y, color);
    }

    /* 一组水纹（三道） */
    function rippleGroup(c, x, y, len, color) {
      ripple(c, x, y, len, color);
      ripple(c, x + 2, y + 2, Math.max(2, len - 2), color);
      ripple(c, x - 1, y + 4, Math.max(2, len - 3), color);
    }

    /* 孤舟 */
    function boat(c, x, y) {
      px(c, x, y - 1, C.NEAR_LINE); px(c, x + 13, y - 1, C.NEAR_LINE);
      for (let i = 0; i < 14; i++) px(c, x + i, y, C.NEAR_LINE);
      for (let i = 1; i < 13; i++) px(c, x + i, y + 1, C.NEAR_LINE);
      for (let i = 2; i < 12; i++) px(c, x + i, y + 2, C.NEAR_LINE);
      for (let i = 4; i < 10; i++) px(c, x + i, y + 3, C.NEAR_LINE);
      for (let i = 4; i < 8; i++) {
        px(c, x + i, y - 1, C.NEAR_LINE);
        px(c, x + i, y - 2, C.NEAR_LINE);
      }
      px(c, x - 5, y + 5, C.MID_LINE); px(c, x - 4, y + 5, C.MID_LINE); px(c, x - 3, y + 5, C.MID_LINE);
      px(c, x + 8, y + 5, C.MID_LINE); px(c, x + 9, y + 5, C.MID_LINE); px(c, x + 10, y + 5, C.MID_LINE);
      px(c, x + 1, y + 7, C.MID_LINE); px(c, x + 2, y + 7, C.MID_LINE);
    }

    /* 帆船：一点白帆 */
    function sail(c, x, y, h, color) {
      // 桅杆
      for (let i = 0; i < h; i++) px(c, x, y - i, color);
      // 帆（三角）
      for (let i = 0; i < h - 1; i++) {
        const wd = Math.round((i * (h * 0.55)) / (h - 1));
        for (let k = 1; k <= wd; k++) px(c, x + k, y - i - 1, C.PAPER);
      }
      // 船身
      for (let i = -1; i <= 3; i++) px(c, x + i, y + 1, color);
      for (let i = 0; i <= 2; i++) px(c, x + i, y + 2, color);
    }

    /* 腰云/雾：把一片擦成云气 */
    function waistCloud(c, x0, x1, yc, half) {
      for (let x = x0; x < x1; x++) {
        for (let y = yc - half; y <= yc + half; y++) {
          const p = 1 - Math.abs(y - yc) / (half + 1);
          const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
          if (p * 0.9 > th) px(c, x, y, C.PAPER);
        }
      }
    }

    /* 云：一团有轮廓的云（纸白 + 淡青边） */
    function cloud(c, cx, cy, w, h, edge) {
      for (let dy = -h; dy <= h; dy++) {
        for (let dx = -w; dx <= w; dx++) {
          const e = (dx * dx) / (w * w) + (dy * dy) / (h * h * 0.55);
          const top = Math.sin(dx * 0.12 + cy) * 1.6;
          if (e <= 1 - (top / (h + 1))) {
            const th = (BAYER[(cy + dy) & 3][(cx + dx) & 3] + 0.5) / 16;
            if (e > 0.72 && th < 0.5) continue;
            px(c, cx + dx, cy + dy, C.PAPER);
            if (edge && e > 0.92) px(c, cx + dx, cy + dy, edge);
          }
        }
      }
    }

    /* 瀑布 */
    function waterfall(c, x0, x1, yTop, yBot, mode) {
      const cx = Math.round((x0 + x1) / 2);
      for (let y = yTop; y <= yBot; y++) {
        for (let x = x0; x <= x1; x++) {
          if (mode === 'fade' && y > yBot - 6) {
            const p = (yBot - y + 1) / 6;
            const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
            if (p < th) continue;
          }
          let col = C.PAPER;
          const edge = x === x0 || x === x1;
          const r = hash(x * 7 + 1, y * 3 + 2);
          if (!edge && r < 0.2) col = C.FAR;
          else if (!edge && r > 0.93) col = C.FAR_LINE;
          px(c, x, y, col);
        }
      }
      if (mode === 'splash') {
        px(c, x0 - 1, yBot - 2, C.FAR); px(c, x1 + 1, yBot - 3, C.FAR);
        px(c, x0 - 2, yBot + 1, C.FAR); px(c, x1 + 2, yBot + 1, C.FAR);
        px(c, x0 - 3, yBot + 2, C.FAR); px(c, x1 + 1, yBot + 3, C.FAR);
        px(c, cx - 5, yBot + 2, C.FAR); px(c, cx + 4, yBot + 2, C.FAR);
        ripple(c, cx - 7, yBot + 3, 9, C.FAR);
        ripple(c, cx + 2, yBot + 5, 7, C.FAR);
        ripple(c, cx - 4, yBot + 7, 5, C.FAR);
        return;
      }
    }

    function lowCanvas() {
      if (typeof document === "undefined" || !document.createElement) {
        throw new Error("PGK.pixel: lowCanvas() needs a browser document");
      }
      const canvas = document.createElement("canvas");
      canvas.width = LW;
      canvas.height = LH;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      return { canvas, ctx };
    }

    function upscale(outCtx, low, scale) {
      const s = scale || SCALE;
      outCtx.imageSmoothingEnabled = false;
      outCtx.drawImage(low, 0, 0, LW * s, LH * s);
    }

    /* Draw a page at logical resolution and blit it with nearest-neighbor scaling. */
    function render(draw, outCtx, scale) {
      const low = lowCanvas();
      draw(low.ctx, low.canvas);
      upscale(outCtx, low.canvas, scale);
    }

    return {
      LW, LH, SCALE, C, FONT, STYLE, BAYER,
      hash, px, lineFn, paper, sun, moon, wash, outline, moss, cun,
      sprite, pine, pineLeaning, bird, vcol, hline, seal, header, textBlock,
      pavilion, ripple, rippleGroup, boat, sail, waistCloud, cloud, waterfall,
      PINE, PAV,
      lowCanvas, upscale, render,
      /* draw a Bresenham pixel line in logical coordinates */
      line(c, x0, y0, x1, y1, color) {
        x0 = Math.round(x0); y0 = Math.round(y0);
        x1 = Math.round(x1); y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
        const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        for (;;) {
          px(c, x0, y0, color);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
      }
    };
  }

  PGK.pixel = { create, DEFAULTS };
})(typeof window !== "undefined" ? window : globalThis);
