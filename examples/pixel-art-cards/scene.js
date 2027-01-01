/* 小红书式九页像素水墨卡｜1080×1440
   —— 不是把图上滤镜，而是先在 270×360 逻辑画布上用像素画：
      纸、日/月、山脊线、铺墨、皴、苔、松、鸟、亭、舟、瀑布、题款、印，
      再以最近邻 ×4 放大到 1080×1440。
   换选题先改 PIXEL_STYLE 三个值，再替换下面各页的数据和题款。
   依赖字体：Fusion Pixel 12px Prop zh-Hans（安装说明见 README.md）。 */
const PIXEL_STYLE = {
  brand: "生活观察",
  mark: "观",
  date: "二〇二七·元旦"
};

/* 像素水墨九宫格｜公共笔法
   逻辑画布 270×360，×4 最近邻放大到 1080×1440。
   先立轮廓，再铺墨，最后点景。 */
(function () {
  const LW = 270, LH = 360;

  const C = {
    PAPER: "#F4EBD8", PAPER2: "#EBDFC8",
    INK: "#22231D", INK2: "#4A4A3F",
    FAR2: "#D2D5C1", FAR2_LINE: "#BAC0AB",
    FAR: "#BFCCBD", FAR_LINE: "#9BAE9E",
    MID: "#8AA392", MID_LINE: "#5F7C6B",
    NEAR: "#24302A", NEAR_LINE: "#111815",
    NEAR_CUN: "#1B2620", MID_CUN: "#7B957F",
    RED: "#C2482C", RED_D: "#9E3620",
    WARM: "#E0A24A"
  };
  const FONT = '"Fusion Pixel 12px Prop zh-Hans"';

  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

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
            if (p > th) px(c, cx + dx, cy + dy, "#F1DBB8");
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
    c.fillText(PIXEL_STYLE.mark, x + s / 2, y + 3);
  }

  /* 页眉 */
  function header(c) {
    hline(c, PIXEL_STYLE.brand, 20, 12, 12, C.INK, "left");
    hline(c, PIXEL_STYLE.date, 250, 12, 12, C.INK2, "right");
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
      if (sy + 18 > 264) sy = 264 - 18;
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

  window.LIB = {
    LW, LH, C, FONT, BAYER, hash, px, lineFn, paper, sun, moon, wash, outline, moss, cun,
    sprite, pine, pineLeaning, bird, vcol, hline, seal, header, textBlock, pavilion,
    ripple, rippleGroup, boat, sail, waistCloud, cloud, waterfall, PINE, PAV
  };
})();


(function () {
  const L = window.LIB;
  const { LW, LH, C, BAYER, px, hash, lineFn, paper, sun, moon, wash, outline, moss, cun,
    sprite, pine, pineLeaning, bird, vcol, hline, seal, header, textBlock, pavilion,
    ripple, rippleGroup, boat, sail, waistCloud, cloud, waterfall } = L;

  const cards = window.__cards = {};

  /* 山径：按点列插值出中线的路 */
  function trailX(pts, y) {
    if (y >= pts[0][1]) return pts[0][0];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (y <= a[1] && y >= b[1]) {
        const t = (a[1] - y) / (a[1] - b[1]);
        return a[0] + (b[0] - a[0]) * t;
      }
    }
    return pts[pts.length - 1][0];
  }

  function trail(c, pts, wB, wT, col) {
    const y0 = pts[0][1], y1 = pts[pts.length - 1][1];
    for (let y = y1; y <= y0; y++) {
      const t = (y0 - y) / (y0 - y1);
      const w = wB + (wT - wB) * t;
      const xc = Math.round(trailX(pts, y));
      const r = Math.ceil(w);
      for (let dx = -r; dx <= r; dx++) {
        const q = Math.abs(dx) / w;
        if (q > 1) continue;
        if (q > 0.72) {
          const th = (BAYER[y & 3][(xc + dx) & 3] + 0.5) / 16;
          if (th < ((q - 0.72) / 0.28) * 0.85) continue;
        }
        px(c, xc + dx, y, col);
      }
    }
  }

  /* ---------------------------------------------------------- 02
     最后一天，／没做完的事，／先放一放。   —— 山径入雾 */
  cards[2] = function (c) {
    paper(c);

    // 极远：右后方的大山（淡到快没有）
    const far2Pts = [[132, 246], [150, 226], [166, 208], [182, 196], [200, 190], [218, 198], [236, 212], [252, 218], [270, 222]];
    const far2Y = function (x) { return x < 132 ? 361 : lineFn(far2Pts)(x); };
    wash(c, far2Y, C.FAR2, 32);
    outline(c, far2Y, C.FAR2_LINE);

    // 远山
    const farPts = [[0, 244], [26, 236], [52, 243], [80, 232], [108, 240], [136, 232], [164, 224], [192, 218], [220, 224], [246, 232], [270, 226]];
    const farY = lineFn(farPts);
    wash(c, farY, C.FAR, 44);
    outline(c, farY, C.FAR_LINE);

    // 中山
    const midPts = [[0, 270], [24, 264], [52, 268], [80, 260], [108, 266], [136, 258], [164, 264], [192, 258], [220, 266], [246, 260], [270, 266]];
    const midY = lineFn(midPts);
    wash(c, midY, C.MID, 26);
    outline(c, midY, C.MID_LINE);

    // 近坡：整幅脚下
    const nearPts = [[0, 310], [30, 302], [60, 303], [90, 296], [120, 298], [150, 291], [180, 287], [210, 291], [240, 287], [270, 293]];
    const nearY = lineFn(nearPts);
    wash(c, nearY, C.NEAR, 0);
    outline(c, nearY, C.NEAR_LINE);

    moss(c, farY, C.FAR_LINE, 0.05, 13);
    moss(c, midY, C.MID_LINE, 0.06, 29);
    moss(c, nearY, C.NEAR_LINE, 0.13, 41);

    cun(c, nearY, C.NEAR_CUN, 42, 7, 4, 266, 52);
    cun(c, midY, C.MID_CUN, 22, 11, 20, 250, 24);

    // 山径：脚下起，斜里往上，翻过坡脊，一路细进雾里
    const trailPts = [[112, 360], [128, 348], [120, 336], [140, 326], [150, 314], [142, 306], [158, 300], [172, 294], [184, 286], [198, 278], [208, 270], [214, 264]];
    trail(c, trailPts, 9, 2, C.PAPER);

    // 雾：把路头吃掉
    waistCloud(c, 96, 150, 268, 5);

    // 点景
    pine(c, 40, Math.round(nearY(40)) + 2 - L.PINE.length, C.NEAR_LINE);
    pine(c, 62, Math.round(nearY(62)) + 2 - (L.PINE.length - 3), C.NEAR_LINE);
    pavilion(c, 216, Math.round(midY(216)) + 1, C.NEAR_LINE);

    const geese = [[150, 118], [162, 112], [174, 106], [186, 100], [198, 94]];
    geese.forEach((g, i) => bird(c, g[0], g[1], C.INK, i % 2 ? 5 : 2));

    header(c);
    textBlock(c, ["最后一天，", "没做完的事，", "先放一放。"], 22, 40, 24, 26, 36);
  };

  /* ---------------------------------------------------------- 03
     风从远处来，／一场山雨／扑面而来。   —— 巨浪 */
  function foam(c, ridge, x0, x1, n, seed) {
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.floor(hash(i, seed) * (x1 - x0));
      const y = Math.round(ridge(x));
      const s = hash(i, seed + 1);
      px(c, x, y - 1, C.PAPER);
      if (s < 0.6) px(c, x + 1, y - 1, C.PAPER);
      if (s < 0.35) px(c, x, y - 2, C.PAPER);
      if (s < 0.22) { px(c, x + 1, y, C.PAPER); px(c, x + 1, y + 1, C.PAPER); }
      if (s < 0.08) { px(c, x + 2, y + 2, C.PAPER); px(c, x + 2, y + 3, C.PAPER); }
    }
  }

  /* 水纹：一行行断断续续的横笔 */
  function waterTex(c, ridge, color, x0, x1, step, seed) {
    for (let y = 0; y < LH; y += step) {
      for (let bx = x0; bx < x1; bx += 5) {
        if (hash(bx, y + seed) < 0.5) {
          const len = 3 + Math.floor(hash(bx + 3, y + seed + 1) * 3);
          for (let i = 0; i < len; i++) {
            const x = bx + i;
            if (x <= LW && y > Math.round(ridge(x)) + 4) px(c, x, y, color);
          }
        }
      }
    }
  }

  function fillPoly(c, pts, color) {
    let minY = 1e9, maxY = -1e9;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          const t = (y - a[1]) / (b[1] - a[1]);
          xs.push(a[0] + (b[0] - a[0]) * t);
        }
      }
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x <= Math.round(xs[k + 1]); x++) px(c, x, y, color);
      }
    }
  }

  function insidePoly(pts, x, y) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  /* 沿折线撒一层白（浪沫） */
  function foamLine(c, pts, band, prob, seed) {
    let n = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t <= len; t += 0.6) {
        const x = a[0] + (b[0] - a[0]) * t / len;
        const y = a[1] + (b[1] - a[1]) * t / len;
        for (let dy = -band; dy <= band; dy++) {
          for (let dx = -band; dx <= band; dx++) {
            const d = Math.hypot(dx, dy);
            if (d > band) continue;
            const h = hash((x + dx * 13) | 0, (y + dy * 7 + (n * 3)) | 0);
            if (h < prob * (1 - d / (band + 1))) px(c, Math.round(x + dx), Math.round(y + dy), C.PAPER);
          }
        }
        n++;
      }
    }
  }

  function polyline(c, pts, color) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const steps = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2 + 1;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        px(c, Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), color);
      }
    }
  }

  function blob(c, cx, cy, r, col) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= r - 0.2 || (d <= r + 0.4 && hash((cx + dx) | 0, (cy + dy) | 0) < 0.5)) px(c, Math.round(cx + dx), Math.round(cy + dy), col || C.PAPER);
      }
    }
  }

  function foamFinger(c, pts, r0, r1) {
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t <= len; t += 0.5) {
        const u = (acc + t) / total;
        blob(c, a[0] + (b[0] - a[0]) * t / len, a[1] + (b[1] - a[1]) * t / len, r0 + (r1 - r0) * u, C.PAPER);
      }
      acc += len;
    }
  }

  /* 海水纹：一行行半圆鳞纹，只画在多边形里 */
  function seaPattern(c, poly, color, x0, x1, y0, y1, r) {
    let row = 0;
    for (let y = y0; y <= y1; y += Math.round(r * 1.15), row++) {
      const off = row % 2 ? r : 0;
      for (let x = x0 - 2 * r + off; x <= x1 + r; x += 2 * r) {
        for (let k = 0; k < 2; k++) {
          const rr = r - k * 2;
          for (let a = Math.PI; a <= Math.PI * 2 + 0.01; a += 0.06) {
            const xx = Math.round(x + Math.cos(a) * rr);
            const yy = Math.round(y + Math.sin(a) * rr);
            if (insidePoly(poly, xx, yy)) px(c, xx, yy, color);
          }
        }
      }
    }
  }

  /* 墨云：一堆圆团叠出来，边缘散成点 */
  function puff(c, cx, cy, r, col, edgeCol) {
    for (let dy = -r - 4; dy <= r + 4; dy++) {
      for (let dx = -r - 4; dx <= r + 4; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= r) px(c, cx + dx, cy + dy, col);
        else if (d <= r + 3 && hash(cx + dx * 3, cy + dy * 5) < 0.32 - (d - r) * 0.08) px(c, cx + dx, cy + dy, edgeCol || col);
      }
    }
  }

  cards[3] = function (c) {
    paper(c);

    // 远山
    const far2Pts = [[120, 246], [140, 232], [160, 222], [180, 214], [200, 218], [222, 228], [246, 232], [270, 236]];
    const far2Y = function (x) { return x < 120 ? 361 : lineFn(far2Pts)(x); };
    wash(c, far2Y, C.FAR2, 30);
    outline(c, far2Y, C.FAR2_LINE);

    const farPts = [[0, 252], [30, 244], [60, 252], [90, 240], [120, 248], [150, 240], [180, 232], [210, 238], [240, 230], [270, 236]];
    const farY = lineFn(farPts);
    wash(c, farY, C.FAR, 42);
    outline(c, farY, C.FAR_LINE);

    // 中山
    const midPts = [[0, 280], [24, 274], [52, 278], [82, 268], [112, 274], [142, 266], [172, 272], [202, 264], [232, 272], [256, 266], [270, 272]];
    const midY = lineFn(midPts);
    wash(c, midY, C.MID, 24);
    outline(c, midY, C.MID_LINE);

    // 近坡：右下角一壁
    const nearPts = [[160, 360], [174, 344], [190, 330], [206, 318], [224, 306], [242, 296], [258, 290], [270, 288]];
    const nearY = function (x) { return x < 160 ? 361 : lineFn(nearPts)(x); };
    wash(c, nearY, C.NEAR, 0);
    outline(c, nearY, C.NEAR_LINE);

    moss(c, farY, C.FAR_LINE, 0.05, 15);
    moss(c, midY, C.MID_LINE, 0.06, 27);
    cun(c, nearY, C.NEAR_CUN, 26, 9, 170, 268, 46);
    cun(c, midY, C.MID_CUN, 20, 12, 16, 250, 24);

    // 墨云：自右上压过来
    const puffs = [
      [152, 118, 22], [186, 100, 30], [224, 92, 34], [258, 104, 30], [282, 124, 28],
      [140, 140, 20], [172, 132, 26], [210, 128, 30], [244, 136, 28], [274, 148, 26],
      [128, 156, 16], [160, 156, 18], [196, 154, 22], [232, 158, 22]
    ];
    puffs.forEach(p => puff(c, p[0], p[1], p[2], C.NEAR, C.NEAR));
    // 云肚子：稀一点，透出纸
    for (let x = 120; x < 270; x++) {
      for (let y = 150; y < 196; y++) {
        if (insidePuff(puffs, x, y)) continue;
        const p = 1 - (y - 150) / 46;
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if (p * 0.55 > th) px(c, x, y, C.NEAR);
      }
    }
    // 云边的亮：一层淡青勾边
    for (let x = 122; x < 270; x++) {
      for (let y = 60; y < 170; y++) {
        const here = insidePuff(puffs, x, y);
        if (here && !insidePuff(puffs, x, y - 2) && hash(x, y) < 0.7) px(c, x, y, C.MID_LINE);
      }
    }

    // 雨脚：斜斜的
    for (let i = 0; i < 90; i++) {
      const x = 118 + Math.floor(hash(i, 31) * 150);
      const y = 172 + Math.floor(hash(i, 32) * 60);
      const len = 4 + Math.floor(hash(i, 33) * 4);
      for (let k = 0; k < len; k++) px(c, x - Math.round(k * 0.45), y + k, C.MID_LINE);
    }

    // 惊起的鸟
    [[40, 150], [50, 143], [62, 138], [72, 132]].forEach((g, i) => bird(c, g[0], g[1], C.INK, i % 2 ? 5 : 2));
    [[96, 176], [84, 182]].forEach((g, i) => bird(c, g[0], g[1], C.INK, 2));

    // 近坡上的松
    pine(c, 236, Math.round(nearY(236)) - L.PINE.length + 2, C.NEAR_LINE);
    pine(c, 252, Math.round(nearY(252)) - L.PINE.length + 4, C.NEAR_LINE);

    // 脚下水面的乱纹
    const waves = [[14, 318, 8], [40, 330, 6], [70, 320, 7], [24, 344, 6], [58, 346, 5], [96, 336, 7], [120, 348, 5], [132, 322, 6], [88, 310, 5], [6, 336, 5]];
    waves.forEach((g, i) => rippleGroup(c, g[0], g[1], g[2], i % 2 ? C.MID_LINE : C.FAR_LINE));
    boat(c, 52, 302);

    header(c);
    textBlock(c, ["风从远处来，", "一场山雨", "扑面而来。"], 22, 40, 24, 26, 36);
  };

  function insidePuff(puffs, x, y) {
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const dx = x - p[0], dy = y - p[1];
      if (dx * dx + dy * dy <= p[2] * p[2]) return true;
    }
    return false;
  }

  /* ---------------------------------------------------------- 04
     好在我也没那么慌张，／没那么慌张，／能做的，／性格都帮我做了。   —— 中流之岩 */
  cards[4] = function (c) {
    paper(c);
    sun(c, 178, 118, 20);

    // 极远：右后方的一抹
    const far2Pts = [[150, 288], [168, 262], [184, 244], [200, 232], [216, 236], [232, 248], [250, 254], [270, 258]];
    const far2Y = function (x) { return x < 150 ? 361 : lineFn(far2Pts)(x); };
    wash(c, far2Y, C.FAR2, 28);
    outline(c, far2Y, C.FAR2_LINE);

    // 远山：只在右半
    const farPts = [[132, 300], [156, 286], [180, 278], [204, 284], [228, 276], [252, 282], [270, 278]];
    const farY = function (x) { return x < 132 ? 361 : lineFn(farPts)(x); };
    wash(c, farY, C.FAR, 34);
    outline(c, farY, C.FAR_LINE);

    // 水面：一条浅浅的水平线，往下是留白
    for (let x = 0; x < 140; x++) {
      const y = 300 + Math.round(Math.sin(x * 0.18) * 1.2);
      if (hash(x, 5) < 0.85) px(c, x, y, C.FAR_LINE);
    }

    // 巨石：一壁立在水里
    const rockEdge = [[138, 360], [146, 338], [154, 318], [164, 304], [170, 290], [178, 280], [184, 266], [192, 256], [199, 262], [206, 274], [212, 288], [222, 296], [230, 312], [238, 330], [246, 360]];
    fillPoly(c, rockEdge, C.NEAR);
    polyline(c, rockEdge.slice(1), C.NEAR_LINE);

    // 斧劈皴：岩面上的亮线
    for (let i = 0; i < 26; i++) {
      const x = 158 + Math.floor(hash(i, 61) * 92);
      const y = 278 + Math.floor(hash(i, 62) * 76);
      if (!insidePoly(rockEdge, x, y)) continue;
      const len = 3 + Math.floor(hash(i, 63) * 7);
      for (let k = 0; k < len; k++) {
        if (insidePoly(rockEdge, x + k, y + Math.round(k * 0.5))) px(c, x + k, y + Math.round(k * 0.5), "#465B50");
      }
    }
    // 苔点
    for (let x = 180; x < 214; x++) {
      if (hash(x, 71) < 0.3) {
        let y = 250;
        while (y < 300 && !insidePoly(rockEdge, x, y)) y++;
        px(c, x, y - 1, C.NEAR_LINE);
        if (hash(x + 3, 72) < 0.4) px(c, x, y - 2, C.NEAR_LINE);
      }
    }

    // 岩顶的松
    pine(c, 190, 257 - L.PINE.length + 1, C.NEAR_LINE);
    pine(c, 204, 268 - L.PINE.length + 2, C.NEAR_LINE);

    // 水纹
    const wg = [[14, 314, 7], [44, 326, 5], [16, 342, 6], [68, 344, 6], [102, 316, 5], [112, 336, 4], [80, 328, 4]];
    wg.forEach((g, i) => rippleGroup(c, g[0], g[1], g[2], i % 2 ? C.MID_LINE : C.FAR_LINE));
    rippleGroup(c, 132, 344, 6, C.FAR_LINE);
    rippleGroup(c, 190, 348, 6, C.MID_LINE);

    // 飞鸟：三两只，飞得慢
    [[204, 156], [218, 148], [232, 142], [156, 198], [144, 206]].forEach((g, i) => bird(c, g[0], g[1], C.INK, i === 1 ? 5 : 2));

    header(c);
    textBlock(c, ["水面有浪，", "心里有岸，", "能做的，", "慢慢做好。"], 22, 40, 24, 26, 36);
  };

  /* ---------------------------------------------------------- 05
     还得逼自己／做出点／能交付的东西。   —— 山屋一灯 */
  function hut(c, cx, baseY, dark, warm) {
    const D = dark || C.NEAR;
    // 墙
    for (let y = baseY - 11; y <= baseY; y++) for (let x = cx - 8; x <= cx + 8; x++) px(c, x, y, D);
    // 草顶
    const apexY = baseY - 24;
    for (let y = apexY; y <= baseY - 11; y++) {
      const t = (y - apexY) / (baseY - 11 - apexY);
      const half = Math.round(2 + t * 12);
      for (let x = cx - half; x <= cx + half; x++) {
        if (t > 0.85 && hash(x, y) < 0.25) continue;
        px(c, x, y, D);
      }
    }
    // 檐口
    for (let x = cx - 13; x <= cx + 13; x++) if (hash(x, 17) < 0.55) px(c, x, baseY - 10, D);
    // 门（透出灯光）
    for (let y = baseY - 7; y <= baseY; y++) for (let x = cx + 2; x <= cx + 5; x++) px(c, x, y, C.PAPER);
    for (let y = baseY - 7; y <= baseY; y++) { px(c, cx + 3, y, warm); px(c, cx + 4, y, warm); }
    // 窗
    for (let y = baseY - 9; y <= baseY - 6; y++) for (let x = cx - 6; x <= cx - 3; x++) px(c, x, y, warm);
    px(c, cx - 5, baseY - 8, C.PAPER); px(c, cx - 4, baseY - 7, C.PAPER);
  }

  cards[5] = function (c) {
    paper(c);

    // 星子与月
    for (let i = 0; i < 26; i++) {
      const x = 120 + Math.floor(hash(i, 201) * 140);
      const y = 30 + Math.floor(hash(i, 202) * 110);
      if (hash(i, 203) < 0.3) { px(c, x, y, C.INK); px(c, x + 1, y, C.INK); px(c, x, y + 1, C.INK); px(c, x + 1, y + 1, C.INK); }
      else px(c, x, y, C.INK2);
    }
    moon(c, 226, 78, 11);

    // 极远
    const far2Pts = [[112, 252], [132, 232], [152, 214], [172, 204], [194, 208], [216, 220], [240, 226], [270, 230]];
    const far2Y = function (x) { return x < 112 ? 361 : lineFn(far2Pts)(x); };
    wash(c, far2Y, C.FAR2, 30);
    outline(c, far2Y, C.FAR2_LINE);

    // 远山
    const farPts = [[0, 256], [30, 248], [60, 254], [92, 244], [124, 250], [156, 242], [188, 234], [220, 240], [250, 234], [270, 240]];
    const farY = lineFn(farPts);
    wash(c, farY, C.FAR, 40);
    outline(c, farY, C.FAR_LINE);

    // 中山
    const midPts = [[0, 284], [30, 278], [60, 284], [92, 276], [124, 282], [156, 274], [188, 280], [218, 272], [246, 280], [270, 276]];
    const midY = lineFn(midPts);
    wash(c, midY, C.MID, 24);
    outline(c, midY, C.MID_LINE);

    // 近坡
    const nearPts = [[146, 360], [162, 342], [180, 326], [200, 312], [220, 303], [240, 297], [258, 298], [270, 300]];
    const nearY = function (x) { return x < 146 ? 361 : lineFn(nearPts)(x); };
    wash(c, nearY, C.NEAR, 0);
    outline(c, nearY, C.NEAR_LINE);

    moss(c, farY, C.FAR_LINE, 0.05, 19);
    moss(c, midY, C.MID_LINE, 0.06, 33);
    cun(c, nearY, C.NEAR_CUN, 26, 15, 152, 268, 46);

    // 屋
    const hx = 224, hy = Math.round(nearY(224)) + 1;
    hut(c, hx, hy, C.NEAR, C.WARM);
    // 灯晕：绕着屋子一圈暖色
    for (let dy = -24; dy <= 6; dy++) {
      for (let dx = -24; dx <= 10; dx++) {
        const d = Math.sqrt((dx + 2) * (dx + 2) + (dy + 10) * (dy + 10));
        if (d > 24) continue;
        const p = (1 - d / 24) * 0.75;
        const th = (BAYER[(hy + dy) & 3][(hx + dx) & 3] + 0.5) / 16;
        if (p > th) {
          const gx = hx + dx, gy = hy + dy;
          if (!insideHut(hx, hy, gx, gy) && gy < nearY(gx) - 1) px(c, gx, gy, C.WARM);
        }
      }
    }
    // 炊烟
    for (let t = 0; t < 34; t++) {
      const x = hx + 2 + Math.round(Math.sin(t * 0.22) * 4 + t * 0.18);
      const y = hy - 24 - t;
      if (hash(t, 91) < 0.75 - t * 0.015) px(c, x, y, C.MID_LINE);
      if (hash(t, 92) < 0.35 - t * 0.008) px(c, x + 1, y, C.FAR_LINE);
    }

    pine(c, 250, Math.round(nearY(250)) + 2 - L.PINE.length + 2, C.NEAR_LINE);
    pine(c, 262, Math.round(nearY(262)) + 2 - L.PINE.length + 4, C.NEAR_LINE);

    // 水里几笔
    rippleGroup(c, 20, 320, 6, C.FAR_LINE);
    rippleGroup(c, 56, 336, 5, C.MID_LINE);
    rippleGroup(c, 88, 322, 4, C.FAR_LINE);

    header(c);
    textBlock(c, ["夜深了，", "还有一盏灯", "亮在山腰。"], 22, 40, 24, 26, 36);
  };

  function insideHut(cx, baseY, x, y) {
    // 粗略的屋身范围（墙 + 屋顶三角）
    if (x >= cx - 8 && x <= cx + 8 && y >= baseY - 11 && y <= baseY) return true;
    if (y >= baseY - 24 && y <= baseY - 11) {
      const t = (y - (baseY - 24)) / 13;
      const half = Math.round(2 + t * 12);
      if (x >= cx - half && x <= cx + half) return true;
    }
    return false;
  }

  /* ---------------------------------------------------------- 06
     松枝上挂着铃，／风来就响。   —— 檐角风铃 */
  const BELL = [
    ".....#.....",
    "....###....",
    "...#####...",
    "..#######..",
    "..#######..",
    ".#########.",
    ".#########.",
    "###########",
    "###########",
    "###########",
    "###########",
    "###########"
  ];

  function bell(c, cx, topY) {
    const w = BELL[0].length, h = BELL.length;
    const x0 = cx - Math.floor(w / 2);
    // 墨线勾边
    for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) {
      if (BELL[r][x] !== "#") continue;
      px(c, x0 + x - 1, topY + r, C.NEAR_LINE); px(c, x0 + x + 1, topY + r, C.NEAR_LINE);
      px(c, x0 + x, topY + r - 1, C.NEAR_LINE); px(c, x0 + x, topY + r + 1, C.NEAR_LINE);
    }
    // 铜色铃身
    for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) {
      if (BELL[r][x] === "#") px(c, x0 + x, topY + r, C.WARM);
    }
    // 高光与铃口
    for (let r = 2; r <= 5; r++) px(c, x0 + 3 - (r > 3 ? 1 : 0), topY + r, "#F3D389");
    for (let x = 0; x < w; x++) if (BELL[h - 1][x] === "#") px(c, x0 + x, topY + h - 1, "#B77B36");
    // 铃舌
    px(c, cx, topY + h, C.NEAR_LINE); px(c, cx, topY + h + 1, C.NEAR_LINE);
  }

  cards[6] = function (c) {
    paper(c);

    // 远山
    const far2Pts = [[0, 244], [30, 236], [60, 244], [92, 234], [124, 240], [156, 230], [188, 222], [220, 230], [252, 224], [270, 230]];
    const far2Y = lineFn(far2Pts);
    wash(c, far2Y, C.FAR2, 30);
    outline(c, far2Y, C.FAR2_LINE);

    const farPts = [[0, 268], [28, 260], [58, 266], [90, 256], [122, 264], [154, 254], [186, 262], [218, 252], [248, 260], [270, 256]];
    const farY = lineFn(farPts);
    wash(c, farY, C.FAR, 40);
    outline(c, farY, C.FAR_LINE);

    const midPts = [[0, 296], [30, 290], [60, 296], [92, 288], [124, 294], [156, 286], [188, 292], [218, 284], [246, 292], [270, 288]];
    const midY = lineFn(midPts);
    wash(c, midY, C.MID, 22);
    outline(c, midY, C.MID_LINE);

    // 左下近坡，压一点分量
    const nearPts = [[0, 318], [26, 312], [52, 318], [80, 310], [106, 320], [128, 336], [140, 360]];
    const nearY = function (x) { return x > 140 ? 361 : lineFn(nearPts)(x); };
    wash(c, nearY, C.NEAR, 0);
    outline(c, nearY, C.NEAR_LINE);
    moss(c, farY, C.FAR_LINE, 0.05, 21);
    cun(c, nearY, C.NEAR_CUN, 16, 17, 6, 132, 40);

    // 松枝：自右上斜探下来
    const branch = [[270, 54], [242, 64], [214, 78], [190, 94], [172, 108], [160, 120]];
    for (let i = 0; i < branch.length - 1; i++) {
      const a0 = branch[i], b0 = branch[i + 1];
      const len = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]);
      for (let t = 0; t <= len; t += 0.4) {
        const x = Math.round(a0[0] + (b0[0] - a0[0]) * t / len);
        const y = Math.round(a0[1] + (b0[1] - a0[1]) * t / len);
        const th = Math.max(1, Math.round(3.4 * (1 - (i + t / len) / (branch.length - 1))));
        for (let k = 0; k < th; k++) px(c, x, y + k, C.NEAR_LINE);
      }
    }
    // 小枝
    const twigs = [[[226, 72], [214, 60], [203, 50]], [[196, 90], [184, 80], [176, 70]], [[178, 104], [166, 96], [158, 90]]];
    twigs.forEach(tw => {
      for (let i = 0; i < tw.length - 1; i++) {
        const a0 = tw[i], b0 = tw[i + 1];
        const len = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]);
        for (let t = 0; t <= len; t += 0.5) {
          px(c, Math.round(a0[0] + (b0[0] - a0[0]) * t / len), Math.round(a0[1] + (b0[1] - a0[1]) * t / len), C.NEAR_LINE);
        }
      }
    });
    // 松针：一簇簇小扇子
    function tuft(cx, cy, r) {
      for (let a = -Math.PI * 0.98; a <= -Math.PI * 0.02; a += Math.PI / 10) {
        for (let k = 1; k <= r; k++) {
          px(c, cx + Math.round(Math.cos(a) * k), cy + Math.round(Math.sin(a) * k), C.NEAR_LINE);
        }
      }
      px(c, cx, cy, C.NEAR_LINE); px(c, cx + 1, cy, C.NEAR_LINE); px(c, cx - 1, cy, C.NEAR_LINE);
    }
    [[203, 50, 6], [215, 62, 7], [232, 58, 7], [250, 52, 7], [266, 50, 7], [176, 70, 6], [186, 80, 6], [198, 84, 7], [158, 90, 6], [168, 96, 6], [152, 104, 5], [160, 112, 5]].forEach(t => tuft(t[0], t[1], t[2]));

    // 红绳 + 铃（系在枝梢）
    const tipX = 158, tipY = 118;
    // 红结
    px(c, tipX - 1, tipY, C.RED); px(c, tipX + 1, tipY, C.RED);
    px(c, tipX - 2, tipY - 1, C.RED); px(c, tipX + 2, tipY - 1, C.RED);
    px(c, tipX, tipY, C.RED); px(c, tipX, tipY + 1, C.RED);
    for (let y = tipY + 2; y < tipY + 12; y++) px(c, tipX, y, C.RED);
    bell(c, tipX, tipY + 12);
    for (let k = 0; k < 7; k++) {
      px(c, tipX - 2, tipY + 27 + k, C.RED); px(c, tipX + 2, tipY + 27 + k, C.RED);
      if (k < 5) px(c, tipX, tipY + 27 + k, C.RED);
      if (k < 2) px(c, tipX - 1, tipY + 27 + k, C.RED); px(c, tipX + 1, tipY + 27 + k, C.RED);
    }

    // 风
    const wind = [[130, 68, 10], [122, 82, 7], [134, 96, 8], [120, 110, 6], [128, 124, 9]];
    wind.forEach(w => { for (let i = 0; i < w[2]; i++) if ((i % 3) !== 2) px(c, w[0] + i, w[1], C.FAR_LINE); });

    // 远处两笔飞鸟
    [[70, 150], [82, 144], [94, 140]].forEach((g, i) => bird(c, g[0], g[1], C.INK, i === 1 ? 5 : 2));

    header(c);
    textBlock(c, ["松枝上挂着铃，", "风来就响。"], 22, 40, 24, 26, 36);
  };

  /* ---------------------------------------------------------- 07
     这一年，／走走停停，／看过风景。   —— 同行 */
  const WALKER = [
    "...###.....",
    "..#####....",
    ".#######...",
    "..#####....",
    "...###.....",
    "..#####....",
    ".#######...",
    "#########..",
    "#########..",
    ".#######...",
    ".#######...",
    ".#######...",
    ".#######...",
    "..#####....",
    "..#...#....",
    "..#...#....",
    "..#...#....",
    ".#.....#..."
  ];

  const ROBOT = [
    "....#....",
    "....#....",
    "...###...",
    ".#######.",
    ".#.#.#.#.",
    ".#.#.#.#.",
    ".#.#.#.#.",
    ".#######.",
    "..#####..",
    "..#...#..",
    "..#...#..",
    "..#...#..",
    "..#...#..",
    "..##.##..",
    ".#.....#."
  ];

  cards[7] = function (c) {
    paper(c);
    sun(c, 230, 104, 20);

    // 极远
    const far2Pts = [[0, 226], [30, 216], [60, 224], [92, 212], [124, 220], [156, 208], [188, 202], [220, 210], [252, 204], [270, 208]];
    const far2Y = lineFn(far2Pts);
    wash(c, far2Y, C.FAR2, 30);
    outline(c, far2Y, C.FAR2_LINE);

    // 远山
    const farPts = [[0, 252], [30, 244], [60, 252], [92, 240], [124, 248], [156, 238], [188, 232], [220, 240], [252, 232], [270, 238]];
    const farY = lineFn(farPts);
    wash(c, farY, C.FAR, 42);
    outline(c, farY, C.FAR_LINE);

    // 中山
    const midPts = [[0, 280], [30, 274], [60, 280], [92, 272], [124, 278], [156, 270], [188, 276], [220, 268], [252, 276], [270, 272]];
    const midY = lineFn(midPts);
    wash(c, midY, C.MID, 24);
    outline(c, midY, C.MID_LINE);

    // 近脊：一条斜着往上走的路
    const nearPts = [[0, 330], [30, 322], [60, 314], [90, 304], [120, 296], [150, 288], [180, 282], [210, 278], [240, 276], [270, 276]];
    const nearY = lineFn(nearPts);
    wash(c, nearY, C.NEAR, 0);
    outline(c, nearY, C.NEAR_LINE);

    moss(c, farY, C.FAR_LINE, 0.05, 23);
    moss(c, midY, C.MID_LINE, 0.06, 35);
    cun(c, nearY, C.NEAR_CUN, 34, 19, 10, 266, 52);

    // 同行：人和小机器人，一前一后走在脊上
    sprite(c, WALKER, 150, Math.round(nearY(153)) - WALKER.length + 2, C.NEAR_LINE);
    sprite(c, ROBOT, 172, Math.round(nearY(176)) - ROBOT.length + 2, C.RED);

    // 远一点的亭
    pavilion(c, 76, Math.round(midY(76)) + 1, C.NEAR_LINE);

    // 雁
    [[196, 150], [208, 144], [220, 138]].forEach((g, i) => bird(c, g[0], g[1], C.INK, i === 1 ? 5 : 2));

    header(c);
    textBlock(c, ["这一年，", "走走停停，", "看过风景，", "也慢慢", "认识了自己。"], 22, 40, 24, 26, 36);
  };

  /* ---------------------------------------------------------- 08
     允许云来，／也允许云散，／山还是山。   —— 云海 */
  cards[8] = function (c) {
    paper(c);

    // 淡远：一座高到云里的峰
    const far2Pts = [[150, 262], [168, 232], [186, 202], [202, 180], [216, 170], [230, 178], [244, 196], [256, 210], [270, 216]];
    const far2Y = function (x) { return x < 150 ? 361 : lineFn(far2Pts)(x); };
    wash(c, far2Y, C.FAR2, 32);
    outline(c, far2Y, C.FAR2_LINE);

    // 远山
    const farPts = [[0, 250], [30, 240], [60, 248], [92, 236], [124, 244], [156, 234], [184, 214], [206, 200], [226, 208], [246, 224], [270, 216]];
    const farY = lineFn(farPts);
    wash(c, farY, C.FAR, 40);
    outline(c, farY, C.FAR_LINE);

    // 中山
    const midPts = [[0, 274], [24, 268], [52, 274], [80, 264], [108, 272], [136, 264], [164, 272], [190, 262], [214, 252], [238, 264], [262, 256], [270, 260]];
    const midY = lineFn(midPts);
    wash(c, midY, C.MID, 24);
    outline(c, midY, C.MID_LINE);

    moss(c, farY, C.FAR_LINE, 0.05, 25);
    moss(c, midY, C.MID_LINE, 0.06, 39);

    // 云海：自云头往下，越往下越淡
    const cloudTop = function (x) {
      return 286 + Math.sin(x * 0.07) * 5 + Math.sin(x * 0.19 + 1.3) * 2.5;
    };
    for (let x = 0; x < 270; x++) {
      const yt = Math.round(cloudTop(x));
      for (let y = yt; y < 360; y++) {
        const p = 1 - (y - yt) / 78;
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if (p > th) px(c, x, y, C.FAR);
      }
    }
    // 云头的圆团（纸白），大小错落，把云海顶出起伏
    let cx0 = 2;
    while (cx0 < 272) {
      const cy0 = Math.round(cloudTop(cx0)) + Math.round(hash(cx0, 44) * 5) - 2;
      const r = 4 + Math.floor(hash(cx0, 43) * 7);
      blob(c, cx0, cy0, r, C.PAPER);
      // 团底一点淡青
      for (let dx = -r; dx <= r; dx++) {
        const hy = cy0 + Math.round(Math.sqrt(Math.max(0, r * r - dx * dx)));
        if (hash(cx0 + dx, 47) < 0.6) px(c, cx0 + dx, hy + 1, C.FAR_LINE);
      }
      cx0 += Math.round(5 + hash(cx0, 45) * 6);
    }
    // 云海里再飘几团
    for (let i = 0; i < 7; i++) {
      const bx = 12 + Math.floor(hash(i, 61) * 240);
      const by = 306 + Math.floor(hash(i, 62) * 40);
      const br = 3 + Math.floor(hash(i, 63) * 4);
      blob(c, bx, by, br, C.PAPER);
    }
    // 云团里的淡线
    for (let i = 0; i < 46; i++) {
      const x = Math.floor(hash(i, 51) * 260) + 4;
      const y = 292 + Math.floor(hash(i, 52) * 58);
      const len = 4 + Math.floor(hash(i, 53) * 6);
      for (let k = 0; k < len; k++) if (hash(i + k, 54) < 0.7) px(c, x + k, y, C.FAR_LINE);
    }

    // 近处露出云的一块石
    const rockPts = [[88, 360], [98, 344], [110, 328], [122, 318], [132, 312], [142, 320], [150, 334], [158, 348], [166, 360]];
    fillPoly(c, rockPts, C.NEAR);
    polyline(c, rockPts.slice(1, 8), C.NEAR_LINE);
    pine(c, 130, 312 - L.PINE.length + 2, C.NEAR_LINE);

    // 自在的鸟
    bird(c, 206, 128, C.INK, 5);
    bird(c, 180, 140, C.INK, 2);
    bird(c, 240, 156, C.INK, 2);

    header(c);
    textBlock(c, ["允许云来，", "也允许云散，", "山还是山，", "自在就好。"], 22, 40, 24, 26, 36);
  };

  /* ---------------------------------------------------------- 09
     日头初升，／世界前行。／新年快乐。   —— 日出江面 */
  function sailboat(c, x, y) {
    // 船身（没有篷的轻舟）
    for (let i = 0; i < 14; i++) px(c, x + i, y, C.NEAR_LINE);
    for (let i = 1; i < 13; i++) px(c, x + i, y + 1, C.NEAR_LINE);
    for (let i = 3; i < 11; i++) px(c, x + i, y + 2, C.NEAR_LINE);
    px(c, x, y - 1, C.NEAR_LINE); px(c, x + 13, y - 1, C.NEAR_LINE);
    // 桅
    const mx = x + 6;
    for (let k = 0; k < 18; k++) px(c, mx, y - k, C.NEAR_LINE);
    // 帆：白底墨线，一面三角
    for (let k = 1; k < 15; k++) {
      const wdt = Math.round((k * 10) / 14);
      for (let i = 1; i <= wdt; i++) px(c, mx - i, y - 16 + k, C.PAPER);
      px(c, mx - wdt, y - 16 + k, C.NEAR_LINE);
    }
    for (let i = 0; i <= 10; i++) px(c, mx - i, y - 1, C.NEAR_LINE);
  }

  cards[9] = function (c) {
    paper(c);

    // 日出
    sun(c, 150, 214, 28, 18);

    // 远岸：两边各一点
    const islandL = [[0, 244], [14, 238], [30, 236], [46, 240], [58, 244]];
    const islandR = [[196, 244], [214, 240], [232, 238], [250, 240], [270, 244]];
    wash(c, lineFn(islandL), C.FAR2, 8);
    wash(c, lineFn(islandR), C.FAR2, 8);
    outline(c, lineFn(islandL), C.FAR2_LINE);
    outline(c, lineFn(islandR), C.FAR2_LINE);
    // 远处小山影
    wash(c, lineFn([[66, 244], [82, 238], [96, 242], [110, 244]]), C.FAR, 6);

    // 水线
    for (let x = 0; x < 270; x++) {
      if (hash(x, 31) < 0.8) px(c, x, 244, C.FAR_LINE);
    }
    // 日影：一列碎红
    for (let y = 248; y < 330; y += 4) {
      const t = (y - 248) / 82;
      const half = Math.round(26 - t * 20);
      for (let dx = -half; dx <= half; dx++) {
        if (hash(dx * 3 + 7, y) < 0.5 - t * 0.15) px(c, 150 + dx, y, C.RED);
      }
    }
    // 水纹
    const wg = [[14, 260, 7], [40, 276, 6], [18, 296, 5], [66, 290, 8], [92, 310, 6], [30, 322, 6], [62, 340, 7], [12, 344, 5], [196, 282, 6], [226, 300, 5], [204, 320, 6], [242, 332, 5], [110, 276, 5], [182, 262, 5]];
    wg.forEach((g, i) => rippleGroup(c, g[0], g[1], g[2], i % 2 ? C.MID_LINE : C.FAR_LINE));

    // 帆
    sailboat(c, 208, 252);
    // 帆影
    for (let k = 0; k < 16; k++) if (hash(k, 37) < 0.5) px(c, 210 + Math.round(k * 0.4), 258 + k, C.MID_LINE);

    // 雁
    [[120, 120], [132, 114], [144, 108], [156, 104]].forEach((g, i) => bird(c, g[0], g[1], C.INK, i === 1 ? 5 : 2));

    header(c);
    textBlock(c, ["日头初升，", "世界前行。", "新年快乐。"], 22, 40, 24, 26, 36);
  };

})();


/* 像素水墨单卡（九页里的第 1 页）
   逻辑画布 270×360，×4 最近邻放大到 1080×1440。
   画法：先立轮廓（山脊线、日轮），再铺墨（远淡近浓，山脚化入云气），
   最后点景（苔点、松、鸟、题款、印）。 */
(function () {
  const LW = 270, LH = 360;

  const PAPER = "#F4EBD8";
  const PAPER2 = "#EBDFC8";
  const INK = "#22231D";
  const INK2 = "#4A4A3F";
  const FAR = "#BFCCBD", FAR_LINE = "#9BAE9E";
  const MID = "#8AA392", MID_LINE = "#5F7C6B";
  const NEAR = "#24302A", NEAR_LINE = "#111815";
  const RED = "#C2482C";
  const RED_D = "#9E3620";
  const FONT = '"Fusion Pixel 12px Prop zh-Hans"';

  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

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
          return Math.round(a[1] + (b[1] - a[1]) * t);
        }
      }
      return pts[pts.length - 1][1];
    };
  }

  /* 山川轮廓：先定形 */
  const FAR_PTS = [
    [0, 236], [24, 228], [48, 234], [72, 224], [96, 232], [118, 226],
    [138, 214], [154, 206], [170, 200], [188, 196], [206, 196], [224, 200],
    [240, 206], [254, 200], [270, 208]
  ];
  const MID_PTS = [
    [0, 264], [30, 256], [60, 258], [92, 268], [124, 262],
    [154, 270], [184, 264], [214, 272], [244, 266], [270, 272]
  ];
  const NEAR_PTS = [
    [148, 360], [160, 355], [172, 347], [186, 333], [198, 318], [210, 304],
    [224, 292], [238, 285], [252, 281], [264, 280], [270, 282]
  ];

  const FAR2_PTS = [
    [124, 216], [138, 204], [150, 192], [160, 184], [172, 186],
    [184, 194], [196, 190], [208, 196], [222, 204], [238, 198], [252, 202], [270, 208]
  ];
  const FAR2 = "#D2D5C1", FAR2_LINE = "#BAC0AB";
  const far2Base = lineFn(FAR2_PTS);
  const far2Y = function (x) { return x < 124 ? 361 : far2Base(x); };
  const farY = lineFn(FAR_PTS);
  const midY = lineFn(MID_PTS);
  const nearY = function (x) {
    if (x < 148) return 361;
    return lineFn(NEAR_PTS)(x);
  };

  /* 纸 */
  function paper(c) {
    c.fillStyle = PAPER;
    c.fillRect(0, 0, LW, LH);
    // 纸纤维：稀疏的浅色短丝
    for (let y = 0; y < LH; y++) {
      for (let x = 0; x < LW; x++) {
        const h = hash(x, y);
        if (h < 0.012) {
          px(c, x, y, PAPER2);
          if (hash(x + 7, y + 3) < 0.5) px(c, x + 1, y, PAPER2);
        }
      }
    }
  }

  /* 日轮 */
  function sun(c, cx, cy, r) {
    // 晕：外圈松、近圈密，像墨在纸上洇开
    for (let dy = -r - 16; dy <= r + 16; dy++) {
      for (let dx = -r - 16; dx <= r + 16; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= r + 16 && d > r) {
          const q = 1 - (d - r) / 16;          // 1 → 0
          const p = q * q * 0.7;
          const th = (BAYER[(cy + dy) & 3][(cx + dx) & 3] + 0.5) / 16;
          if (p > th) px(c, cx + dx, cy + dy, "#F1DBB8");
        }
      }
    }
    // 日轮
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) px(c, cx + dx, cy + dy, RED);
      }
    }
  }

  /* 铺墨：从脊线向下，按覆盖率有序抖动，山脚化进纸里 */
  function wash(c, ridge, color, fade) {
    for (let x = 0; x < LW; x++) {
      const yt = ridge(x);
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

  /* 勒轮廓：脊线一笔 */
  function outline(c, ridge, color) {
    for (let x = 0; x < LW; x++) {
      const yt = ridge(x);
      if (yt < LH) px(c, x, yt, color);
    }
  }

  /* 点苔 */
  function moss(c, ridge, color, step, seed) {
    for (let x = 2; x < LW - 2; x++) {
      const yt = ridge(x);
      if (yt >= LH - 4) continue;
      if (hash(x, seed) < step) {
        px(c, x, yt - 1, color);
        if (hash(x + 11, seed + 3) < 0.35) px(c, x + 1, yt - 1, color);
        if (hash(x + 5, seed + 7) < 0.25) px(c, x, yt - 2, color);
      }
    }
  }

  /* 皴：近山身上的短笔 */
  function cun(c, ridge, color, n, seed, x0, x1, depth) {
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.floor(hash(i, seed) * (x1 - x0));
      const yt = ridge(x);
      const y = yt + 6 + Math.floor(hash(i, seed + 1) * depth);
      if (y >= LH - 3) continue;
      const len = 2 + Math.floor(hash(i, seed + 2) * 3);
      const dir = hash(i, seed + 3) < 0.5 ? -1 : 1;
      for (let k = 0; k < len; k++) {
        px(c, x + dir * k, y + k * 2, color);
      }
    }
  }

  /* 松：像素剪影 */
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
    const x0 = Math.round(cx - w / 2);
    for (let r = 0; r < PINE.length; r++) {
      for (let x = 0; x < w; x++) {
        if (PINE[r][x] === "#") px(c, x0 + x, topY + r, color);
      }
    }
  }

  /* 鸟：两笔 */
  function bird(c, x, y, color, size) {
    if (size >= 5) {
      px(c, x, y, color); px(c, x + 1, y + 1, color); px(c, x + 2, y + 1, color); px(c, x + 3, y, color);
      px(c, x - 1, y - 1, color); px(c, x + 4, y - 1, color);
    } else {
      px(c, x, y, color); px(c, x + 1, y + 1, color); px(c, x + 2, y, color);
    }
  }

  /* 竖排 */
  function vcol(c, str, x, yTop, size, color, step) {
    c.save();
    c.font = size + 'px ' + FONT;
    c.textBaseline = "top";
    c.textAlign = "left";
    c.fillStyle = color;
    let y = yTop;
    for (const ch of str) {
      if (ch === "，" || ch === "。") {
        c.fillText(ch, x + size * 0.5, y - size * 0.72);
      } else {
        c.fillText(ch, x, y);
      }
      y += step || size;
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
    c.fillStyle = RED;
    c.fillRect(x, y, s, s);
    c.fillStyle = PAPER;
    c.font = "12px " + FONT;
    c.textBaseline = "top";
    c.textAlign = "center";
    c.fillText(PIXEL_STYLE.mark, x + s / 2, y + 3);
  }

  /* 亭：远景点景 */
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
    const x0 = Math.round(cx - w / 2);
    for (let r = 0; r < PAV.length; r++) {
      for (let x = 0; x < w; x++) {
        if (PAV[r][x] === "#") px(c, x0 + x, baseY - PAV.length + r, color);
      }
    }
  }

  /* 瀑布：把山涧留白，落下处点几笔水纹 */
  function waterfall(c, x0, x1, yTop, yBot, mode) {
    const cx = Math.round((x0 + x1) / 2);
    for (let y = yTop; y <= yBot; y++) {
      for (let x = x0; x <= x1; x++) {
        if (mode === 'fade' && y > yBot - 6) {
          const p = (yBot - y + 1) / 6;
          const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
          if (p < th) continue;
        }
        let col = PAPER;
        const edge = x === x0 || x === x1;
        const r = hash(x * 7 + 1, y * 3 + 2);
        if (!edge && r < 0.2) col = FAR;
        else if (!edge && r > 0.93) col = FAR_LINE;
        px(c, x, y, col);
      }
    }
    if (mode === 'splash') {
      // 溅沫
      px(c, x0 - 1, yBot - 2, FAR); px(c, x1 + 1, yBot - 3, FAR);
      px(c, x0 - 2, yBot + 1, FAR); px(c, x1 + 2, yBot + 1, FAR);
      px(c, x0 - 3, yBot + 2, FAR); px(c, x1 + 1, yBot + 3, FAR);
      px(c, cx - 5, yBot + 2, FAR); px(c, cx + 4, yBot + 2, FAR);
      ripple(c, cx - 7, yBot + 3, 9, FAR);
      ripple(c, cx + 2, yBot + 5, 7, FAR);
      ripple(c, cx - 4, yBot + 7, 5, FAR);
      return;
    }
    if (mode !== 'pool') return;
    for (let dy = -4; dy <= 5; dy++) {
      for (let dx = -17; dx <= 17; dx++) {
        const d = (dx * dx) / (16 * 16) + (dy * dy) / (4.2 * 4.2);
        if (d <= 1) {
          const th = (BAYER[(yBot + dy) & 3][(cx + dx) & 3] + 0.5) / 16;
          if (d < 0.55 || th < 0.62) px(c, cx + dx, yBot + dy, PAPER);
        }
      }
    }
    px(c, x0 - 1, yBot + 1, FAR); px(c, x1 + 1, yBot + 1, FAR);
    px(c, x0 - 2, yBot + 2, FAR); px(c, x1 + 2, yBot + 1, FAR);
    ripple(c, cx - 13, yBot + 2, 6, MID_LINE);
    ripple(c, cx + 4, yBot + 2, 5, MID_LINE);
    ripple(c, cx - 6, yBot + 5, 5, MID_LINE);
    ripple(c, cx + 2, yBot + 6, 4, MID_LINE);
  }

  /* 水纹 */
  function ripple(c, x, y, len, color) {
    for (let i = 0; i < len; i++) px(c, x + i, y, color);
  }

  /* 孤舟：留白处的一点墨 */
  function boat(c, x, y) {
    // 翘头
    px(c, x, y - 1, NEAR_LINE); px(c, x + 13, y - 1, NEAR_LINE);
    // 舷与船腹
    for (let i = 0; i < 14; i++) px(c, x + i, y, NEAR_LINE);
    for (let i = 1; i < 13; i++) px(c, x + i, y + 1, NEAR_LINE);
    for (let i = 2; i < 12; i++) px(c, x + i, y + 2, NEAR_LINE);
    for (let i = 4; i < 10; i++) px(c, x + i, y + 3, NEAR_LINE);
    // 篷
    for (let i = 4; i < 8; i++) {
      px(c, x + i, y - 1, NEAR_LINE);
      px(c, x + i, y - 2, NEAR_LINE);
    }
    // 水纹
    px(c, x - 5, y + 5, MID_LINE); px(c, x - 4, y + 5, MID_LINE); px(c, x - 3, y + 5, MID_LINE);
    px(c, x + 8, y + 5, MID_LINE); px(c, x + 9, y + 5, MID_LINE); px(c, x + 10, y + 5, MID_LINE);
    px(c, x + 1, y + 7, MID_LINE); px(c, x + 2, y + 7, MID_LINE);
  }

  /* 腰云：把中景下缘擦出一带云气 */
  function waistCloud(c, x0, x1, yc, half) {
    for (let x = x0; x < x1; x++) {
      for (let y = yc - half; y <= yc + half; y++) {
        const p = 1 - Math.abs(y - yc) / (half + 1);
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if (p * 0.9 > th) px(c, x, y, PAPER);
      }
    }
  }

  function draw(ctx) {
    const low = document.createElement("canvas");
    low.width = LW;
    low.height = LH;
    const c = low.getContext("2d");
    c.imageSmoothingEnabled = false;

    /* 一、纸 */
    paper(c);

    /* 二、日轮（先于山，被山吃掉下半） */
    sun(c, 196, 162, 23);

    /* 三、铺墨：远山 → 中山 → 近坡 */
    wash(c, far2Y, FAR2, 30);
    outline(c, far2Y, FAR2_LINE);

    wash(c, farY, FAR, 46);
    outline(c, farY, FAR_LINE);

    wash(c, midY, MID, 26);
    outline(c, midY, MID_LINE);

    wash(c, nearY, NEAR, 0);
    outline(c, nearY, NEAR_LINE);

    /* 四、点景 */
    moss(c, farY, FAR_LINE, 0.05, 11);
    moss(c, midY, MID_LINE, 0.06, 23);
    moss(c, nearY, NEAR_LINE, 0.16, 37);

    cun(c, nearY, "#1B2620", 34, 5, 160, 266, 44);
    cun(c, midY, "#7B957F", 22, 9, 20, 250, 26);

    waterfall(c, 152, 157, farY(154) + 1, 252, 'fade');
    waterfall(c, 216, 220, nearY(218) + 1, 350, 'splash');

    pine(c, 240, nearY(240) + 2 - PINE.length, NEAR_LINE);
    pine(c, 255, nearY(255) + 2 - (PINE.length - 3), NEAR_LINE);

    const geese = [[124, 122], [135, 117], [146, 112], [157, 107], [168, 102], [179, 97]];
    geese.forEach((g, i) => bird(c, g[0], g[1], INK, i % 3 === 1 ? 5 : 2));
    bird(c, 206, 152, INK, 5);

    pavilion(c, 172, midY(172), NEAR_LINE);

    boat(c, 50, 312);
    const waterGroups = [
      [16, 320, 6], [72, 322, 5], [104, 312, 4], [26, 332, 5],
      [88, 338, 6], [118, 330, 4], [40, 348, 5], [64, 350, 4],
    ];
    waterGroups.forEach((g, i) => {
      const col = i % 2 ? MID : FAR_LINE;
      ripple(c, g[0], g[1], g[2], col);
      ripple(c, g[0] + 2, g[1] + 2, g[2] - 2, col);
      ripple(c, g[0] - 1, g[1] + 4, g[2] - 3, col);
    });

    /* 五、题款与印 */
    hline(c, PIXEL_STYLE.brand, 20, 12, 12, INK, "left");
    hline(c, PIXEL_STYLE.date, 250, 12, 12, INK2, "right");

    vcol(c, "今年，明年，", 22, 40, 24, INK, 26);
    vcol(c, "有一样的心情，", 58, 40, 24, INK, 26);
    vcol(c, "这就挺好。", 94, 40, 24, INK, 26);

    seal(c, 94, 180, 18);

    /* 放大到 1080×1440，最近邻 */
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(low, 0, 0, LW * 4, LH * 4);
  }

  window.__drawCard = draw;
})();


PGK.scene({
  from: 0,
  to: 9,
  draw(D, t) {
    const i = Math.floor(t);
    const out = D.ctx;
    out.imageSmoothingEnabled = false;
    if (i === 0) {
      window.__drawCard(out);
      return;
    }
    const low = document.createElement("canvas");
    low.width = 270;
    low.height = 360;
    const lc = low.getContext("2d");
    lc.imageSmoothingEnabled = false;
    window.__cards[i + 1](lc);
    out.imageSmoothingEnabled = false;
    out.drawImage(low, 0, 0, 1080, 1440);
  }
});
