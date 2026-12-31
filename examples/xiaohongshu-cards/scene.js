/* 小红书结构化信息卡｜九页模板
   1080×1440，纯 Canvas 2D 绘制，可直接用 pgk render 导出。
   结构：杂志封面 + 信息卡；每页只承担一个判断。
   换选题时先改下面的 BRAND / MARK / KICKER / FOOTER，再替换各页文案。 */
const W = 1080;
const H = 1440;
const SANS = '"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
const SERIF = '"Noto Serif CJK SC","Songti SC","STSong",serif';
const MONO = '"DejaVu Sans Mono","JetBrains Mono",Menlo,Consolas,monospace';

const C = {
  paper: "#F7EFE3",
  card: "#FFF9F0",
  ink: "#17140F",
  sub: "#655A4D",
  faint: "#A09282",
  red: "#D93A22",
  redDeep: "#A92716",
  blue: "#1E4FD8",
  gold: "#C8922E",
  line: "#E2D5C4",
  dark: "#15120E",
  darkCard: "#211C16"
};

/* 栏目与徽标：复用模板时先改这几行。 */
const BRAND = "生活观察";
const MARK = "观";
const KICKER = "A LIFE OBSERVATION · 生活样本";
const FOOTER = "LIFE NOTES · 生活样本";

function font(o = {}) {
  return `${o.w || 400} ${o.size || 28}px ${o.fam || SANS}`;
}

function tx(c, s, x, y, o = {}) {
  c.save();
  c.font = font(o);
  c.textAlign = o.align || "left";
  c.textBaseline = o.base || "alphabetic";
  if (o.ls && "letterSpacing" in c) c.letterSpacing = `${o.ls}px`;
  c.fillStyle = o.color || C.ink;
  c.fillText(s, x, y);
  c.restore();
}

function measure(c, s, o = {}) {
  c.save();
  c.font = font(o);
  if (o.ls && "letterSpacing" in c) c.letterSpacing = `${o.ls}px`;
  const w = c.measureText(s).width;
  c.restore();
  return w;
}

function wrap(c, text, maxW, o = {}) {
  c.save();
  c.font = font(o);
  if (o.ls && "letterSpacing" in c) c.letterSpacing = `${o.ls}px`;
  const lines = [];
  String(text).split("\n").forEach((para) => {
    let current = "";
    for (const ch of para) {
      if (c.measureText(current + ch).width <= maxW) {
        current += ch;
      } else if (/[，。；：、！？）”】]/.test(ch) && current) {
        current += ch;
        lines.push(current);
        current = "";
      } else {
        if (current) lines.push(current);
        current = ch;
      }
    }
    if (current) lines.push(current);
  });
  c.restore();
  return lines;
}

function rr(c, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + radius, y);
  c.arcTo(x + w, y, x + w, y + h, radius);
  c.arcTo(x + w, y + h, x, y + h, radius);
  c.arcTo(x, y + h, x, y, radius);
  c.arcTo(x, y, x + w, y, radius);
  c.closePath();
}

function fillRR(c, x, y, w, h, r, color) {
  c.save();
  c.fillStyle = color;
  rr(c, x, y, w, h, r);
  c.fill();
  c.restore();
}

function strokeRR(c, x, y, w, h, r, color, lw = 1) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = lw;
  rr(c, x, y, w, h, r);
  c.stroke();
  c.restore();
}

function card(c, x, y, w, h, o = {}) {
  c.save();
  c.shadowColor = o.shadow || "rgba(45,32,18,0.10)";
  c.shadowBlur = o.blur || 22;
  c.shadowOffsetY = o.offsetY || 10;
  c.fillStyle = o.fill || C.card;
  rr(c, x, y, w, h, o.r || 28);
  c.fill();
  c.restore();
  if (o.stroke !== false) strokeRR(c, x, y, w, h, o.r || 28, o.strokeColor || C.line, o.lw || 1.5);
}

function line(c, x1, y1, x2, y2, color = C.line, lw = 1) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.restore();
}

function dot(c, x, y, r, color) {
  c.save();
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function chip(c, x, y, text, o = {}) {
  const size = o.size || 26;
  const padX = o.padX || 24;
  const h = o.h || 58;
  const w = measure(c, text, { size, w: 600, fam: o.fam || SANS, ls: o.ls || 0 }) + padX * 2;
  fillRR(c, x, y, w, h, h / 2, o.bg || "rgba(217,58,34,0.10)");
  tx(c, text, x + padX, y + h / 2 + size * 0.35, {
    size,
    w: 600,
    color: o.color || C.redDeep,
    fam: o.fam || SANS,
    align: "left"
  });
  return w;
}

function drawIcon(c, type, x, y, s, color) {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 7;
  c.lineCap = "round";
  c.lineJoin = "round";

  if (type === "check") {
    c.beginPath();
    c.moveTo(-34, 2);
    c.lineTo(-10, 27);
    c.lineTo(38, -28);
    c.stroke();
  } else if (type === "cross") {
    c.beginPath();
    c.moveTo(-28, -28);
    c.lineTo(28, 28);
    c.moveTo(28, -28);
    c.lineTo(-28, 28);
    c.stroke();
  } else if (type === "eye") {
    c.beginPath();
    c.moveTo(-48, 0);
    c.quadraticCurveTo(0, -38, 48, 0);
    c.quadraticCurveTo(0, 38, -48, 0);
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 14, 0, Math.PI * 2);
    c.stroke();
  } else if (type === "atom") {
    for (const a of [0, Math.PI / 3, -Math.PI / 3]) {
      c.save();
      c.rotate(a);
      c.beginPath();
      c.ellipse(0, 0, 48, 18, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, 7, 0, Math.PI * 2);
    c.fill();
  } else if (type === "coffee") {
    c.beginPath();
    c.roundRect(-36, -18, 58, 44, 10);
    c.stroke();
    c.beginPath();
    c.arc(28, 4, 14, -Math.PI / 2, Math.PI / 2);
    c.stroke();
    for (const sx of [-16, 2, 20]) {
      c.beginPath();
      c.moveTo(sx, -32);
      c.bezierCurveTo(sx - 8, -42, sx + 8, -48, sx, -58);
      c.stroke();
    }
  } else if (type === "noodle") {
    c.beginPath();
    c.moveTo(-42, 8);
    c.quadraticCurveTo(0, 42, 42, 8);
    c.stroke();
    c.beginPath();
    c.moveTo(-34, 8);
    c.lineTo(34, 8);
    c.stroke();
    c.beginPath();
    c.moveTo(-18, -34);
    c.lineTo(34, 18);
    c.moveTo(-4, -40);
    c.lineTo(46, 12);
    c.stroke();
  } else if (type === "music") {
    c.beginPath();
    c.moveTo(16, -40);
    c.lineTo(16, 22);
    c.moveTo(16, -40);
    c.lineTo(42, -32);
    c.stroke();
    c.beginPath();
    c.ellipse(-10, 26, 16, 10, -0.2, 0, Math.PI * 2);
    c.fill();
  } else if (type === "route") {
    c.beginPath();
    c.moveTo(-42, 34);
    c.bezierCurveTo(-16, 6, 10, 22, 28, -28);
    c.stroke();
    c.beginPath();
    c.arc(-42, 34, 7, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(28, -28, 15, 0, Math.PI * 2);
    c.stroke();
  } else if (type === "layers") {
    for (let i = 0; i < 3; i++) {
      const y = -24 + i * 22;
      c.beginPath();
      c.moveTo(-44, y);
      c.lineTo(0, y - 18);
      c.lineTo(44, y);
      c.lineTo(0, y + 18);
      c.closePath();
      c.stroke();
    }
  } else if (type === "relation") {
    c.beginPath();
    c.arc(-18, 0, 28, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(18, 0, 28, 0, Math.PI * 2);
    c.stroke();
  } else if (type === "compass") {
    c.beginPath();
    c.arc(0, 0, 42, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -30);
    c.lineTo(10, 8);
    c.lineTo(0, 30);
    c.lineTo(-10, -8);
    c.closePath();
    c.fill();
  } else if (type === "map") {
    c.beginPath();
    c.moveTo(-42, -30);
    c.lineTo(-14, -40);
    c.lineTo(14, -30);
    c.lineTo(42, -40);
    c.lineTo(42, 30);
    c.lineTo(14, 40);
    c.lineTo(-14, 30);
    c.lineTo(-42, 40);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(-14, -40);
    c.lineTo(-14, 30);
    c.moveTo(14, -30);
    c.lineTo(14, 40);
    c.stroke();
  } else if (type === "book") {
    c.beginPath();
    c.moveTo(-40, -30);
    c.quadraticCurveTo(-18, -38, 0, -26);
    c.quadraticCurveTo(18, -38, 40, -30);
    c.lineTo(40, 30);
    c.quadraticCurveTo(18, 22, 0, 34);
    c.quadraticCurveTo(-18, 22, -40, 30);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(0, -26);
    c.lineTo(0, 34);
    c.stroke();
  } else {
    c.beginPath();
    c.arc(0, 0, 38, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -38);
    c.lineTo(0, 38);
    c.moveTo(-38, 0);
    c.lineTo(38, 0);
    c.stroke();
  }
  c.restore();
}

function iconTile(c, type, x, y, size, bg = C.red, color = "#FFF9F0") {
  fillRR(c, x, y, size, size, size * 0.24, bg);
  drawIcon(c, type, x + size / 2, y + size / 2, size * 0.58, color);
}

function emblem(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.08);
  c.shadowColor = "rgba(120,40,20,0.22)";
  c.shadowBlur = 26;
  c.shadowOffsetY = 14;
  c.fillStyle = C.red;
  c.beginPath();
  c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  c.lineTo(0, 0);
  c.closePath();
  c.fill();
  c.restore();

  c.save();
  c.translate(x, y);
  c.rotate(-0.08);
  c.strokeStyle = C.ink;
  c.lineWidth = 10;
  c.beginPath();
  c.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
  c.stroke();
  c.strokeStyle = "rgba(255,249,240,0.55)";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, r - 18, 0, Math.PI * 2);
  c.stroke();
  tx(c, MARK, r * 0.34, r * 0.18, {
    size: r * 0.48,
    fam: SERIF,
    w: 700,
    color: C.card,
    align: "center"
  });
  c.restore();
}

function background(c, dark = false) {
  c.fillStyle = dark ? C.dark : C.paper;
  c.fillRect(0, 0, W, H);
  if (dark) {
    const g = c.createRadialGradient(930, 120, 0, 930, 120, 620);
    g.addColorStop(0, "rgba(217,58,34,0.24)");
    g.addColorStop(1, "rgba(217,58,34,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  } else {
    const g = c.createRadialGradient(980, 80, 0, 980, 80, 620);
    g.addColorStop(0, "rgba(217,58,34,0.11)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const g2 = c.createRadialGradient(20, 1360, 0, 20, 1360, 560);
    g2.addColorStop(0, "rgba(30,79,216,0.055)");
    g2.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g2;
    c.fillRect(0, 0, W, H);
    for (let y = 96; y < 1340; y += 40) {
      for (let x = 72; x <= 1008; x += 40) {
        c.fillStyle = "rgba(35,28,20,0.035)";
        c.fillRect(x, y, 1.4, 1.4);
      }
    }
  }
}

function header(c, n, dark = false) {
  const main = dark ? "#F7EFE3" : C.ink;
  const sub = dark ? "rgba(247,239,227,0.58)" : C.sub;
  tx(c, BRAND, 72, 88, { size: 25, w: 800, color: main, ls: 3 });
  tx(c, `${String(n).padStart(2, "0")} / 09`, 1008, 88, {
    size: 22,
    fam: MONO,
    color: sub,
    align: "right"
  });
  for (let i = 0; i < 9; i++) {
    fillRR(c, 72 + i * 104, 116, 92, 5, 3, i < n ? C.red : (dark ? "rgba(247,239,227,0.18)" : "rgba(35,28,20,0.12)"));
  }
}

function footer(c, dark = false) {
  const col = dark ? "rgba(247,239,227,0.42)" : C.faint;
  line(c, 72, 1350, 1008, 1350, dark ? "rgba(247,239,227,0.16)" : C.line, 1.5);
  tx(c, FOOTER, 72, 1390, { size: 18, fam: MONO, color: col, ls: 2 });
  tx(c, "不做全称判断", 1008, 1390, { size: 20, color: col, align: "right" });
}

function eyebrow(c, label, en, dark = false) {
  fillRR(c, 72, 166, 16, 16, 4, C.red);
  tx(c, label, 102, 183, { size: 27, w: 800, color: C.red, ls: 2 });
  tx(c, en, 1008, 183, {
    size: 19,
    fam: MONO,
    color: dark ? "rgba(247,239,227,0.48)" : C.faint,
    align: "right",
    ls: 2
  });
}

function titleBlock(c, label, en, title, n, dark = false) {
  eyebrow(c, label, en, dark);
  tx(c, String(n).padStart(2, "0"), 1008, 326, {
    size: 190,
    fam: SERIF,
    w: 700,
    color: dark ? "rgba(247,239,227,0.08)" : "rgba(23,20,15,0.065)",
    align: "right"
  });
  let size = 72;
  let lines = wrap(c, title, 850, { size, fam: SERIF, w: 700 });
  while (lines.length > 1 && size > 58) {
    size -= 4;
    lines = wrap(c, title, 850, { size, fam: SERIF, w: 700 });
  }
  let y = 306;
  lines.forEach((l) => {
    tx(c, l, 72, y, { size, fam: SERIF, w: 700, color: dark ? "#F7EFE3" : C.ink });
    y += size * 1.18;
  });
  fillRR(c, 72, y + 18, 76, 7, 4, C.red);
  return y + 58;
}

function quoteCard(c, text, y = 1168, h = 118, dark = false) {
  card(c, 72, y, 936, h, {
    fill: dark ? C.darkCard : "#F1E5D4",
    stroke: dark ? "rgba(247,239,227,0.12)" : "#E3D3BE",
    shadow: "rgba(45,32,18,0.06)"
  });
  fillRR(c, 72, y + 22, 7, h - 44, 4, C.red);
  const lines = wrap(c, text, 800, { size: 34, fam: SERIF, w: 600 });
  const lineH = 48;
  const startY = y + h / 2 - ((lines.length - 1) * lineH) / 2 + 12;
  lines.forEach((l, i) => {
    tx(c, l, 112, startY + i * lineH, {
      size: 34,
      fam: SERIF,
      w: 600,
      color: dark ? "#F7EFE3" : C.ink
    });
  });
}

function drawCover(c) {
  background(c);
  header(c, 1);
  emblem(c, 884, 286, 104);

  tx(c, KICKER, 72, 226, {
    size: 23,
    fam: MONO,
    color: C.sub,
    ls: 2
  });
  tx(c, "中年男人", 70, 374, { size: 118, fam: SERIF, w: 700, color: C.ink });
  tx(c, "喜欢什么？", 70, 508, { size: 118, fam: SERIF, w: 700, color: C.red });
  tx(c, "不是所有中年男人，只是一种状态的切片。", 76, 594, {
    size: 35,
    w: 500,
    color: C.sub
  });
  chip(c, 72, 636, "不做全称判断", { size: 25, h: 56 });

  const items = [
    ["01", "求知", "搞懂机制，而不是赢", "atom"],
    ["02", "日常", "快乐往往很具体", "coffee"],
    ["03", "记忆", "老歌是时间的坐标", "music"],
    ["04", "行走", "用脚步重新观察", "route"],
    ["05", "拆解", "把复杂摊开来看", "layers"],
    ["06", "分寸", "被理解，不被教育", "relation"]
  ];
  const xs = [72, 564];
  const ys = [724, 866, 1008];
  items.forEach((it, i) => {
    const x = xs[i % 2];
    const y = ys[Math.floor(i / 2)];
    card(c, x, y, 444, 124, { r: 24 });
    iconTile(c, it[3], x + 24, y + 24, 76, i % 2 ? C.blue : C.red);
    tx(c, it[0], x + 122, y + 43, { size: 22, fam: MONO, color: C.red, w: 700 });
    tx(c, it[1], x + 122, y + 82, { size: 38, fam: SERIF, w: 700, color: C.ink });
    tx(c, it[2], x + 122, y + 108, { size: 23, color: C.sub });
  });

  card(c, 72, 1172, 936, 112, { fill: C.dark, stroke: C.dark, shadow: "rgba(20,15,10,0.18)" });
  tx(c, "9 页看完｜一种生活状态的切片", 104, 1216, { size: 24, color: "rgba(247,239,227,0.62)" });
  tx(c, "你身边的中年男人，喜欢什么？", 104, 1260, { size: 38, w: 700, color: "#F7EFE3" });
  footer(c);
}

function drawBoundary(c) {
  background(c);
  header(c, 2);
  const y0 = titleBlock(c, "样本说明", "SAMPLE NOTE", "先划边界，再谈喜欢", 2);

  const cards = [
    {
      icon: "cross",
      bg: C.red,
      tag: "边界 01",
      title: "这不是说明书",
      body: "不把一种生活状态，说成所有中年男人的共同答案。"
    },
    {
      icon: "eye",
      bg: C.blue,
      tag: "边界 02",
      title: "这是一个切片",
      body: "观察的是热闹退去以后，人仍愿意长期投入的东西。"
    }
  ];
  cards.forEach((d, i) => {
    const y = y0 + i * 278;
    card(c, 72, y, 936, 246, { r: 30 });
    iconTile(c, d.icon, 112, y + 42, 92, d.bg);
    tx(c, d.tag, 238, y + 62, { size: 23, fam: MONO, color: d.bg, w: 700, ls: 1 });
    tx(c, d.title, 238, y + 116, { size: 44, fam: SERIF, w: 700, color: C.ink });
    const lines = wrap(c, d.body, 650, { size: 32, w: 500 });
    lines.forEach((l, j) => tx(c, l, 238, y + 174 + j * 48, { size: 32, color: C.sub }));
  });

  const tags = ["不贴标签", "不做评判", "不制造焦虑"];
  let x = 72;
  tags.forEach((t) => {
    x += chip(c, x, 1038, t, { size: 26, h: 58, bg: "rgba(30,79,216,0.09)", color: C.blue }) + 18;
  });
  quoteCard(c, "样本有限，所以只描述一种可能，不替所有人下结论。", 1148, 112);
  footer(c);
}

function drawCuriosity(c) {
  background(c);
  header(c, 3);
  const y0 = titleBlock(c, "01 求知", "CURIOSITY", "喜欢搞懂，而不是赢", 3);
  const rows = [
    ["atom", "机制优先", "比起漂亮答案，更关心逻辑能不能成立。", C.red],
    ["check", "验证优先", "能被复现、被检验的判断，才值得相信。", C.blue],
    ["book", "长期投入", "复杂系统、历史、地理和机制推演，都能让人安静下来。", C.gold]
  ];
  rows.forEach((r, i) => {
    const y = y0 + i * 202;
    card(c, 72, y, 936, 176, { r: 28 });
    iconTile(c, r[0], 108, y + 42, 92, r[3]);
    tx(c, r[1], 236, y + 66, { size: 40, fam: SERIF, w: 700, color: C.ink });
    const lines = wrap(c, r[2], 650, { size: 31, w: 500 });
    lines.forEach((l, j) => tx(c, l, 236, y + 122 + j * 44, { size: 31, color: C.sub }));
  });
  quoteCard(c, "理解贵，生成贵；只有验证，相对便宜。", 1130, 116);
  footer(c);
}

function drawDaily(c) {
  background(c);
  header(c, 4);
  const y0 = titleBlock(c, "02 日常", "DAILY LIFE", "快乐，往往很具体", 4);
  const items = [
    ["noodle", "01", "一碗面", "热汤、碳水和熟悉的味道，能把一天重新稳住。", C.red],
    ["coffee", "02", "一杯咖啡", "不只是提神仪式，也是给自己留一段清醒时间。", C.blue],
    ["route", "03", "一段路", "身体移动起来，脑子才更容易从问题里退出来。", C.gold]
  ];
  items.forEach((d, i) => {
    const x = 72 + i * 312;
    card(c, x, y0, 288, 552, { r: 30 });
    iconTile(c, d[0], x + 34, y0 + 42, 92, d[4]);
    tx(c, d[1], x + 34, y0 + 190, { size: 24, fam: MONO, color: d[4], w: 700 });
    tx(c, d[2], x + 34, y0 + 252, { size: 42, fam: SERIF, w: 700, color: C.ink });
    line(c, x + 34, y0 + 292, x + 254, y0 + 292, C.line, 2);
    const lines = wrap(c, d[3], 220, { size: 30, w: 500 });
    lines.forEach((l, j) => tx(c, l, x + 34, y0 + 350 + j * 48, { size: 30, color: C.sub }));
  });
  quoteCard(c, "日常不是将就，是生活里的确定感。", 1038, 116);
  footer(c);
}

function drawMemory(c) {
  background(c);
  header(c, 5);
  const y0 = titleBlock(c, "03 记忆", "MEMORY", "老歌不是怀旧", 5);
  const items = [
    ["music", "旋律", "一段旋律，能把时间轻轻调回某个下午。"],
    ["map", "记忆", "记住的不只是歌，还有当时的天气、街道。"],
    ["eye", "自我", "怀念的未必是过去，而是小时候的自己。"]
  ];
  const railX = 126;
  line(c, railX, y0 + 82, railX, y0 + 510, C.line, 4);
  items.forEach((d, i) => {
    const y = y0 + i * 200;
    dot(c, railX, y + 82, 13, C.red);
    dot(c, railX, y + 82, 5, C.card);
    card(c, 180, y, 828, 172, { r: 28 });
    iconTile(c, d[0], 216, y + 40, 88, i === 1 ? C.blue : C.red);
    tx(c, d[1], 336, y + 68, { size: 40, fam: SERIF, w: 700, color: C.ink });
    const lines = wrap(c, d[2], 610, { size: 31, w: 500 });
    lines.forEach((l, j) => tx(c, l, 336, y + 120 + j * 44, { size: 31, color: C.sub }));
  });
  quoteCard(c, "乡愁是时间的，不是地理的。", 1130, 116);
  footer(c);
}

function drawWalking(c) {
  background(c);
  header(c, 6);
  const y0 = titleBlock(c, "04 行走", "WALKING", "用脚步确认世界", 6);
  card(c, 72, y0, 936, 560, { r: 32 });
  const x = 150;
  line(c, x, y0 + 105, x, y0 + 455, "rgba(217,58,34,0.35)", 4);
  const stops = [
    ["01", "离开屏幕", "从连续的问题里退出来，让注意力回到街景和身体。"],
    ["02", "观察细节", "行人、地形、店铺、光线，都是新的输入。"],
    ["03", "重新判断", "走慢一点，才看得见被速度掩盖的结构。"]
  ];
  stops.forEach((d, i) => {
    const y = y0 + 82 + i * 188;
    fillRR(c, x - 22, y - 22, 44, 44, 50, C.red);
    tx(c, d[0], x, y + 8, { size: 20, fam: MONO, color: "#FFF9F0", align: "center", w: 700 });
    tx(c, d[1], 220, y + 2, { size: 42, fam: SERIF, w: 700, color: C.ink });
    const lines = wrap(c, d[2], 690, { size: 31, w: 500 });
    lines.forEach((l, j) => tx(c, l, 220, y + 58 + j * 44, { size: 31, color: C.sub }));
  });
  quoteCard(c, "路不是目的地，是重新观察的方式。", 1030, 116);
  footer(c);
}

function drawStructure(c) {
  background(c);
  header(c, 7);
  const y0 = titleBlock(c, "05 拆解", "STRUCTURE", "把复杂事情摊开", 7);
  fillRR(c, 300, y0, 480, 86, 43, C.dark);
  tx(c, "一团乱麻的复杂问题", 540, y0 + 55, {
    size: 34,
    fam: SERIF,
    w: 700,
    color: "#F7EFE3",
    align: "center"
  });
  tx(c, "↓", 540, y0 + 132, { size: 42, color: C.red, align: "center", w: 700 });

  const cards = [
    ["01", "边界", "先确认什么能控制，什么不能。", C.red],
    ["02", "变量", "找出真正影响结果的关键因素。", C.blue],
    ["03", "验证", "用事实、数据和反馈检验判断。", C.gold]
  ];
  cards.forEach((d, i) => {
    const x = 72 + i * 312;
    card(c, x, y0 + 158, 288, 218, { r: 28 });
    tx(c, d[0], x + 30, y0 + 210, { size: 24, fam: MONO, color: d[3], w: 700 });
    tx(c, d[1], x + 30, y0 + 270, { size: 44, fam: SERIF, w: 700, color: C.ink });
    const lines = wrap(c, d[2], 228, { size: 29, w: 500 });
    lines.forEach((l, j) => tx(c, l, x + 30, y0 + 326 + j * 42, { size: 29, color: C.sub }));
  });

  tx(c, "↓", 540, y0 + 420, { size: 38, color: C.red, align: "center", w: 700 });
  card(c, 176, y0 + 448, 728, 112, { fill: "#F1E5D4", stroke: "#E3D3BE", r: 28 });
  tx(c, "先看清结构，再决定下一步。", 540, y0 + 518, {
    size: 38,
    fam: SERIF,
    w: 700,
    color: C.ink,
    align: "center"
  });
  quoteCard(c, "位置会变，能力不会随位置涨跌。", 1110, 116);
  footer(c);
}

function drawRelation(c) {
  background(c);
  header(c, 8);
  const y0 = titleBlock(c, "06 相处", "RELATION", "被理解，不被教育", 8);
  const cols = [
    {
      x: 72,
      bg: C.blue,
      title: "愿意接收",
      rows: ["不同意见", "事实反馈", "情绪先被接住"]
    },
    {
      x: 558,
      bg: C.red,
      title: "不太接受",
      rows: ["空泛的正确话", "居高临下的教育", "把建议变成新作业"]
    }
  ];
  cols.forEach((d) => {
    card(c, d.x, y0, 450, 560, { r: 30 });
    iconTile(c, d.bg === C.blue ? "check" : "cross", d.x + 34, y0 + 38, 88, d.bg);
    tx(c, d.title, d.x + 142, y0 + 96, { size: 42, fam: SERIF, w: 700, color: C.ink });
    line(c, d.x + 34, y0 + 154, d.x + 416, y0 + 154, C.line, 2);
    d.rows.forEach((r, i) => {
      const y = y0 + 220 + i * 112;
      fillRR(c, d.x + 34, y - 28, 52, 52, 50, d.bg === C.blue ? "rgba(30,79,216,0.10)" : "rgba(217,58,34,0.10)");
      drawIcon(c, d.bg === C.blue ? "check" : "cross", d.x + 60, y - 2, 28, d.bg);
      tx(c, r, d.x + 108, y + 8, { size: 33, w: 500, color: C.ink });
    });
  });
  quoteCard(c, "建议是选择，不是新作业。", 1030, 116);
  footer(c);
}

function drawClosing(c) {
  background(c, true);
  header(c, 9, true);
  emblem(c, 884, 286, 92);
  eyebrow(c, "收尾", "CLOSING", true);
  tx(c, "热情没有消失", 72, 356, { size: 92, fam: SERIF, w: 700, color: "#F7EFE3" });
  tx(c, "只是换了更安静的容器。", 72, 456, { size: 48, fam: SERIF, w: 700, color: "#E9D8C3" });

  const items = ["一碗面", "一杯咖啡", "一首老歌", "一段路", "一张地图", "一个问题"];
  items.forEach((t, i) => {
    const x = 72 + (i % 2) * 492;
    const y = 552 + Math.floor(i / 2) * 112;
    fillRR(c, x, y, 444, 82, 24, "rgba(247,239,227,0.08)");
    strokeRR(c, x, y, 444, 82, 24, "rgba(247,239,227,0.16)", 1.5);
    dot(c, x + 34, y + 41, 8, C.red);
    tx(c, t, x + 58, y + 53, { size: 34, w: 600, color: "#F7EFE3" });
  });

  card(c, 72, 928, 936, 178, {
    fill: C.red,
    stroke: C.red,
    shadow: "rgba(217,58,34,0.28)"
  });
  tx(c, "你身边的中年男人，喜欢什么？", 112, 1002, {
    size: 44,
    fam: SERIF,
    w: 700,
    color: "#FFF9F0"
  });
  tx(c, "评论区留一个具体答案，比概括更有价值。", 112, 1056, {
    size: 28,
    color: "rgba(255,249,240,0.78)"
  });
  footer(c, true);
}

PGK.scene({
  from: 0,
  to: 9,
  draw(D, t) {
    const c = D.ctx;
    const i = Math.floor(t);
    if (i === 0) drawCover(c);
    else if (i === 1) drawBoundary(c);
    else if (i === 2) drawCuriosity(c);
    else if (i === 3) drawDaily(c);
    else if (i === 4) drawMemory(c);
    else if (i === 5) drawWalking(c);
    else if (i === 6) drawStructure(c);
    else if (i === 7) drawRelation(c);
    else drawClosing(c);
  }
});
