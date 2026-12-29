/* 365 字节 · 科技版图文 — 全部由 Canvas 2D 代码绘制，不调用任何图像生成模型 */
const W = 1080, H = 1440;
const SANS = '"Noto Sans CJK SC","PingFang SC","Hiragino Sans GB",sans-serif';
const MONO = '"DejaVu Sans Mono","Noto Sans Mono","Menlo",monospace';
const C = {
  bg: "#06090F",
  ink: "#EAF2FF",
  sub: "#8CA2C4",
  dim: "#54688A",
  cyan: "#4FD8FF",
  cyanDeep: "#1E9CFF",
  amber: "#FFB454",
  green: "#5DF2B0",
  line: "rgba(120,165,225,0.22)",
  lineSoft: "rgba(120,165,225,0.12)",
  panel: "rgba(13,22,37,0.78)",
};
const CODE_LINES = ["play=lambda e:([],[[((ord(c)+26)%226-127)*.014 for c in'", "Æ«x¤sUɡų|Ŧ®kbLYrZ2S<ûS>9:.=^QU78nŬng%UJYC<7/827;4KtŤ`_dEţ4)", ";X-1F3+IPCVA@ÇżƀŻ|gwų|šbjw[bL^ 55PG7V,\"D?=`HbŲ~`Ű£ƁŸbfFgeq}", "ŧpO=ÛE?[?8K.5IL@K<%4$ý%EÔá/c]\";AI8ɡŬqŹuq¢ŰR0viX?![ìfohq#Èä'", "'[int((((e[3]+1j*e[4])**1e-6).imag*-15278875-139.94*e[2]+18.299+i)%48/6)::8]]for i in range(48)])"];

/* ------------------------------------------------------------------ 基础原语 */
function tx(c, s, x, y, o) {
  o = o || {};
  c.save();
  if (o.alpha != null) c.globalAlpha = o.alpha;
  c.font = (o.w || 400) + " " + (o.size || 28) + "px " + (o.fam || SANS);
  c.textAlign = o.align || "left";
  c.textBaseline = o.base || "alphabetic";
  if (o.ls && "letterSpacing" in c) c.letterSpacing = o.ls + "px";
  if (o.glow) {
    c.shadowColor = o.glowColor || o.color || C.ink;
    c.shadowBlur = o.glow;
  }
  c.fillStyle = o.color || C.ink;
  c.fillText(s, x, y);
  c.restore();
}
function ln(c, x1, y1, x2, y2, color, w, dash) {
  c.save();
  c.strokeStyle = color || C.line;
  c.lineWidth = w || 1;
  if (dash) c.setLineDash(dash);
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.restore();
}
function rr(c, x, y, w, h, r, fill, stroke, sw) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, r == null ? 16 : r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw || 1; c.stroke(); }
  c.restore();
}
function dot(c, x, y, r, fill, alpha, glow) {
  c.save();
  if (alpha != null) c.globalAlpha = alpha;
  if (glow) { c.shadowColor = fill; c.shadowBlur = glow; }
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.restore();
}
function arrowHead(c, x, y, ang, size, color) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-size, size * 0.55);
  c.lineTo(-size, -size * 0.55);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.restore();
}
function arrow(c, x1, y1, x2, y2, color, w, size) {
  ln(c, x1, y1, x2, y2, color, w || 2);
  arrowHead(c, x2, y2, Math.atan2(y2 - y1, x2 - x1), size || 12, color);
}

/* ------------------------------------------------------------------ 背景与页眉页脚 */
function backdrop(c) {
  let g = c.createRadialGradient(120, 30, 0, 120, 30, 1000);
  g.addColorStop(0, "rgba(54,140,255,0.15)");
  g.addColorStop(0.5, "rgba(30,80,170,0.05)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.save();
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
  let g2 = c.createRadialGradient(W - 60, H - 40, 0, W - 60, H - 40, 760);
  g2.addColorStop(0, "rgba(255,170,80,0.07)");
  g2.addColorStop(1, "rgba(0,0,0,0)");
  c.save();
  c.fillStyle = g2;
  c.fillRect(0, 0, W, H);
  c.restore();
  c.save();
  c.fillStyle = "rgba(125,175,235,0.07)";
  for (let y = 36; y < H; y += 36) {
    for (let x = 36; x < W; x += 36) {
      c.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
    }
  }
  c.restore();
}
function pageTag(c, i, total, tag) {
  tx(c, "PGK · 图文", 72, 92, { size: 21, w: 600, ls: 3, color: "rgba(120,205,255,0.92)" });
  ln(c, 72, 124, 1008, 124, "rgba(120,165,225,0.20)", 1);
  ln(c, 72, 124, 120, 124, C.cyan, 2);
  ln(c, 72, 1350, 1008, 1350, "rgba(120,165,225,0.20)", 1);
  tx(c, tag, 72, 1392, { size: 17, fam: MONO, ls: 2, color: C.dim });
  tx(c, String(i).padStart(2, "0") + " / " + String(total).padStart(2, "0"), 1008, 1392,
     { size: 20, fam: MONO, ls: 2, color: C.sub, align: "right" });
}
function header(c, kicker, title, sub, tsize) {
  tsize = tsize || 86;
  tx(c, kicker, 72, 196, { size: 21, w: 700, ls: 3, color: C.cyan });
  const ty = 196 + 14 + tsize;
  tx(c, title, 72, ty, { size: tsize, w: 900, color: C.ink });
  if (sub) tx(c, sub, 72, ty + 48, { size: 26, color: C.sub });
  return ty + 48;
}

/* ------------------------------------------------------------------ 工具 */
function pickSet(n, k, seed) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(i);
  let s = seed >>> 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return new Set(a.slice(0, k));
}
function hash01(i) {
  let x = Math.imul(i + 1, 2654435761) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  return (x >>> 0) / 4294967296;
}

/* ------------------------------------------------------------------ 01 封面 */
function sCover(c) {
  c.save();
  backdrop(c);
  tx(c, "PGK · 图文", 72, 92, { size: 21, w: 600, ls: 3, color: "rgba(120,205,255,0.92)" });
  ln(c, 72, 124, 1008, 124, "rgba(120,165,225,0.20)", 1);
  ln(c, 72, 124, 120, 124, C.cyan, 2);
  ln(c, 72, 1350, 1008, 1350, "rgba(120,165,225,0.20)", 1);
  tx(c, "OPENAI · JIAYI WENG × UNITREE DEX5-S", 72, 1392, { size: 17, fam: MONO, ls: 2, color: C.dim });
  tx(c, "01 / 10", 1008, 1392, { size: 20, fam: MONO, ls: 2, color: C.sub, align: "right" });

  // 右侧：二进制雨（确定性伪随机）
  let seed = 20261228;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  c.save();
  c.font = "14px " + MONO;
  for (let row = 0; row < 30; row++) {
    const y = 706 + row * 21;
    let bits = "";
    for (let k = 0; k < 14; k++) bits += rnd() > 0.5 ? "1" : "0";
    c.fillStyle = "rgba(79,216,255," + (0.04 + 0.07 * rnd()).toFixed(3) + ")";
    c.fillText(bits, 838, y);
  }
  c.restore();

  // kicker
  tx(c, "OPENAI × UNITREE DEX5-S · 2026.12.28", 72, 306, { size: 22, fam: MONO, ls: 3, color: C.cyan });
  // 365
  let gs = c.createLinearGradient(0, 360, 0, 720);
  gs.addColorStop(0, "#FFFFFF");
  gs.addColorStop(1, "#5FD6FF");
  c.save();
  c.font = "700 360px " + MONO;
  c.fillStyle = gs;
  c.shadowColor = "rgba(79,216,255,0.35)";
  c.shadowBlur = 70;
  c.fillText("365", 60, 700);
  c.restore();
  tx(c, "BYTES", 742, 540, { size: 46, fam: MONO, w: 700, ls: 12, color: C.cyan });
  tx(c, "Python 代码 · 含权重", 742, 594, { size: 26, color: C.sub });
  tx(c, "365b.py", 742, 634, { size: 20, fam: MONO, color: C.dim });

  ln(c, 72, 770, 1008, 770, "rgba(120,165,225,0.24)", 1);
  tx(c, "接住一支从半空", 72, 912, { size: 104, w: 900, color: C.ink });
  tx(c, "掉下来的笔", 72, 1028, { size: 104, w: 900, color: C.ink });
  tx(c, "1024 次随机落笔 · 913 次接住 · 89.2%", 72, 1124, { size: 34, w: 600, color: C.ink });
  tx(c, "对照：1 MB 神经网络，同场 71 / 1024 · 6.9%", 72, 1176, { size: 26, color: C.amber });
  tx(c, "无神经网络 · 无人工示范 · 无外部奖励", 72, 1232, { size: 24, color: C.sub });
  c.restore();
}

/* ------------------------------------------------------------------ 02 对照：1024 次，两种学生 */
function sCompare(c) {
  c.save();
  backdrop(c);
  pageTag(c, 2, 10, "TRIALS · 1024 RANDOM DROPS · 60 S HOLD · 10 NET TURNS");
  header(c, "01 · 对照 BENCHMARK", "1024 次，两种学生",
         "同一套随机落笔，同一条过关线：接住 · 60 秒不落地 · ≥10 个有效净圈", 86);

  const y0 = 404, pw = 456, ph = 640;
  const panels = [
    { x: 72, accent: C.cyan, label: "A · 代码", tag: "365 B", pct: "89.2%", hit: 913, count: "913 / 1024", set: pickSet(1024, 913, 20261228), glow: 24 },
    { x: 552, accent: C.amber, label: "B · 神经网络", tag: "1 MB", pct: "6.9%", hit: 71, count: "71 / 1024", set: pickSet(1024, 71, 20261229), glow: 0 },
  ];
  for (const p of panels) {
    rr(c, p.x, y0, pw, ph, 20, C.panel, "rgba(130,175,235,0.18)", 1);
    tx(c, p.label, p.x + 28, y0 + 54, { size: 30, w: 700, color: p.accent });
    tx(c, p.tag, p.x + pw - 28, y0 + 52, { size: 24, fam: MONO, color: C.sub, align: "right", ls: 1 });
    rr(c, p.x + 28, y0 + 72, 40, 4, 2, p.accent);
    tx(c, p.pct, p.x + 28, y0 + 186, {
      size: 82, w: 700, fam: MONO, color: C.ink, glow: p.glow, glowColor: "rgba(79,216,255,0.35)",
    });
    tx(c, p.count, p.x + pw - 28, y0 + 172, { size: 19, fam: MONO, color: C.sub, align: "right" });
    // 32 × 32 点阵
    const cols = 32, cell = 12.5, gx = p.x + 28, gy = y0 + 216;
    for (let r = 0; r < 32; r++) {
      for (let q = 0; q < cols; q++) {
        const idx = r * cols + q;
        const cx = gx + q * cell + cell / 2;
        const cy = gy + r * cell + cell / 2;
        if (p.set.has(idx)) {
          c.save();
          c.globalAlpha = 0.5 + 0.5 * hash01(idx);
          c.beginPath();
          c.arc(cx, cy, 3.3, 0, Math.PI * 2);
          c.fillStyle = p.accent;
          c.fill();
          c.restore();
        } else {
          c.save();
          c.globalAlpha = 0.9;
          c.beginPath();
          c.arc(cx, cy, 2.2, 0, Math.PI * 2);
          c.fillStyle = "rgba(120,165,225,0.16)";
          c.fill();
          c.restore();
        }
      }
    }
  }

  // 题目参数 2×2
  const facts = [
    ["DROP", "35–65 cm 落下，位置朝向随机"],
    ["HAND", "22 关节，手腕固定，静止起步"],
    ["SENSE", "6 个带噪数字，笔心 + 方向"],
    ["PASS", "60 秒不落地 + ≥10 净圈"],
  ];
  const fx = [72, 552], fy = [1104, 1160];
  facts.forEach((f, i) => {
    const x = fx[i % 2], y = fy[Math.floor(i / 2)];
    tx(c, f[0], x, y, { size: 18, fam: MONO, w: 700, color: C.cyan, ls: 1 });
    tx(c, f[1], x + 86, y, { size: 23, color: C.ink });
  });

  tx(c, "注 1 · 宇树 93.4% 是自家题目（笔已在手、照 10 段示范）；6.9% 是「空中随机接笔」这套测法。", 72, 1230, { size: 19, color: C.dim });
  tx(c, "注 2 · 1024 次为随机落笔测试；365 字节不含仿真器，也不含 Astra 的搜索与试错成本。", 72, 1266, { size: 19, color: C.dim });
  c.restore();
}

/* ------------------------------------------------------------------ 03 题目：从照着做，到盲接盲转 */
function sTask(c) {
  c.save();
  backdrop(c);
  pageTag(c, 3, 10, "TASK · DROP 35–65 CM · CATCH · SPIN 60 S · 10 NET TURNS");
  header(c, "02 · 题目 TASK", "从照着做，到盲接盲转",
         "宇树 Dex5-S 灵巧手，22 个关节；翁家翌换了起点、输入和过关条件", 82);

  const cy = 396, ch = 470;
  const cards = [
    { x: 72, accent: C.amber, title: "宇树 · 原题", tag: "1 MB 神经网络", rows: [
      ["起点", "笔已在手里"],
      ["参考", "10 段人手示范"],
      ["策略", "1 MB 神经网络"],
      ["体系", "SuperMimic · 世界模型 RL"],
      ["自评", "93.4%（1,195 / 1,280）"],
    ]},
    { x: 552, accent: C.cyan, title: "翁家翌 · 新题", tag: "365 B 代码", rows: [
      ["起点", "笔从 35–65 cm 掉下"],
      ["初始", "位置、朝向都随机"],
      ["手", "手腕固定，22 关节"],
      ["观测", "6 个带噪数字"],
      ["过关", "60 秒不落 + ≥10 净圈"],
    ]},
  ];
  for (const k of cards) {
    rr(c, k.x, cy, 456, ch, 20, C.panel, "rgba(130,175,235,0.18)", 1);
    tx(c, k.title, k.x + 28, cy + 58, { size: 32, w: 700, color: k.accent });
    tx(c, k.tag, k.x + 456 - 28, cy + 54, { size: 21, fam: MONO, color: C.sub, align: "right" });
    rr(c, k.x + 28, cy + 76, 40, 4, 2, k.accent);
    k.rows.forEach((r, i) => {
      const y = cy + 132 + i * 60;
      tx(c, r[0], k.x + 28, y, { size: 19, w: 600, color: k.accent, ls: 1 });
      tx(c, r[1], k.x + 104, y, { size: 25, color: C.ink });
    });
  }

  // 底部四个参数块
  const tiles = [
    ["PEN", "230 × ⌀16 mm", "35 g"],
    ["HAND", "22 关节", "手腕固定"],
    ["SENSE", "6 个带噪数字", "笔心 + 笔杆方向"],
    ["SCORE", "60 s + ≥10 净圈", "反转抵消 / 竖转不计"],
  ];
  const tw = 222, gap = 16, ty = 900, th = 144;
  tiles.forEach((t, i) => {
    const x = 72 + i * (tw + gap);
    rr(c, x, ty, tw, th, 14, "rgba(15,26,42,0.72)", "rgba(130,175,235,0.16)", 1);
    tx(c, t[0], x + 20, ty + 34, { size: 16, fam: MONO, w: 700, color: C.cyan, ls: 1 });
    tx(c, t[1], x + 20, ty + 78, { size: 25, w: 700, color: C.ink });
    tx(c, t[2], x + 20, ty + 114, { size: 17, color: C.sub });
  });

  tx(c, "计分后来加严：检查笔两端是否真在转，要求 5–10 秒能看到两圈有效旋转。", 72, 1092, { size: 23, color: C.sub });
  tx(c, "每次松手，位置与朝向都随机；22 个关节从静止开始；相机只给 6 个带噪数字。", 72, 1134, { size: 23, color: C.sub });
  tx(c, "来源：Unitree dex5s pen spin 开源仓库；翁家翌博客 / X（2026-12-28）", 72, 1276, { size: 18, color: C.dim });
  c.restore();
}

/* ------------------------------------------------------------------ 04 解码：365 字节里，是 8 个手势 */
function sDecode(c) {
  c.save();
  backdrop(c);
  pageTag(c, 4, 10, "DECODE · 176 CHARS → 176 TARGET ANGLES → 22 JOINTS × 8 POSES");
  header(c, "03 · 解码 DECODE", "365 字节里，是 8 个手势",
         "176 个字符 = 22 个关节 × 8 个手势；落笔读一次，之后开环", 76);

  // 代码卡片
  const cy0 = 398;
  rr(c, 72, cy0, 936, 196, 18, C.panel, "rgba(130,175,235,0.18)", 1);
  tx(c, "365b.py · 原文", 100, cy0 + 34, { size: 19, fam: MONO, color: C.cyan, ls: 1 });
  tx(c, "365 bytes · 含权重", 980, cy0 + 34, { size: 17, fam: MONO, color: C.dim, align: "right" });
  for (let i = 0; i < CODE_LINES.length; i++) {
    const col = (i >= 1 && i <= 3) ? "rgba(79,216,255,0.86)" : "rgba(190,215,245,0.80)";
    tx(c, CODE_LINES[i].replace(/\n/g, ""), 100, cy0 + 66 + i * 25, { size: 14.5, fam: MONO, color: col });
  }

  // 环
  const cx = 540, cy = 936, R = 186;
  c.save();
  c.strokeStyle = "rgba(120,165,225,0.20)";
  c.lineWidth = 1;
  c.setLineDash([4, 7]);
  c.beginPath();
  c.arc(cx, cy, 132, 0, Math.PI * 2);
  c.stroke();
  c.restore();
  const startIdx = 2;
  for (let i = 0; i < 8; i++) {
    const a1 = (-90 + i * 45 + 15) * Math.PI / 180;
    const a2 = (-90 + (i + 1) * 45 - 15) * Math.PI / 180;
    c.save();
    c.strokeStyle = "rgba(79,216,255,0.45)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, R, a1, a2);
    c.stroke();
    c.restore();
    const hx = cx + R * Math.cos(a2), hy = cy + R * Math.sin(a2);
    arrowHead(c, hx, hy, a2 + Math.PI / 2, 11, "rgba(79,216,255,0.85)");
  }
  for (let i = 0; i < 8; i++) {
    const a = (-90 + i * 45) * Math.PI / 180;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    const hi = (i === startIdx);
    c.save();
    if (hi) { c.shadowColor = "rgba(79,216,255,0.65)"; c.shadowBlur = 30; }
    c.beginPath();
    c.arc(x, y, 40, 0, Math.PI * 2);
    c.fillStyle = hi ? C.cyan : "rgba(9,18,32,0.96)";
    c.fill();
    c.shadowBlur = 0;
    c.lineWidth = 1.6;
    c.strokeStyle = hi ? "rgba(255,255,255,0.65)" : "rgba(79,216,255,0.5)";
    c.stroke();
    c.restore();
    tx(c, "G" + (i + 1), x, y + 8, { size: 24, w: 700, fam: MONO, align: "center", color: hi ? "#04121f" : C.ink });
  }
  tx(c, "0.96 s", cx, cy + 4, { size: 62, w: 700, fam: MONO, align: "center", color: C.ink });
  tx(c, "一轮 8 拍 · 120 ms / 拍", cx, cy + 42, { size: 21, align: "center", color: C.sub });
  tx(c, "50 Hz 开环 · 不再看笔", cx, cy + 74, { size: 18, align: "center", color: C.dim });

  // 左右数字
  tx(c, "22", 76, cy - 2, { size: 74, w: 700, fam: MONO, color: C.ink });
  tx(c, "个关节", 80, cy + 34, { size: 21, color: C.sub });
  tx(c, "× 8 手势", 80, cy + 64, { size: 21, color: C.sub });
  tx(c, "176", 1008, cy - 2, { size: 74, w: 700, fam: MONO, color: C.cyan, align: "right" });
  tx(c, "个目标角", 1008, cy + 34, { size: 21, color: C.sub, align: "right" });
  tx(c, "全塞进 176 字符", 1008, cy + 64, { size: 21, color: C.sub, align: "right" });

  tx(c, "① 落笔瞬间：读一次高度 + 朝向 → 选从哪个手势起拍（G3 高亮）", 72, 672, { size: 24, color: C.ink });
  tx(c, "② 接下来 60 秒：每 120 ms 换一个手势，一轮 0.96 秒，不再看笔", 72, 1212, { size: 25, color: C.ink });
  tx(c, "176 CHARS · 8 POSES · 120 MS / POSE · 0.96 S / CYCLE · 50 HZ · 22 JOINTS", 72, 1276,
     { size: 18, fam: MONO, color: C.dim, ls: 1 });
  c.restore();
}

/* ------------------------------------------------------------------ 05 方法：启发式学习 */
function sMethod(c) {
  c.save();
  backdrop(c);
  pageTag(c, 5, 10, "METHOD · HEURISTIC LEARNING · NO NN · NO GRADIENT · NO REWARD");
  header(c, "04 · 方法 METHOD", "没有梯度，只有回看和改代码",
         "「启发式学习」：把仿真环境丢给模型，让它自己写、跑、看轨迹、打分、改代码", 70);

  // 四个 0
  const zeros = [["0", "神经网络"], ["0", "梯度下降"], ["0", "人工示范"], ["0", "外部奖励"]];
  zeros.forEach((z, i) => {
    const x = 72 + i * 234;
    tx(c, z[0], x, 430, { size: 56, w: 700, fam: MONO, color: C.cyan });
    tx(c, z[1], x + 42, 424, { size: 25, w: 600, color: C.ink });
  });

  // 2×2 循环卡片
  const bw = 408, bh = 190, x1 = 72, x2 = 600, y1 = 560, y2 = 820;
  const blocks = [
    { x: x1, y: y1, n: "01", t: "给环境", b: ["MuJoCo 仿真：22 关节、", "6 个带噪观测、每次 60 秒考核"] },
    { x: x2, y: y1, n: "02", t: "写代码", b: ["Astra 写控制策略；", "禁用神经网络与梯度下降"] },
    { x: x2, y: y2, n: "03", t: "跑 + 回看", b: ["试 1024 次，回看轨迹：", "笔在哪、朝向、转过多少度"] },
    { x: x1, y: y2, n: "04", t: "打分 + 改", b: ["自己定启发式指标打分，", "改代码，再跑"] },
  ];
  for (const b of blocks) {
    rr(c, b.x, b.y, bw, bh, 18, C.panel, "rgba(130,175,235,0.18)", 1);
    tx(c, b.n, b.x + 26, b.y + 46, { size: 19, fam: MONO, w: 700, color: C.cyan });
    tx(c, b.t, b.x + 76, b.y + 48, { size: 32, w: 700, color: C.ink });
    tx(c, b.b[0], b.x + 26, b.y + 106, { size: 23, color: C.sub });
    tx(c, b.b[1], b.x + 26, b.y + 142, { size: 23, color: C.sub });
  }
  // 箭头
  arrow(c, 486, 655, 594, 655, "rgba(79,216,255,0.85)", 2, 11);
  arrow(c, 804, 756, 804, 814, "rgba(79,216,255,0.85)", 2, 11);
  arrow(c, 594, 915, 486, 915, "rgba(79,216,255,0.85)", 2, 11);
  arrow(c, 276, 814, 276, 756, "rgba(79,216,255,0.85)", 2, 11);
  tx(c, "LOOP", 540, 796, { size: 15, fam: MONO, color: C.dim, align: "center", ls: 4 });

  // 脚注时间线
  const notes = [
    "12.24 博客《Beating Neural Nets with Code》：提出「启发式学习」，AI 终将回归到 code",
    "12.28 宇树开源 Dex5-S 转笔 → 18 小时 45 分后，翁家翌贴出 365 字节结果",
    "此前：同思路写出无神经网络分类器，ImageNet Top-1 66.0%，超过 TorchVision AlexNet",
  ];
  notes.forEach((s, i) => {
    const y = 1104 + i * 48;
    rr(c, 72, y - 12, 8, 8, 1, C.cyan);
    tx(c, s, 94, y, { size: 21.5, color: C.sub });
  });
  tx(c, "GPT-6.3 Astra（max）负责搜索与编写；上了场，执行的是那 365 字节，不再调用模型。", 72, 1284,
     { size: 20, color: C.dim });
  c.restore();
}

/* ------------------------------------------------------------------ 06 泛化：换支粗笔，1.3 秒 */
function sGeneralize(c) {
  c.save();
  backdrop(c);
  pageTag(c, 6, 10, "GENERALIZE · ⌀16 → 17.6 MM · 8 S → 1.3 S");
  header(c, "05 · 泛化 GENERALIZE", "换支粗笔，1.3 秒",
         "笔杆直径 16 → 17.6 mm（+10%）：先看原代码扛不扛，再看能不能现场改", 86);

  const rows = [
    { tag: "A · 原笔 ⌀16 mm", pct: "89.2%", sub: "913 / 1024", v: 89.2 },
    { tag: "B · 粗笔 ⌀17.6 mm · 一行不改", pct: "84.9%", sub: "869 / 1024", v: 84.9 },
    { tag: "C · 粗笔 ⌀17.6 mm · 喂 8 秒旧轨迹 → 1.3 秒重算", pct: "90.1%", sub: "923 / 1024", v: 90.1 },
  ];
  const tys = [446, 620, 794];
  rows.forEach((r, i) => {
    const ty = tys[i];
    tx(c, r.tag, 72, ty + 12, { size: 24, color: C.sub });
    rr(c, 72, ty + 32, 600, 34, 17, "rgba(120,165,225,0.10)");
    const bw = 600 * r.v / 100;
    c.save();
    c.beginPath();
    c.roundRect(72, ty + 32, bw, 34, 17);
    const g = c.createLinearGradient(72, 0, 72 + bw, 0);
    g.addColorStop(0, "rgba(30,140,255,0.55)");
    g.addColorStop(1, C.cyan);
    c.fillStyle = g;
    if (i === 2) { c.shadowColor = "rgba(79,216,255,0.55)"; c.shadowBlur = 16; }
    c.fill();
    c.restore();
    tx(c, r.pct, 1008, ty + 68, { size: 78, w: 700, fam: MONO, color: C.ink, align: "right" });
    tx(c, r.sub, 1008, ty + 98, { size: 21, fam: MONO, color: C.sub, align: "right" });
  });

  // 8 s → 1.3 s 卡片
  rr(c, 72, 936, 936, 166, 20, C.panel, "rgba(130,175,235,0.18)", 1);
  tx(c, "8s", 106, 1028, { size: 82, w: 700, fam: MONO, color: C.cyan });
  tx(c, "旧笔的仿真轨迹", 108, 1068, { size: 21, color: C.sub });
  arrow(c, 290, 1004, 420, 1004, "rgba(79,216,255,0.85)", 2, 12);
  tx(c, "1.3s", 355, 984, { size: 34, w: 700, fam: MONO, color: C.ink, align: "center" });
  tx(c, "重算 176 个角", 355, 1038, { size: 18, color: C.sub, align: "center" });
  tx(c, "读轨迹 → 算新关节角 → 写新代码", 460, 1018, { size: 29, w: 600, color: C.ink });
  tx(c, "1.3 秒只是改动；最早找到 8 个手势的探索不计在内。", 460, 1062, { size: 20, color: C.dim });

  // 引语
  rr(c, 72, 1176, 4, 100, 2, C.cyan);
  tx(c, "「条件反射可能就是智能的 cache。」", 98, 1232, { size: 44, w: 600, color: C.ink });
  tx(c, "—— 翁家翌", 98, 1284, { size: 22, color: C.sub });
  c.restore();
}

/* ------------------------------------------------------------------ 07 边界 */
function sScope(c) {
  c.save();
  backdrop(c);
  pageTag(c, 7, 10, "SCOPE · SIM ONLY · 365 B EXCLUDES SIM & SEARCH");
  header(c, "06 · 边界 SCOPE", "先看清楚：这是仿真",
         "成绩是真的，边界也要说清楚：哪些发生了，哪些还没有", 86);

  // 时间线
  ln(c, 90, 470, 1000, 470, "rgba(120,165,225,0.25)", 1.2);
  const cols = [
    { x: 90, time: "12.24", lines: ["博客", "《Beating Neural Nets", "with Code》", "提出「启发式学习」"] },
    { x: 404, time: "12.28", lines: ["宇树开源", "Dex5-S 转笔", "人手示范 + 1 MB 网络"] },
    { x: 728, time: "+18h45m", lines: ["翁家翌贴出", "365 字节 · 913 / 1024", "89.2% 接住"] },
  ];
  cols.forEach((col) => {
    tx(c, col.time, col.x, 446, { size: 34, w: 700, fam: MONO, color: C.cyan });
    dot(c, col.x + 4, 470, 6, C.cyan, 1, 14);
    col.lines.forEach((line, k) => {
      if (k === 0) tx(c, line, col.x, 518, { size: 26, w: 700, color: C.ink });
      else tx(c, line, col.x, 518 + k * 30, { size: 20, color: C.sub });
    });
  });

  // 2×2 边界卡片
  const cards = [
    { x: 72, y: 650, id: "A", t: "仿真，不是真机", b: ["MuJoCo CPU 仿真，没上真机。", "宇树真机：RealSense D435 + SAM", "+ FoundationPose，50 Hz。"] },
    { x: 552, y: 650, id: "B", t: "365 字节，不含仿真器", b: ["不含 Astra 的搜索与试错成本，", "也不含搭仿真环境的功夫。", "含权重的是那串策略本身。"] },
    { x: 72, y: 912, id: "C", t: "93.4% 与 6.9%，不是同一题", b: ["93.4%：笔已在手，跟 10 段示范", "1,195 / 1,280", "6.9%：空中随机落笔，盲转 60 秒", "71 / 1,024"] },
    { x: 552, y: 912, id: "D", t: "泛化有边界", b: ["同一节奏改关节角可以：", "8 秒轨迹 → 1.3 秒出新数。", "换任务、换手型：还得重新搜。"] },
  ];
  for (const k of cards) {
    rr(c, k.x, k.y, 456, 236, 18, C.panel, "rgba(130,175,235,0.18)", 1);
    tx(c, k.id, k.x + 24, k.y + 42, { size: 17, fam: MONO, w: 700, color: C.cyan });
    tx(c, k.t, k.x + 54, k.y + 46, { size: 27, w: 700, color: C.ink });
    k.b.forEach((line, i) => {
      tx(c, line, k.x + 26, k.y + 96 + i * 34, { size: 20, color: C.sub });
    });
  }
  tx(c, "来源：机器之心 2026-12-29；翁家翌《Beating Neural Nets with Code》；Unitree dex5s_pen_spin 仓库", 72, 1240,
     { size: 18, color: C.dim });
  c.restore();
}

/* ------------------------------------------------------------------ 08 思考之一：学生不必是神经网络 */
function sIdea1(c) {
  c.save();
  backdrop(c);
  pageTag(c, 8, 10, "IDEA 01 · THE STUDENT NEED NOT BE A NEURAL NETWORK");
  header(c, "07 · 思考 ONE", "学生，不一定非得是神经网络",
         "把大模型当教师：它教出来的「学生」，不必是一张权重表", 70);

  const cards = [
    { x: 72, accent: C.amber, who: "学生 A", tag: "权重表", big: "1 MB", sub: "神经网络的参数", rows: [
      "路子：反向传播 + 梯度下降",
      "学到的：一张权重表",
      "换粗笔：得重训 / 微调",
    ]},
    { x: 552, accent: C.cyan, who: "学生 B", tag: "一段代码", big: "365 B", sub: "Python + 176 个字符", rows: [
      "路子：搜索 + 回看 + 改代码",
      "学到的：8 个手势 + 176 个角",
      "换粗笔：1.3 秒改数 → 90.1%",
    ]},
  ];
  for (const k of cards) {
    rr(c, k.x, 390, 456, 520, 20, C.panel, "rgba(130,175,235,0.18)", 1);
    tx(c, k.who, k.x + 28, 440, { size: 21, fam: MONO, w: 700, color: k.accent, ls: 2 });
    tx(c, k.tag, k.x + 456 - 28, 440, { size: 19, color: C.sub, align: "right" });
    tx(c, k.big, k.x + 26, 566, { size: 104, w: 700, fam: MONO, color: C.ink });
    tx(c, k.sub, k.x + 28, 610, { size: 22, color: C.sub });
    rr(c, k.x + 28, 638, 40, 4, 2, k.accent);
    k.rows.forEach((r, i) => {
      const y = 706 + i * 56;
      dot(c, k.x + 34, y - 8, 3, k.accent, 0.9, 0);
      tx(c, r, k.x + 50, y, { size: 24, color: C.ink });
    });
  }
  tx(c, "体积：1 MB ÷ 365 B ≈ 2,873×", 72, 980, { size: 29, w: 600, color: C.ink });
  tx(c, "按 1 MB = 1,048,576 B 计", 72, 1012, { size: 18, color: C.dim });

  const lines = [
    "老路：找架构、调参数、反向传播，产物是权重。",
    "新路：让大模型直接搜一段能跑的程序，产物是代码。",
    "学生可以换形态：不背参数，背一串状态和节拍。",
  ];
  lines.forEach((s, i) => {
    const y = 1106 + i * 56;
    rr(c, 72, y - 22, 8, 8, 1, C.cyan);
    tx(c, s, 94, y, { size: 29, w: 500, color: C.ink });
  });
  c.restore();
}

/* ------------------------------------------------------------------ 09 思考之二：教师可以当场造个小模型 */
function sIdea2(c) {
  c.save();
  backdrop(c);
  pageTag(c, 9, 10, "IDEA 02 · A SMALL STATE-MACHINE MODEL ON THE SPOT");
  header(c, "08 · 思考 TWO", "教师可以当场造个小模型",
         "不是先训一个通用大脑：看眼前的场景，现场造一个带状态迁移的小东西", 76);

  // 8 状态链
  const yy = 470, x0 = 124, step = 118;
  for (let i = 0; i < 8; i++) {
    const x = x0 + i * step;
    if (i < 7) arrow(c, x + 34, yy, x + step - 34, yy, "rgba(79,216,255,0.55)", 1.6, 9);
    c.save();
    c.shadowColor = "rgba(79,216,255,0.35)";
    c.shadowBlur = i === 0 ? 22 : 0;
    c.beginPath();
    c.arc(x, yy, 28, 0, Math.PI * 2);
    c.fillStyle = i === 0 ? C.cyan : "rgba(9,18,32,0.95)";
    c.fill();
    c.shadowBlur = 0;
    c.lineWidth = 1.5;
    c.strokeStyle = "rgba(79,216,255,0.6)";
    c.stroke();
    c.restore();
    tx(c, "S" + i, x, yy + 7, { size: 20, w: 700, fam: MONO, align: "center", color: i === 0 ? "#04121f" : C.ink });
  }
  // 回环箭头
  c.save();
  c.strokeStyle = "rgba(79,216,255,0.45)";
  c.lineWidth = 1.6;
  c.setLineDash([5, 6]);
  c.beginPath();
  c.moveTo(x0 + 7 * step, yy + 30);
  c.lineTo(x0 + 7 * step, yy + 78);
  c.lineTo(x0, yy + 78);
  c.lineTo(x0, yy + 34);
  c.stroke();
  c.restore();
  arrowHead(c, x0, yy + 30, -Math.PI / 2, 9, "rgba(79,216,255,0.85)");
  tx(c, "一轮 0.96 s · 每 120 ms 一拍 · 22 关节同步走", 540, yy + 112,
     { size: 23, color: C.cyan, align: "center" });

  // 三块核心
  const tiles = [
    ["STATE / 状态", "8 个手势", "每个手势 22 个关节角"],
    ["TRANSITION / 迁移", "120 ms", "固定节拍，不用再观测"],
    ["REWRITE / 重写", "1.3 s", "场景变了只重算角度"],
  ];
  const tw = 296, gap = 24, ty = 648, th = 148;
  tiles.forEach((t, i) => {
    const x = 72 + i * (tw + gap);
    rr(c, x, ty, tw, th, 16, "rgba(15,26,42,0.72)", "rgba(130,175,235,0.16)", 1);
    tx(c, t[0], x + 22, ty + 34, { size: 15, fam: MONO, w: 700, color: C.cyan, ls: 1 });
    tx(c, t[1], x + 22, ty + 84, { size: 38, w: 700, color: C.ink });
    tx(c, t[2], x + 22, ty + 120, { size: 19, color: C.sub });
  });

  // 要点（全宽）
  const bullets = [
    "解决的是当下反复出现的复杂动作",
    "不必先训通用模型，也不用反向传播",
    "状态少、节拍固定：365 字节就能跑起来",
    "旧的留作 cache：下次改数，不用从零找",
  ];
  bullets.forEach((s, i) => {
    const y = 872 + i * 52;
    dot(c, 78, y - 8, 3, C.cyan, 0.9, 0);
    tx(c, s, 96, y, { size: 26, color: C.ink });
  });

  // 底部引语条
  rr(c, 72, 1096, 936, 150, 18, C.panel, "rgba(130,175,235,0.18)", 1);
  rr(c, 96, 1126, 4, 68, 2, C.cyan);
  tx(c, "「条件反射，可能就是智能的 cache。」", 118, 1166, { size: 30, w: 600, color: C.ink });
  tx(c, "—— 翁家翌", 118, 1208, { size: 20, color: C.sub });
  tx(c, "换笔那 1.3 秒，就是一次 cache 改写。", 330, 1208, { size: 19, color: C.dim });

  tx(c, "小模型不一定是神经网络：可以是一张状态表、一段代码、一个有限状态机。", 72, 1296,
     { size: 22, color: C.sub });
  c.restore();
}

/* ------------------------------------------------------------------ 10 结尾 */
function sEnd(c) {
  c.save();
  backdrop(c);
  pageTag(c, 10, 10, "END · CODE IS THE OLDEST FORM OF AI");
  tx(c, "09 · 结尾 END", 72, 232, { size: 21, w: 700, ls: 3, color: C.cyan });
  tx(c, "走到一段陌生楼梯前，", 72, 342, { size: 62, w: 700, color: C.ink });
  tx(c, "十秒钟写好爬楼梯的代码，", 72, 426, { size: 62, w: 700, color: C.ink });
  tx(c, "试几次就会了。", 72, 510, { size: 62, w: 700, color: C.ink });
  tx(c, "—— 翁家翌 · 12.24 博客", 72, 564, { size: 23, color: C.sub });
  ln(c, 72, 614, 180, 614, C.cyan, 3);
  tx(c, "几天后，笔接住了。", 72, 740, { size: 88, w: 900, color: C.ink, glow: 22, glowColor: "rgba(79,216,255,0.25)" });
  tx(c, "365 字节 · 无神经网络 · 无示范 · 无外部奖励", 72, 808, { size: 27, color: C.sub });
  tx(c, "Code 是人工智能最早的形式，", 72, 946, { size: 30, color: C.sub });
  tx(c, "而人工智能也终将回归到 code。", 72, 990, { size: 30, color: C.sub });

  // 右下角：楼梯 + 一个亮点
  c.save();
  c.strokeStyle = "rgba(79,216,255,0.50)";
  c.lineWidth = 2;
  c.shadowColor = "rgba(79,216,255,0.45)";
  c.shadowBlur = 12;
  let sx = 660, sy = 1290;
  c.beginPath();
  c.moveTo(sx, sy);
  for (let k = 0; k < 6; k++) {
    sx += 42; c.lineTo(sx, sy);
    sy -= 32; c.lineTo(sx, sy);
  }
  c.stroke();
  c.restore();
  dot(c, sx, sy, 5, C.cyan, 1, 22);
  tx(c, "365 BYTES × 1024 TRIALS × 913 CATCHES × 89.2%", 72, 1284, { size: 19, fam: MONO, color: "rgba(79,216,255,0.75)", ls: 1 });
  c.restore();
}

/* ------------------------------------------------------------------ 调度 */
const SLIDES = [sCover, sCompare, sTask, sDecode, sMethod, sGeneralize, sScope, sIdea1, sIdea2, sEnd];
const N = SLIDES.length;

PGK.scene({
  from: 0,
  to: N,
  draw(D, t) {
    const i = Math.max(0, Math.min(N - 1, Math.floor(t + 1e-6)));
    SLIDES[i](D.ctx);
  },
});