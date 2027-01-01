/* 流雪 —— 丙午冬月廿四 · 城南 · 文人册页八开
   1080×1440，纯 Canvas 绘制；四张实拍素材放在 assets/，由 PGK.scene 的 assets 字段预加载。 */
const ALBUM = {
  title: '流雪',
  mark: '观',
  signature: '观记',
  season: '丙午冬月',
  festival: '元旦',
  place: '城南水畔',
  dateLine: '丙午冬月廿四 · 元旦'
};
const W = 1080, H = 1440;
const SERIF = '"Noto Serif CJK SC","Songti SC","STSong",serif';
const KAI = '"AR PL UKai CN","AR PL KaitiM GB","KaiTi",serif';

const C = {
  paper: '#EDE6D5',
  paperHi: '#F6F1E3',
  paperLo: '#DED4BD',
  ink: '#1E1B16',
  ink2: '#50483A',
  ink3: '#8A806B',
  seal: '#A22E22',
  line: '#C9BBA1'
};

/* ---------- 基础 ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(c, x, y, w, h, r) {
  r = Math.min(r || 0, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function setFont(c, o) {
  c.font = `${o.w || 300} ${o.size || 36}px ${o.fam || SERIF}`;
}

function tx(c, s, x, y, o = {}) {
  c.save();
  setFont(c, o);
  let dx = x;
  if (o.ls != null && 'letterSpacing' in c) {
    c.letterSpacing = o.ls + 'px';
    if (o.align === 'center') dx += o.ls / 2;
    if (o.align === 'right') dx += o.ls;
  }
  c.textAlign = o.align || 'left';
  c.textBaseline = o.base || 'alphabetic';
  if (o.alpha != null) c.globalAlpha = o.alpha;
  c.fillStyle = o.color || C.ink;
  c.fillText(s, dx, y);
  c.restore();
}

function vtx(c, s, x, top, o = {}) {
  const size = o.size || 40;
  const gap = o.gap == null ? size * 0.3 : o.gap;
  c.save();
  setFont(c, o);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.color || C.ink;
  if (o.alpha != null) c.globalAlpha = o.alpha;
  let y = top + size / 2;
  for (const ch of s) {
    if (ch === ' ') { y += size * 0.55; continue; }
    c.fillText(ch, x, y);
    y += size + gap;
  }
  c.restore();
  return y - gap; // 最后一个字的下沿
}

/* ---------- 纸 ---------- */
let TEX = null;
function buildTex() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');

  g.fillStyle = C.paper;
  g.fillRect(0, 0, W, H);

  let rg = g.createRadialGradient(W * 0.46, H * 0.38, 60, W * 0.46, H * 0.38, 980);
  rg.addColorStop(0, 'rgba(252,248,238,0.60)');
  rg.addColorStop(1, 'rgba(252,248,238,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);

  // 四边旧色
  const edge = (grad) => { g.fillStyle = grad; g.fillRect(0, 0, W, H); };
  let lg = g.createLinearGradient(0, 0, 0, 130);
  lg.addColorStop(0, 'rgba(96,78,50,0.16)'); lg.addColorStop(1, 'rgba(96,78,50,0)');
  edge(lg);
  lg = g.createLinearGradient(0, H, 0, H - 130);
  lg.addColorStop(0, 'rgba(96,78,50,0.16)'); lg.addColorStop(1, 'rgba(96,78,50,0)');
  edge(lg);
  lg = g.createLinearGradient(0, 0, 110, 0);
  lg.addColorStop(0, 'rgba(96,78,50,0.12)'); lg.addColorStop(1, 'rgba(96,78,50,0)');
  edge(lg);
  lg = g.createLinearGradient(W, 0, W - 110, 0);
  lg.addColorStop(0, 'rgba(96,78,50,0.12)'); lg.addColorStop(1, 'rgba(96,78,50,0)');
  edge(lg);

  // 纸屑、斑驳
  const R = mulberry32(20270101);
  for (let i = 0; i < 30000; i++) {
    const x = R() * W, y = R() * H;
    const light = R() < 0.5;
    const a = 0.018 + R() * 0.05;
    g.fillStyle = light ? `rgba(255,252,242,${a})` : `rgba(98,78,46,${a})`;
    const s = 0.5 + R() * 1.3;
    g.fillRect(x, y, s, s);
  }
  // 细纤维
  for (let i = 0; i < 320; i++) {
    const x = R() * W, y = R() * H, len = 12 + R() * 46, ang = R() * Math.PI;
    g.strokeStyle = `rgba(112,88,54,${0.025 + R() * 0.04})`;
    g.lineWidth = 0.5 + R() * 0.6;
    g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len + (R() - 0.5) * 5);
    g.stroke();
  }
  // 淡墨云晕
  const rg2 = g.createRadialGradient(W * 0.2, H * 0.78, 10, W * 0.2, H * 0.78, 420);
  rg2.addColorStop(0, 'rgba(80,62,36,0.035)');
  rg2.addColorStop(1, 'rgba(80,62,36,0)');
  g.fillStyle = rg2; g.fillRect(0, 0, W, H);

  TEX = cv;
}

function paper(c) {
  if (!TEX) buildTex();
  c.drawImage(TEX, 0, 0);
}

/* ---------- 照片 ---------- */
function coverRect(img, aspect, fx = 0.5, fy = 0.5) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  let sw, sh;
  if (iw / ih > aspect) { sh = ih; sw = ih * aspect; }
  else { sw = iw; sh = iw / aspect; }
  return { sx: (iw - sw) * fx, sy: (ih - sh) * fy, sw, sh };
}

function cropBox(img, x0, y0, x1, y1) {
  // 以 2200 宽为基准的像素框 -> 返回当前图源坐标
  const k = img.naturalWidth / 2200;
  return { sx: x0 * k, sy: y0 * k, sw: (x1 - x0) * k, sh: (y1 - y0) * k };
}

function drawPhoto(c, img, src, dx, dy, dw, dh, o = {}) {
  const m = o.mount == null ? 0 : o.mount;
  const r = o.r || 0;
  if (m >= 0) {
    c.save();
    c.shadowColor = o.shadowColor || 'rgba(50,35,18,0.26)';
    c.shadowBlur = o.blur == null ? 26 : o.blur;
    c.shadowOffsetY = o.offY == null ? 12 : o.offY;
    c.fillStyle = o.mountColor || C.paperHi;
    rr(c, dx - m, dy - m, dw + 2 * m, dh + 2 * m, r);
    c.fill();
    c.restore();
  }
  c.save();
  rr(c, dx, dy, dw, dh, r);
  c.clip();
  c.drawImage(img, src.sx, src.sy, src.sw, src.sh, dx, dy, dw, dh);
  c.restore();
  if (o.line !== false) {
    c.save();
    c.strokeStyle = o.lineColor || 'rgba(96,78,50,0.42)';
    c.lineWidth = o.lineW || 1.1;
    rr(c, dx - m - 0.6, dy - m - 0.6, dw + 2 * m + 1.2, dh + 2 * m + 1.2, r);
    c.stroke();
    c.restore();
  }
}

function circlePhoto(c, img, src, cx, cy, r, o = {}) {
  const ring = o.ring == null ? 14 : o.ring;
  c.save();
  c.shadowColor = o.shadowColor || 'rgba(50,35,18,0.30)';
  c.shadowBlur = o.blur == null ? 36 : o.blur;
  c.shadowOffsetY = o.offY == null ? 14 : o.offY;
  c.fillStyle = C.paperHi;
  c.beginPath(); c.arc(cx, cy, r + ring, 0, Math.PI * 2); c.fill();
  c.restore();

  c.save();
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  c.drawImage(img, src.sx, src.sy, src.sw, src.sh, cx - r, cy - r, r * 2, r * 2);
  c.restore();

  c.save();
  c.strokeStyle = 'rgba(96,78,50,0.55)'; c.lineWidth = 1.6;
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(96,78,50,0.30)'; c.lineWidth = 0.9;
  c.beginPath(); c.arc(cx, cy, r + ring, 0, Math.PI * 2); c.stroke();
  c.restore();
}

/* ---------- 印 ---------- */
function seal(c, x, y, s, text, o = {}) {
  const style = o.style || 'white';
  c.save();
  c.translate(x + s / 2, y + s / 2);
  c.rotate((o.rot == null ? -1.2 : o.rot) * Math.PI / 180);
  c.translate(-s / 2, -s / 2);

  const R = mulberry32(Math.floor(x * 3 + y * 5 + s * 7));
  if (style === 'white') {
    c.fillStyle = o.color || C.seal;
    rr(c, 0, 0, s, s, s * 0.08); c.fill();
    // 印泥不匀
    c.save(); rr(c, 0, 0, s, s, s * 0.08); c.clip();
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(237,230,213,${0.06 + R() * 0.20})`;
      c.beginPath(); c.arc(R() * s, R() * s, 0.4 + R() * 1.5, 0, 7); c.fill();
    }
    c.restore();
    c.fillStyle = o.textColor || C.paperHi;
  } else {
    c.strokeStyle = o.color || C.seal;
    c.lineWidth = Math.max(2, s * 0.06);
    rr(c, s * 0.04, s * 0.04, s * 0.92, s * 0.92, s * 0.08); c.stroke();
    c.fillStyle = o.color || C.seal;
  }

  const n = text.length;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (n === 1) {
    c.font = `700 ${s * 0.56}px ${SERIF}`;
    c.fillText(text, s / 2, s * 0.55);
  } else if (n === 2) {
    c.font = `700 ${s * 0.40}px ${SERIF}`;
    c.fillText(text[0], s / 2, s * 0.32);
    c.fillText(text[1], s / 2, s * 0.73);
  } else if (n === 4) {
    c.font = `700 ${s * 0.34}px ${SERIF}`;
    c.fillText(text[0], s * 0.72, s * 0.30);
    c.fillText(text[1], s * 0.72, s * 0.66);
    c.fillText(text[2], s * 0.28, s * 0.30);
    c.fillText(text[3], s * 0.28, s * 0.66);
  }
  c.restore();
}

/* ---------- 页脚 ---------- */
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八'];
function pageNo(c, i) {
  tx(c, `· ${NUM[i]} ·`, 540, 1372, { size: 22, color: C.ink3, align: 'center', ls: 6, w: 300 });
}

/* ---------- 一 封面 ---------- */
function pCover(c, imgs) {
  const cx = 352, cy = 660, r = 256;
  const cr = coverRect(imgs.splash, 1, 0.50, 0.60);
  circlePhoto(c, imgs.splash, cr, cx, cy, r, { ring: 15 });

  // 题签
  c.save();
  c.shadowColor = 'rgba(50,35,18,0.18)'; c.shadowBlur = 26; c.shadowOffsetY = 10;
  c.fillStyle = C.paperHi; c.fillRect(786, 126, 200, 1060);
  c.restore();
  c.save();
  c.strokeStyle = 'rgba(98,80,52,0.60)'; c.lineWidth = 1.4; c.strokeRect(786.5, 126.5, 199, 1059);
  c.strokeStyle = 'rgba(98,80,52,0.28)'; c.lineWidth = 0.7; c.strokeRect(794.5, 134.5, 183, 1043);
  c.restore();

  const tx0 = 886;
  vtx(c, ALBUM.title, tx0, 220, { size: 132, gap: 34, w: 300 });
  vtx(c, ALBUM.season, tx0, 604, { size: 24, gap: 10, w: 400, color: C.ink2 });
  vtx(c, ALBUM.festival, tx0, 766, { size: 24, gap: 10, w: 400, color: C.ink2 });
  vtx(c, ALBUM.place, tx0, 860, { size: 24, gap: 10, w: 400, color: C.ink2 });
  seal(c, tx0 - 43, 1022, 86, ALBUM.mark, { style: 'white' });

  // 圆下小字
  tx(c, '水为之雪', cx, 1010, { size: 31, ls: 16, align: 'center', color: C.ink2, w: 400 });
  tx(c, ALBUM.dateLine, cx, 1072, { size: 21, ls: 4, align: 'center', color: C.ink3 });

  pageNo(c, 0);
}

/* ---------- 二 序 ---------- */
function pPreface(c) {
  // 淡墨晕
  const rg = c.createRadialGradient(560, 470, 40, 560, 470, 460);
  rg.addColorStop(0, 'rgba(70,54,30,0.055)');
  rg.addColorStop(1, 'rgba(70,54,30,0)');
  c.fillStyle = rg; c.fillRect(0, 0, W, H);

  vtx(c, '今冬少雪', 652, 286, { size: 104, gap: 20, fam: KAI, w: 400 });
  vtx(c, '水替它落', 474, 286, { size: 104, gap: 20, fam: KAI, w: 400 });

  // 跋
  tx(c, '丙午冬月廿四，元旦，晨起，行至城南水畔。', 540, 950, { size: 31, align: 'center', color: C.ink2, w: 400, ls: 1 });
  tx(c, '雪没有落。水先白了几回。', 540, 1010, { size: 31, align: 'center', color: C.ink2, w: 400, ls: 1 });

  seal(c, 888, 1116, 84, ALBUM.title, { style: 'red' });

  pageNo(c, 1);
}

/* ---------- 三 水花 ---------- */
function pSplash(c, imgs) {
  const px = 72, py = 96, pw = 936, ph = 650;
  const cr = coverRect(imgs.splash, pw / ph, 0.50, 0.565);
  drawPhoto(c, imgs.splash, cr, px, py, pw, ph, { mount: 15 });

  // 画中画：水珠
  const ix = 738, iy = 556, is = 272;
  drawPhoto(c, imgs.splash, cropBox(imgs.splash, 700, 1150, 1500, 1950), ix, iy, is, is, { mount: 13, blur: 20, offY: 9 });
  tx(c, '局部 · 飞沫', ix + is / 2, iy + is + 38, { size: 21, color: C.ink3, align: 'center', ls: 4, w: 400 });

  // 题
  tx(c, '激石悬流雪满湾', 92, 936, { size: 62, w: 400, ls: 8 });
  tx(c, '韦庄《龙潭》', 1008, 932, { size: 23, color: C.ink3, align: 'right', w: 400, ls: 2 });

  // 跋
  tx(c, '石一激，水便立起半尺，白得像一树雪。', 94, 1022, { size: 36, fam: KAI, color: C.ink, w: 400, ls: 1 });
  tx(c, '不等落回水里，先在风里散了。', 94, 1088, { size: 36, fam: KAI, color: C.ink, w: 400, ls: 1 });

  seal(c, 94, 1176, 80, ALBUM.mark, { style: 'white' });

  pageNo(c, 2);
}

/* ---------- 四 寒禽 ---------- */
function pGeese(c, imgs) {
  const cx = 540, cy = 468, r = 318;
  const src = cropBox(imgs.geese, 244, 1514, 1663, 2933);
  circlePhoto(c, imgs.geese, src, cx, cy, r, { ring: 14 });

  // 画中画：鹅颈
  const ix = 760, iy = 556, is = 232;
  drawPhoto(c, imgs.geese, cropBox(imgs.geese, 623, 1998, 981, 2356), ix, iy, is, is, { mount: 13, blur: 20, offY: 9 });
  tx(c, '局部 · 寒禽', ix + is / 2, iy + is + 38, { size: 21, color: C.ink3, align: 'center', ls: 4, w: 400 });

  tx(c, '寒禽立水', 540, 878, { size: 58, align: 'center', ls: 18, w: 400 });
  tx(c, '三只白鹅，一只低头，一只立住，一只浮着。', 540, 956, { size: 33, align: 'center', fam: KAI, color: C.ink, w: 400, ls: 1 });
  tx(c, '白羽落进黑水里，比岸上的残雪还白。', 540, 1016, { size: 33, align: 'center', fam: KAI, color: C.ink, w: 400, ls: 1 });

  seal(c, 540 - 38, 1114, 76, ALBUM.title, { style: 'red' });

  pageNo(c, 3);
}

/* ---------- 五 池中一物 ---------- */
function pPool(c, imgs) {
  const px = 72, py = 108, pw = 936, ph = 520;
  drawPhoto(c, imgs.pool, coverRect(imgs.pool, pw / ph, 0.50, 0.47), px, py, pw, ph, { mount: 15 });

  // 画中画：浮筒
  const ix = 108, iy = 520, is = 240;
  drawPhoto(c, imgs.pool, cropBox(imgs.pool, 1017, 1382, 1375, 1740), ix, iy, is, is, { mount: 13, blur: 20, offY: 9 });
  tx(c, '局部 · 浮筒', ix + is / 2, iy + is + 38, { size: 21, color: C.ink3, align: 'center', ls: 4, w: 400 });

  tx(c, '池心一物', 92, 892, { size: 58, w: 400, ls: 12 });
  tx(c, '亭在左，石在右，中间浮着一物：', 94, 962, { size: 34, fam: KAI, w: 400, ls: 1 });
  tx(c, '红浮筒，上支一块青板，朝天晒太阳。', 94, 1022, { size: 34, fam: KAI, w: 400, ls: 1 });
  tx(c, '水绕着它走，像绕着一块新认的石头。', 94, 1082, { size: 34, fam: KAI, w: 400, ls: 1 });

  seal(c, 94, 1166, 78, ALBUM.mark, { style: 'white' });

  pageNo(c, 4);
}

/* ---------- 六 溪石之间 ---------- */
function pCreek(c, imgs) {
  const px = 96, py = 104, pw = 512, ph = 828;
  drawPhoto(c, imgs.creek, coverRect(imgs.creek, pw / ph, 0.46, 0.5), px, py, pw, ph, { mount: 15 });

  const ix = 664, iy = 124, is = 250;
  drawPhoto(c, imgs.creek, cropBox(imgs.creek, 1540, 2421, 1970, 2851), ix, iy, is, is, { mount: 13, blur: 20, offY: 9 });
  tx(c, '局部 · 残雪', ix + is / 2, iy + is + 38, { size: 21, color: C.ink3, align: 'center', ls: 4, w: 400 });

  vtx(c, '溪石之间', 954, 470, { size: 56, gap: 16, w: 400 });
  vtx(c, '松暗处溪细如线石头比水多', 850, 470, { size: 29, gap: 11, fam: KAI, color: C.ink, w: 400 });
  vtx(c, '两岸雪未化尽剩在枯叶边上一两寸宽', 800, 470, { size: 29, gap: 11, fam: KAI, color: C.ink, w: 400 });

  tx(c, '雪少了，反倒更像雪。', 96, 1102, { size: 46, fam: KAI, color: C.ink, w: 400, ls: 2 });
  seal(c, 96, 1150, 80, ALBUM.mark, { style: 'white' });

  pageNo(c, 5);
}

/* ---------- 七 集句 ---------- */
function pQuotes(c) {
  // 朱丝栏笺
  c.save();
  c.strokeStyle = 'rgba(150,52,36,0.42)'; c.lineWidth = 1.3;
  c.strokeRect(80, 180, 920, 1084);
  c.strokeStyle = 'rgba(150,52,36,0.26)'; c.lineWidth = 0.7;
  c.strokeRect(88, 188, 904, 1068);
  [264, 448, 632, 816].forEach((x) => {
    c.beginPath(); c.moveTo(x, 188); c.lineTo(x, 1256); c.stroke();
  });
  c.restore();

  // 右首列：题
  vtx(c, ALBUM.title + '集句', 908, 238, { size: 44, gap: 14, w: 400 });
  vtx(c, ALBUM.season, 908, 520, { size: 24, gap: 10, color: C.ink2, w: 400 });
  seal(c, 870, 702, 76, ALBUM.mark, { style: 'white' });

  const cols = [
    { t: '飘飖兮若流风之回雪', src: '曹植《洛神赋》', x: 724 },
    { t: '芳春照流雪', src: '王融《咏池上梨花诗》', x: 540 },
    { t: '激石悬流雪满湾', src: '韦庄《龙潭》', x: 356 },
    { t: '回风舞流雪', src: '张元干《奉和希道新句兼简祖颖漕使》', x: 172 }
  ];
  cols.forEach((col) => {
    vtx(c, col.t, col.x, 238, { size: 44, gap: 14, w: 400 });
    vtx(c, col.src, col.x, 842, { size: 19, gap: 5, color: C.ink3, w: 400 });
  });

  pageNo(c, 6);
}

/* ---------- 八 落款 ---------- */
function pColophon(c) {
  vtx(c, '雪不必年年有', 768, 232, { size: 90, gap: 18, fam: KAI, w: 400 });
  vtx(c, '水年年这般流', 610, 414, { size: 90, gap: 18, fam: KAI, w: 400 });

  vtx(c, ALBUM.season + '廿四　' + ALBUM.festival + '　' + ALBUM.signature, 448, 300, { size: 26, gap: 12, color: C.ink2, w: 400 });

  seal(c, 404, 900, 82, ALBUM.mark, { style: 'white' });
  seal(c, 404, 1000, 82, ALBUM.title, { style: 'red' });

  tx(c, ALBUM.title + ' · 八开', 96, 1330, { size: 21, color: C.ink3, ls: 6, w: 400 });

  pageNo(c, 7);
}

/* ---------- 出口 ---------- */
PGK.scene({
  from: 0,
  to: 8,
  assets: {
    splash: 'assets/splash.jpg',
    geese: 'assets/geese.jpg',
    pool: 'assets/pool.jpg',
    creek: 'assets/creek.jpg'
  },
  draw(D, t) {
    const i = Math.max(0, Math.min(7, Math.floor(t + 1e-6)));
    const c = D.ctx;
    paper(c);
    const fns = [
      (ctx) => pCover(ctx, D.assets),
      (ctx) => pPreface(ctx, D.assets),
      (ctx) => pSplash(ctx, D.assets),
      (ctx) => pGeese(ctx, D.assets),
      (ctx) => pPool(ctx, D.assets),
      (ctx) => pCreek(ctx, D.assets),
      (ctx) => pQuotes(ctx, D.assets),
      (ctx) => pColophon(ctx, D.assets)
    ];
    fns[i](c);
  }
});
