// محرك تصدير جدولي واحد لسبعتاشر تصميم.
// كل تصميم = عائلة شكلية (رأس يوم + حاوية صف) + لوحة ألوان + خطوط عربية حقيقية.
// الهيكل ثابت: اليوم | المادة | الوقت | المجموعة | المكان — من اليمين للشمال.
const AR = ["السبت","الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة"];
const EN = ["SATURDAY","SUNDAY","MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY"];

function kindLabel(k) {
  const s = String(k == null ? "" : k);
  if (s === "ت" || s.includes("سكشن") || s === "section") return "سكشن";
  if (s === "ع" || s === "م" || s.includes("معمل") || s === "lab") return "معمل";
  return "محاضرة";
}
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function hhmm(min) { const h = Math.floor(min / 60), m = min % 60; return `${h % 12 === 0 ? 12 : h % 12}:${m < 10 ? "0" + m : m}`; }
function mark(min) { return Math.floor(min / 60) < 12 ? "ص" : "م"; }
function timeRange(a, b) { return mark(a) === mark(b) ? `${hhmm(a)} – ${hhmm(b)} ${mark(b)}` : `${hhmm(a)} ${mark(a)} – ${hhmm(b)} ${mark(b)}`; }

// لون المادة: ثابت حسب الكود، مش حسب ترتيب الصف
function hash(s) { let h = 5381; const t = String(s || ""); for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h; }
function courseColor(code, accents) { return accents[hash(code) % accents.length]; }

function groups(blocks) {
  const by = new Map();
  (blocks || []).forEach(b => { if (!by.has(b.day)) by.set(b.day, []); by.get(b.day).push(b); });
  return [...by.entries()].sort((a, b) => a[0] - b[0])
    .map(([day, items]) => ({ day, items: items.slice().sort((a, b) => a.startMin - b.startMin) }))
    .filter(g => g.items.length);
}

const F = { plex: "IBM Plex Sans Arabic", alex: "Alexandria", kufi: "Noto Kufi Arabic", baloo: "Baloo Bhaijaan 2", amiri: "Amiri", ruqaa: "Aref Ruqaa", mono: "IBM Plex Mono", handjet: "Handjet" };

// ===== التخطيط: عمودي/أفقي بنفس الأعمدة ونفس الترتيب =====
function layout(landscape) {
  const W = landscape ? 1180 : 780;
  const PAD = landscape ? 36 : 30;
  const RIGHT = W - PAD;
  return {
    W, PAD, RIGHT, landscape,
    col: {
      name: RIGHT,
      time: Math.round(W * (landscape ? 0.655 : 0.667)),
      group: Math.round(W * (landscape ? 0.485 : 0.5)),
      place: Math.round(W * (landscape ? 0.35 : 0.379))
    }
  };
}
// عرض تقديري للنص العربي
function tw(s, size) { return String(s || "").length * size * 0.54; }
// المكان: ما يتقصّش أبدًا — يلتف سطرين لو محتاج
function placeLines(place, size, avail) {
  const p = String(place == null ? "" : place).trim();
  if (!p) return [""];
  if (tw(p, size) <= avail) return [p];
  const words = p.split(/\s+/);
  if (words.length === 1) return [p];
  let best = [p], bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
    const d = Math.abs(tw(a, size) - tw(b, size));
    if (d < bestDiff) { bestDiff = d; best = [a, b]; }
  }
  return best;
}

const ICON = {
  clock: c => `<path d="M6 1.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8Zm0 1.3v3.3l2 1.2" fill="none" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>`,
  group: c => `<circle cx="4.3" cy="3.4" r="1.7" fill="${c}"/><path d="M1.1 8.9c0-1.9 1.4-3 3.2-3s3.2 1.1 3.2 3Z" fill="${c}"/><circle cx="8.3" cy="3.9" r="1.3" fill="${c}" opacity=".6"/><path d="M7 6.9c1.7 0 3.2.9 3.2 2.6H7.6c0-1-.2-1.9-.6-2.6Z" fill="${c}" opacity=".6"/>`,
  pin: c => `<path d="M6 1.2c-2 0-3.6 1.6-3.6 3.6 0 2.6 3.6 6.2 3.6 6.2s3.6-3.6 3.6-6.2c0-2-1.6-3.6-3.6-3.6Zm0 4.9a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Z" fill="${c}"/>`
};
function icon(kind, x, y, color) { return `<g transform="translate(${x} ${y})">${ICON[kind](color)}</g>`; }

// ===== صف البيانات: شيب النوع+الكود، الوقت، المجموعة، المكان (كامل بدون قص) =====
function rowData(b, mid, t, lay, o) {
  const acc = (t.cmap && t.cmap.get(b.code)) || courseColor(b.code, t.accents);
  const kind = kindLabel(b.kind);
  const tag = `${kind} ${b.code}`;
  const pillSize = o.pillSize || 10;
  const pillW = Math.max(72, 18 + tw(tag, pillSize));
  const pillX = lay.col.name - pillW;
  const pillH = o.pillH || 19;
  let s = "";
  if (o.pill === "fill") s += `<rect x="${pillX}" y="${mid - pillH / 2}" width="${pillW}" height="${pillH}" rx="${o.pillR || 2}" fill="${acc}"/>`;
  if (o.pill === "outline") s += `<rect x="${pillX}" y="${mid - pillH / 2}" width="${pillW}" height="${pillH}" rx="${o.pillR || 2}" fill="${o.pillBg || "none"}" stroke="${acc}" stroke-width="1.2"/>`;
  if (o.pill === "bar") s += `<rect x="${lay.col.name - 4}" y="${mid - pillH / 2}" width="4" height="${pillH}" fill="${acc}"/>`;
  const pillInk = o.pill === "fill" ? t.onAccent : (o.pillInk || acc);
  s += `<text x="${pillX + pillW / 2}" y="${mid + pillSize * 0.36}" text-anchor="middle" direction="rtl" font-family="${o.fontUi}" font-size="${pillSize}" font-weight="700" fill="${pillInk}">${esc(tag)}</text>`;

  const size = o.size || 11.5;
  const tR = lay.col.time + 14;
  s += icon("clock", tR - 1, mid - 5.5, o.icon || t.sub);
  s += `<text x="${tR - 14}" y="${mid + size * 0.36}" text-anchor="start" direction="rtl" font-family="${o.fontUi}" font-size="${size}" fill="${o.ink || t.ink}">${esc(timeRange(b.startMin, b.endMin))}</text>`;
  const gR = lay.col.group + 14;
  s += icon("group", gR - 1, mid - 5.5, o.icon || t.sub);
  s += `<text x="${gR - 14}" y="${mid + size * 0.36}" text-anchor="start" direction="rtl" font-family="${o.fontUi}" font-size="${size}" fill="${o.ink || t.ink}">${esc(b.group || "")}</text>`;

  // المكان: كامل، سطر أو سطرين، ومش بيتقص
  const pR = lay.col.place + 14;
  const avail = lay.col.place - lay.PAD - 16;
  const lines = placeLines(b.place, size, avail);
  s += icon("pin", pR - 1, mid - 5.5, o.icon || t.sub);
  lines.forEach((ln, i) => {
    const y = lines.length === 1 ? mid + size * 0.36 : mid + (i === 0 ? -1 : size + 4);
    s += `<text x="${pR - 14}" y="${y}" text-anchor="start" direction="rtl" font-family="${o.fontUi}" font-size="${size}" fill="${o.sub || t.sub}">${esc(ln)}</text>`;
  });
  return { svg: s, color: acc, tall: lines.length > 1 };
}
function rowHeight(b, lay, base) {
  const avail = lay.col.place - lay.PAD - 16;
  return placeLines(b.place, 11.5, avail).length > 1 ? base + 12 : base;
}
// رأس الصفحة: مساحة محفوظة للعنوان، ومفيش حاجة بعدها بتلمسه
function titleBlock(t, lay, o) {
  const size = o.size || 30, lh = o.lh || size * 1.24;
  const lines = o.lines || ["جدول المحاضرات", "الأسبوعي"];
  const top = o.top || 58;
  let s = "";
  lines.forEach((ln, i) => {
    if (!ln) return;
    s += `<text x="${lay.RIGHT - (o.dx || 0)}" y="${top + i * lh}" text-anchor="start" direction="rtl" font-family="${o.font}" font-size="${size}" font-weight="${o.weight || 700}" fill="${o.fill}"${o.extra || ""}>${esc(ln)}</text>`;
  });
  return { svg: s, bottom: top + (lines.filter(Boolean).length - 1) * lh + size * 0.42 };
}
function footerLine(t, lay, o) {
  return `<text x="${lay.RIGHT}" y="${o.y}" text-anchor="start" direction="rtl" font-family="${o.font || F.plex}" font-size="9.5" fill="${o.fill}">جدولي · ${esc(o.title || "")}</text>
    <text x="${lay.PAD}" y="${o.y}" text-anchor="start" direction="ltr" font-family="${o.mono || F.mono}" font-size="9.5" fill="${o.fill}">${o.count} SLOTS · ${o.courses} COURSES</text>`;
}
// ===== عائلة ١ · ريبون (تحريري) =====
function fRibbon(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, HEAD = 30, GAP = 20;
  let y = 150; const body = [];
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 31, top: 60, lh: 40 });
  y = Math.max(y, tb.bottom + 46);
  body.push(tb.svg);
  body.push(`<line x1="${lay.PAD + 84}" x2="${lay.RIGHT - 4}" y1="${y - 34}" y2="${y - 34}" stroke="${t.ink}" stroke-width="1.4"/>`);
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<rect x="${lay.PAD}" y="${y + HEAD}" width="${lay.RIGHT - lay.PAD}" height="${g.items.reduce((a, b) => a + rowHeight(b, lay, ROW), 0)}" fill="${t.rowFill}" stroke="${dc}" stroke-width="1.2"/>`);
    body.push(`<path d="M${lay.PAD} ${y} H${lay.RIGHT} V${y + HEAD} H${lay.PAD + 18} L${lay.PAD} ${y + HEAD / 2} Z" fill="${dc}"/>`);
    body.push(`<text x="${lay.RIGHT - 14}" y="${y + HEAD / 2 + 6}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="16" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD + 30}" y="${y + HEAD / 2 + 4}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="10" font-weight="600" letter-spacing="1.6" fill="${t.headerInk}" opacity=".92">${EN[g.day - 1]}</text>`);
    let ry = y + HEAD;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      if (j > 0) body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${dc}" stroke-opacity=".3" stroke-width="1"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "fill", pillSize: 10, pillH: 19, pillR: 2, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 46;
  let deco = "";
  for (let ty = 150; ty < h - 60; ty += 13) deco += `<line x1="${lay.PAD - 16}" x2="${lay.PAD - 16 + (ty % 26 === 0 ? 9 : 5)}" y1="${ty}" y2="${ty}" stroke="${t.deco}" stroke-width=".8"/>`;
  const seal = `<g transform="translate(${lay.PAD + 34} 54)"><circle r="22" fill="none" stroke="${t.ink}" stroke-width="1.1"/>${Array.from({ length: 24 }, (_, k) => `<line x1="0" y1="-19" x2="0" y2="-16" stroke="${t.ink}" stroke-width=".9" transform="rotate(${k * 15})"/>`).join("")}<text y="4" text-anchor="middle" font-family="${F.mono}" font-size="8" font-weight="700" fill="${t.ink}">2026</text></g>`;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>
    <rect x="13" y="13" width="${lay.W - 26}" height="${h - 26}" fill="none" stroke="${t.ink}" stroke-width="1"/>
    <rect x="19" y="19" width="${lay.W - 38}" height="${h - 38}" fill="none" stroke="${t.deco}" stroke-width=".6"/>${seal}${deco}${body.join("")}
    <line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${h - 34}" y2="${h - 34}" stroke="${t.ink}" stroke-width="1"/>
    ${footerLine(t, lay, { y: h - 20, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ٢ · توهّج (نيون) =====
function fGlow(t, d, lay) {
  const gs = groups(d.blocks); const CARD = 40, GAPR = 6, HEADH = 32, GAPD = 26;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: "url(#tg)", size: 29, top: 70, lh: 38, extra: ` filter="url(#glow)"` });
  let y = Math.max(214, tb.bottom + 74); const body = [tb.svg];
  const RAILX = lay.PAD * 0.5; const segs = [];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    const pw = Math.min(320, lay.W * 0.42), px = (lay.W - pw) / 2;
    segs.push({ pt: y, pb: y + HEADH, cb: null, c: dc });
    body.push(`<rect x="${px}" y="${y}" width="${pw}" height="${HEADH}" rx="${HEADH / 2}" fill="${t.rowFill}" stroke="${dc}" stroke-width="1.5" filter="url(#glow)"/>`);
    body.push(`<text x="${lay.W / 2}" y="${y + HEADH / 2 + 7}" text-anchor="middle" direction="rtl" font-family="${t.fontTitle}" font-size="17" font-weight="700" fill="${dc}">${AR[g.day - 1]} · ${EN[g.day - 1]}</text>`);
    let ry = y + HEADH + 12;
    g.items.forEach(b => {
      const rh = rowHeight(b, lay, CARD);
      body.push(`<rect x="${lay.PAD}" y="${ry}" width="${lay.RIGHT - lay.PAD}" height="${rh}" rx="11" fill="${t.rowFill}" stroke="${t.rule}" stroke-width="1"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 20, pillR: 10, size: 11.5, fontUi: F.plex }).svg);
      ry += rh + GAPR;
    });
    segs[segs.length - 1].cb = ry - GAPR;
    y = ry - GAPR + GAPD;
  });
  const h = y + 26;
  let rail = "";
  segs.forEach((sg, i) => {
    rail += `<line x1="${RAILX}" x2="${RAILX}" y1="${sg.pb}" y2="${sg.cb}" stroke="${sg.c}" stroke-width="2" opacity=".6"/>`;
    const nxt = segs[i + 1];
    if (nxt) rail += `<line x1="${RAILX}" x2="${RAILX}" y1="${sg.cb}" y2="${nxt.pt}" stroke="${sg.c}" stroke-width="2" opacity=".6"/>`;
    rail += `<circle cx="${RAILX}" cy="${sg.cb + (nxt ? (nxt.pt - sg.cb) / 2 : 0)}" r="3.2" fill="${t.bg}" stroke="${sg.c}" stroke-width="1.6"/>`;
  });
  let grid = "";
  for (let gy = 0; gy < h; gy += 40) grid += `<line x1="0" x2="${lay.W}" y1="${gy}" y2="${gy}" stroke="${t.rule}" stroke-width="1" opacity=".5"/>`;
  for (let gx = 0; gx < lay.W; gx += 40) grid += `<line x1="${gx}" x2="${gx}" y1="0" y2="${h}" stroke="${t.rule}" stroke-width="1" opacity=".5"/>`;
  const defs = `<defs>
    <linearGradient id="tg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.accents[0]}"/><stop offset=".55" stop-color="${t.accents[1]}"/><stop offset="1" stop-color="${t.accents[2]}"/></linearGradient>
    <radialGradient id="halo" cx=".5" cy=".2" r=".9"><stop offset="0" stop-color="${t.accentSoft}" stop-opacity=".55"/><stop offset="1" stop-color="${t.bg}" stop-opacity="0"/></radialGradient>
    <filter id="glow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
  return { w: lay.W, h, inner: `${defs}<rect width="${lay.W}" height="${h}" fill="${t.bg}"/><rect width="${lay.W}" height="${h}" fill="url(#halo)"/>${grid}${rail}${body.join("")}` };
}
// ===== عائلة ٣ · ملصق (poster) =====
function fPoster(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 36, HEADH = 30, GAP = 18;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 44, top: 74, lh: 50 });
  let y = Math.max(218, tb.bottom + 40); const body = [tb.svg];
  body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${y - 50}" y2="${y - 50}" stroke="${t.ink}" stroke-width="3"/>`);
  body.push(`<text x="${lay.PAD}" y="${y - 26}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="11" font-weight="600" letter-spacing="1.6" fill="${t.mark}">${esc(d.issued || "")}</text>`);
  gs.forEach((g, i) => {
    body.push(`<rect x="${lay.PAD}" y="${y}" width="${lay.RIGHT - lay.PAD}" height="${HEADH}" fill="${t.headerBg}"/>`);
    body.push(`<rect x="${lay.PAD}" y="${y}" width="6" height="${HEADH}" fill="${t.mark}"/>`);
    body.push(`<text x="${lay.RIGHT - 12}" y="${y + HEADH / 2 + 7}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="19" font-weight="800" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD + 18}" y="${y + HEADH / 2 + 4}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="11" font-weight="600" letter-spacing="2.2" fill="${t.headerInk}" opacity=".85">${EN[g.day - 1]}</text>`);
    let ry = y + HEADH;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${t.ink}" stroke-width="${j === 0 ? 2 : 1.4}"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 20, pillR: 3, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${t.ink}" stroke-width="2"/>`);
    y = ry + GAP;
  });
  const h = y + 52;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 18, fill: t.ink, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ٤ · لسان (tab) =====
function fTab(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, GAP = 22;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 27, top: 56, lh: 36 });
  let y = Math.max(160, tb.bottom + 48); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    const w = 118, hh = 26;
    body.push(`<path d="M${lay.RIGHT - w} ${y} H${lay.RIGHT} V${y + hh} H${lay.RIGHT - w + 8} Q${lay.RIGHT - w} ${y + hh} ${lay.RIGHT - w} ${y + hh - 8} Z" fill="${dc}"/>`);
    body.push(`<text x="${lay.RIGHT - w / 2}" y="${y + hh / 2 + 6}" text-anchor="middle" direction="rtl" font-family="${t.fontTitle}" font-size="15" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT - w - 10}" y1="${y + hh}" y2="${y + hh}" stroke="${dc}" stroke-width="1.6"/>`);
    let ry = y + hh + 4;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      if (j > 0) body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${t.rule}" stroke-width="1" stroke-dasharray="3 4"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 18, pillR: 9, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 44;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 18, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ٥ · ملف (folder) =====
function fFolder(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, HEADH = 34, GAP = 16;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 28, top: 58, lh: 36 });
  let y = Math.max(168, tb.bottom + 46); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    const tw2 = 150;
    body.push(`<path d="M${lay.RIGHT - tw2} ${y + 8} h${tw2 - 14} a8 8 0 0 1 8 8 v${HEADH - 8} h${-tw2} v${-(HEADH - 8)} a8 8 0 0 1 8 -8 Z" fill="${dc}"/>`);
    body.push(`<text x="${lay.RIGHT - 14}" y="${y + 8 + (HEADH - 8) / 2 + 6}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="15" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD}" y="${y + HEADH + 6}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9" letter-spacing="1.4" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    let ry = y + HEADH + 12;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      body.push(`<rect x="${lay.PAD}" y="${ry}" width="${lay.RIGHT - lay.PAD}" height="${rh}" fill="${t.rowFill}" stroke="${t.rule}" stroke-width="1"/>`);
      body.push(`<rect x="${lay.PAD}" y="${ry}" width="4" height="${rh}" fill="${(t.cmap && t.cmap.get(b.code)) || courseColor(b.code, t.accents)}"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "bar", pillSize: 10, pillH: 18, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 44;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 18, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ٦ · طباشير (chalk) =====
function fChalk(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 36, GAP = 24;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 30, top: 62, lh: 42 });
  let y = Math.max(178, tb.bottom + 52); const body = [tb.svg];
  body.push(`<path d="M${lay.PAD + 40} ${y - 34} q ${(lay.RIGHT - lay.PAD) / 2} -6 ${lay.RIGHT - lay.PAD - 40} 0" fill="none" stroke="${t.mark}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`);
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<circle cx="${lay.RIGHT - 12}" cy="${y + 12}" r="4" fill="${dc}"/>`);
    body.push(`<text x="${lay.RIGHT - 26}" y="${y + 19}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="20" font-weight="700" fill="${t.ink}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD}" y="${y + 17}" text-anchor="start" direction="ltr" font-family="${F.handjet}" font-size="15" letter-spacing="2" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    let ry = y + 34;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${t.rule}" stroke-width="1" stroke-dasharray="1 6" stroke-linecap="round"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 19, pillR: 4, size: 12, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 40;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/><rect x="10" y="10" width="${lay.W - 20}" height="${h - 20}" fill="none" stroke="${t.rule}" stroke-width="6"/>${body.join("")}` };
}
// ===== عائلة ٧ · فسيفساء (mosaic) =====
function fMosaic(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 36, GAP = 10;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 28, top: 58, lh: 36 });
  let y = Math.max(170, tb.bottom + 46); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<rect x="${lay.RIGHT - 58}" y="${y}" width="58" height="58" rx="6" fill="${dc}"/>`);
    body.push(`<text x="${lay.RIGHT - 29}" y="${y + 30}" text-anchor="middle" direction="rtl" font-family="${t.fontTitle}" font-size="16" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.RIGHT - 29}" y="${y + 46}" text-anchor="middle" direction="ltr" font-family="${F.mono}" font-size="8" letter-spacing="1" fill="${t.headerInk}" opacity=".9">${EN[g.day - 1].slice(0, 3)}</text>`);
    let ry = y + 4;
    g.items.forEach(b => {
      const rh = rowHeight(b, lay, ROW);
      body.push(`<rect x="${lay.PAD}" y="${ry}" width="${lay.RIGHT - 72}" height="${rh - 4}" rx="5" fill="${t.rowFill}" stroke="${t.rule}" stroke-width="1"/>`);
      body.push(rowData(b, ry + (rh - 4) / 2, t, lay, { pill: "fill", pillSize: 10, pillH: 18, pillR: 4, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = Math.max(ry, y + 62) + GAP;
  });
  const h = y + 34;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ٨ · مسطرة (ruled) =====
function fRuled(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 30, GAP = 20;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 27, top: 56, lh: 34 });
  let y = Math.max(160, tb.bottom + 44); const body = [tb.svg];
  let line = "";
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<text x="${lay.PAD + 6}" y="${y + 16}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="10" letter-spacing="1.2" fill="${dc}">${EN[g.day - 1]}</text>`);
    body.push(`<text x="${lay.RIGHT}" y="${y + 17}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="17" font-weight="700" fill="${t.ink}">${AR[g.day - 1]}</text>`);
    let ry = y + 26;
    g.items.forEach(b => {
      const rh = rowHeight(b, lay, ROW);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "bar", pillSize: 10, pillH: 18, size: 11.5, fontUi: F.plex }).svg);
      body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry + rh}" y2="${ry + rh}" stroke="${t.rule}" stroke-width="1"/>`);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  const margin = `<line x1="${lay.PAD - 12}" x2="${lay.PAD - 12}" y1="40" y2="${h - 30}" stroke="${t.mark}" stroke-width="1.2" opacity=".7"/>`;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${margin}${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ٩ · تذكرة (ticket) =====
function fTicket(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 36, HEADH = 30, GAP = 14;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 26, top: 54, lh: 34 });
  let y = Math.max(164, tb.bottom + 44); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<path d="M${lay.PAD} ${y} H${lay.RIGHT} V${y + HEADH} H${lay.PAD} Z" fill="${t.headerBg}" stroke="${dc}" stroke-width="1.2"/>`);
    for (let sx = lay.PAD + 10; sx < lay.RIGHT - 10; sx += 12) body.push(`<circle cx="${sx}" cy="${y + HEADH}" r="2.4" fill="${t.bg}"/>`);
    body.push(`<text x="${lay.RIGHT - 12}" y="${y + HEADH / 2 + 6}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="16" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD + 14}" y="${y + HEADH / 2 + 4}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="10" letter-spacing="1.8" fill="${t.headerInk}" opacity=".9">${EN[g.day - 1]}</text>`);
    let ry = y + HEADH + 2;
    g.items.forEach(b => {
      const rh = rowHeight(b, lay, ROW);
      body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry + rh}" y2="${ry + rh}" stroke="${t.rule}" stroke-width="1" stroke-dasharray="2 5"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 19, pillR: 2, size: 11.5, fontUi: F.mono }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ١٠ · سكة (rail) =====
function fRail(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, GAP = 18;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 28, top: 58, lh: 38 });
  let y = Math.max(168, tb.bottom + 46); const body = [tb.svg];
  const RX = lay.RIGHT - 4; const nodes = [];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    nodes.push([y + 14, dc]);
    body.push(`<text x="${lay.RIGHT - 26}" y="${y + 20}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="17" font-weight="700" fill="${t.ink}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD + 4}" y="${y + 18}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9.5" letter-spacing="1.6" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    let ry = y + 28;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      if (j > 0) body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT - 24}" y1="${ry}" y2="${ry}" stroke="${t.rule}" stroke-width="1"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "fill", pillSize: 10, pillH: 18, pillR: 3, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  let rail = "";
  nodes.forEach(([ny, c], i) => {
    const next = nodes[i + 1] ? nodes[i + 1][0] - 10 : h - 40;
    rail += `<line x1="${RX}" x2="${RX}" y1="${ny}" y2="${next}" stroke="${c}" stroke-width="1.6" opacity=".7"/>`;
    rail += `<circle cx="${RX}" cy="${ny}" r="4" fill="${c}"/>`;
  });
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${rail}${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ١١ · مخطط (blueprint) =====
function fBlueprint(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, HEADH = 26, GAP = 18;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 26, top: 56, lh: 34 });
  let y = Math.max(166, tb.bottom + 44); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${y + HEADH}" y2="${y + HEADH}" stroke="${dc}" stroke-width="1.4"/>`);
    body.push(`<text x="${lay.RIGHT}" y="${y + 18}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="16" font-weight="700" fill="${dc}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD}" y="${y + 17}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9" letter-spacing="2" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    let ry = y + HEADH + 2;
    g.items.forEach(b => {
      const rh = rowHeight(b, lay, ROW);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 18, pillR: 0, size: 11.5, fontUi: F.mono }).svg);
      body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry + rh}" y2="${ry + rh}" stroke="${t.rule}" stroke-width="1" stroke-dasharray="6 4"/>`);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  let grid = "";
  for (let gx = 0; gx < lay.W; gx += 24) grid += `<line x1="${gx}" x2="${gx}" y1="0" y2="${h}" stroke="${t.rule}" stroke-width=".5" opacity=".55"/>`;
  for (let gy = 0; gy < h; gy += 24) grid += `<line x1="0" x2="${lay.W}" y1="${gy}" y2="${gy}" stroke="${t.rule}" stroke-width=".5" opacity=".55"/>`;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${grid}<rect x="10" y="10" width="${lay.W - 20}" height="${h - 20}" fill="none" stroke="${t.ink}" stroke-width="1"/>${body.join("")}` };
}
// ===== عائلة ١٢ · مربعات (grid) =====
function fGrid(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, GAP = 16;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 27, top: 56, lh: 36 });
  let y = Math.max(166, tb.bottom + 44); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<rect x="${lay.RIGHT - 26}" y="${y + 2}" width="18" height="18" fill="none" stroke="${dc}" stroke-width="1.6"/>`);
    body.push(`<text x="${lay.RIGHT - 40}" y="${y + 17}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="17" font-weight="700" fill="${t.ink}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD}" y="${y + 16}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9" letter-spacing="1.6" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    let ry = y + 26;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      body.push(`<rect x="${lay.PAD}" y="${ry}" width="${lay.RIGHT - lay.PAD}" height="${rh}" fill="${t.rowFill}" stroke="${t.rule}" stroke-width="1"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "fill", pillSize: 10, pillH: 18, pillR: 0, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  let grid = "";
  for (let gx = lay.PAD; gx < lay.RIGHT; gx += 18) grid += `<line x1="${gx}" x2="${gx}" y1="40" y2="${h - 30}" stroke="${t.rule}" stroke-width=".4" opacity=".5"/>`;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${grid}${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ١٣ · فهرس (catalog) =====
function fCatalog(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, GAP = 14;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 28, top: 58, lh: 38 });
  let y = Math.max(168, tb.bottom + 46); const body = [tb.svg]; let n = 0;
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<text x="${lay.PAD}" y="${y + 22}" text-anchor="start" direction="ltr" font-family="${t.fontTitle}" font-size="26" font-weight="800" fill="${dc}">${String(i + 1).padStart(2, "0")}</text>`);
    body.push(`<text x="${lay.RIGHT}" y="${y + 20}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="18" font-weight="700" fill="${t.ink}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD + 46}" y="${y + 18}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9" letter-spacing="1.4" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${y + 28}" y2="${y + 28}" stroke="${t.ink}" stroke-width="1"/>`);
    let ry = y + 30;
    g.items.forEach(b => {
      const rh = rowHeight(b, lay, ROW); n++;
      body.push(`<text x="${lay.PAD}" y="${ry + rh / 2 + 3}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9" fill="${t.sub}">${String(n).padStart(2, "0")}</text>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 18, pillR: 9, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ١٤ · لافتة (signpost) =====
function fSignpost(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, HEADH = 30, GAP = 16;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 27, top: 56, lh: 36 });
  let y = Math.max(166, tb.bottom + 44); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    const w = 210, x0 = lay.RIGHT - w;
    body.push(`<path d="M${x0} ${y} H${lay.RIGHT} V${y + HEADH} H${x0} L${x0 - 16} ${y + HEADH / 2} Z" fill="${dc}"/>`);
    body.push(`<text x="${lay.RIGHT - 14}" y="${y + HEADH / 2 + 6}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="16" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${x0 + 10}" y="${y + HEADH / 2 + 4}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9.5" letter-spacing="1.6" fill="${t.headerInk}" opacity=".9">${EN[g.day - 1]}</text>`);
    let ry = y + HEADH;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      if (j % 2 === 0) body.push(`<rect x="${lay.PAD}" y="${ry}" width="${lay.RIGHT - lay.PAD}" height="${rh}" fill="${t.rowFill}"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 18, pillR: 3, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ١٥ · مجلة (magazine) =====
function fMagazine(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 38, GAP = 20;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 34, top: 64, lh: 44 });
  let y = Math.max(184, tb.bottom + 50); const body = [tb.svg];
  body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${y - 22}" y2="${y - 22}" stroke="${t.ink}" stroke-width="2"/>`);
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<text x="${lay.RIGHT}" y="${y + 20}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="22" font-weight="800" fill="${dc}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD}" y="${y + 18}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="10" letter-spacing="2.4" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    let ry = y + 28;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      if (j === 0) body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${t.ink}" stroke-width="1.6"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "bar", pillSize: 11, pillH: 20, size: 12, fontUi: F.plex }).svg);
      ry += rh;
      body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${t.rule}" stroke-width="1"/>`);
    });
    y = ry + GAP;
  });
  const h = y + 34;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ١٦ · لوحة نتائج (scoreboard) =====
function fScoreboard(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 36, HEADH = 30, GAP = 14;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 28, top: 58, lh: 36 });
  let y = Math.max(168, tb.bottom + 46); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    body.push(`<rect x="${lay.PAD}" y="${y}" width="${lay.RIGHT - lay.PAD}" height="${HEADH}" fill="${t.headerBg}"/>`);
    body.push(`<text x="${lay.RIGHT - 14}" y="${y + HEADH / 2 + 7}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="17" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD + 14}" y="${y + HEADH / 2 + 4}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="10" letter-spacing="1.8" fill="${t.headerInk}">${EN[g.day - 1]}</text>`);
    body.push(`<rect x="${lay.PAD}" y="${y}" width="5" height="${HEADH}" fill="${dc}"/>`);
    let ry = y + HEADH;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      if (j % 2 === 0) body.push(`<rect x="${lay.PAD}" y="${ry}" width="${lay.RIGHT - lay.PAD}" height="${rh}" fill="${t.rowFill}"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "fill", pillSize: 10, pillH: 18, pillR: 2, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}
// ===== عائلة ١٧ · تمبر (stamp) =====
function fStamp(t, d, lay) {
  const gs = groups(d.blocks); const ROW = 34, GAP = 20;
  const tb = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 28, top: 58, lh: 38 });
  let y = Math.max(170, tb.bottom + 48); const body = [tb.svg];
  gs.forEach((g, i) => {
    const dc = t.dayColors[i % t.dayColors.length];
    const w = 132;
    body.push(`<rect x="${lay.RIGHT - w}" y="${y}" width="${w}" height="24" fill="none" stroke="${dc}" stroke-width="1.6"/>`);
    body.push(`<rect x="${lay.RIGHT - w + 3}" y="${y + 3}" width="${w - 6}" height="18" fill="none" stroke="${dc}" stroke-width=".6"/>`);
    body.push(`<text x="${lay.RIGHT - w / 2}" y="${y + 17}" text-anchor="middle" direction="rtl" font-family="${t.fontTitle}" font-size="14" font-weight="700" fill="${dc}">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${lay.PAD}" y="${y + 17}" text-anchor="start" direction="ltr" font-family="${F.mono}" font-size="9" letter-spacing="1.6" fill="${t.sub}">${EN[g.day - 1]}</text>`);
    let ry = y + 28;
    g.items.forEach((b, j) => {
      const rh = rowHeight(b, lay, ROW);
      if (j > 0) body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${ry}" y2="${ry}" stroke="${t.rule}" stroke-width="1"/>`);
      body.push(rowData(b, ry + rh / 2, t, lay, { pill: "outline", pillSize: 10, pillH: 18, pillR: 3, size: 11.5, fontUi: F.plex }).svg);
      ry += rh;
    });
    y = ry + GAP;
  });
  const h = y + 34;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/><rect x="12" y="12" width="${lay.W - 24}" height="${h - 24}" fill="none" stroke="${t.deco}" stroke-width=".8"/>${body.join("")}${footerLine(t, lay, { y: h - 14, fill: t.sub, title: d.title, count: (d.blocks || []).length, courses: new Set((d.blocks || []).map(b => b.code)).size })}` };
}

// ===== السجل: ١٧ تصميم =====
const DARK = "#0B0F0D";
const THEMES = {
  night:      { fam: fRail,       name: "سهرة",       bg: "#0B0F0D", ink: "#F2F5F3", sub: "#93A29B", rule: "#1D2723", rowFill: "#141C18", headerBg: "#141C18", headerInk: "#F2F5F3", onAccent: "#0B0F0D", mark: "#7C8F6B", deco: "#1D2723", fontTitle: F.alex, accents: ["#7BD3A8", "#7FB3FF", "#FFD166", "#FF9E9E", "#C4B5FD", "#8FE3E0"], dayColors: ["#7BD3A8", "#7FB3FF", "#FFD166", "#FF9E9E"] },
  day:        { fam: fRuled,      name: "صباح",       bg: "#FBF7ED", ink: "#17231F", sub: "#5C665F", rule: "#DCD5C4", rowFill: "#FBF7ED", headerBg: "#F1EBDF", headerInk: "#17231F", onAccent: "#FFFFFF", mark: "#C9A227", deco: "#E2DCCB", fontTitle: F.alex, accents: ["#2E6B4F", "#1F4E8C", "#8A4B1F", "#7A2E4E", "#4B5A2E", "#2E5F6B"], dayColors: ["#2E6B4F", "#1F4E8C", "#8A4B1F", "#7A2E4E"] },
  outline:    { fam: fBlueprint,  name: "مخطّط",      bg: "#0E1A2B", ink: "#EAF1FA", sub: "#93A6BF", rule: "#22344C", rowFill: "#132238", headerBg: "#4C9AFF", headerInk: "#0E1A2B", onAccent: "#0E1A2B", mark: "#4C9AFF", deco: "#22344C", fontTitle: F.kufi, accents: ["#7FB3FF", "#2ED3A6", "#FFB020", "#FF8A8A", "#C4B5FD", "#67E8F9"], dayColors: ["#7FB3FF", "#2ED3A6", "#FFB020", "#FF8A8A"] },
  edit:       { fam: fRibbon,     name: "تحريري",     bg: "#F6F1E7", ink: "#16224A", sub: "#3A4468", rule: "#D9D2C2", rowFill: "#FFFDF8", headerBg: "#B03A2E", headerInk: "#FBF8F1", onAccent: "#FBF8F1", mark: "#B03A2E", deco: "#C9C0AC", fontTitle: F.alex, accents: ["#B03A2E", "#16224A", "#2E6B4F", "#8A6A1F", "#6B2E52", "#0E7C8A"], dayColors: ["#B03A2E", "#16224A", "#2E6B4F", "#C08A2E"] },
  neon:       { fam: fGlow,       name: "نيون",       bg: "#0B0714", ink: "#F2EEFF", sub: "#B9B0D6", rule: "rgba(255,255,255,.13)", rowFill: "rgba(255,255,255,.045)", headerBg: "#0B0714", headerInk: "#F2EEFF", onAccent: "#0B0714", mark: "#A78BFA", deco: "#1B1030", accentSoft: "#7C3AED", fontTitle: F.kufi, accents: ["#FF6B8A", "#38BDF8", "#34D399", "#FBBF24", "#C4B5FD", "#F472B6"], dayColors: ["#FF6B8A", "#38BDF8", "#34D399", "#FBBF24"] },
  warm:       { fam: fFolder,     name: "كرافت",      bg: "#F2E7D5", ink: "#3A2C1E", sub: "#7A6650", rule: "#D8C7AC", rowFill: "#FBF4E8", headerBg: "#C08A4A", headerInk: "#FFFDF8", onAccent: "#FFFDF8", mark: "#8A5A2B", deco: "#D8C7AC", fontTitle: F.alex, accents: ["#8A5A2B", "#2F5D50", "#7A3B2E", "#3F4A6B", "#6B5B1F", "#5A3E6B"], dayColors: ["#8A5A2B", "#2F5D50", "#7A3B2E", "#3F4A6B"] },
  lab:        { fam: fGrid,       name: "مختبر",      bg: "#F7FAFB", ink: "#12303A", sub: "#5A7681", rule: "#CFE0E6", rowFill: "#FFFFFF", headerBg: "#0E6E7A", headerInk: "#FFFFFF", onAccent: "#FFFFFF", mark: "#0E6E7A", deco: "#CFE0E6", fontTitle: F.plex, accents: ["#0E6E7A", "#1F4E8C", "#8A4B1F", "#7A2E4E", "#4B5A2E", "#6B3FA0"], dayColors: ["#0E6E7A", "#1F4E8C", "#8A4B1F", "#7A2E4E"] },
  poster:     { fam: fPoster,     name: "ملصق الحرم", bg: "#FFFFFF", ink: "#111111", sub: "#3A3A3A", rule: "#DDDDDD", rowFill: "#FFFFFF", headerBg: "#111111", headerInk: "#FFFFFF", onAccent: "#FFFFFF", mark: "#E23A16", deco: "#DDDDDD", fontTitle: F.baloo, accents: ["#111111", "#E23A16", "#1F4E8C", "#2E6B4F", "#7A2E4E", "#8A6A1F"], dayColors: ["#111111", "#111111", "#111111", "#111111"] },
  index:      { fam: fCatalog,    name: "فهرس",       bg: "#FCFBF7", ink: "#1B1B1B", sub: "#6A6A6A", rule: "#E3E1D8", rowFill: "#FFFFFF", headerBg: "#1B1B1B", headerInk: "#FFFFFF", onAccent: "#FFFFFF", mark: "#1B1B1B", deco: "#E3E1D8", fontTitle: F.alex, accents: ["#1F4E8C", "#B03A2E", "#2E6B4F", "#8A6A1F", "#6B2E52", "#0E6E7A"], dayColors: ["#1F4E8C", "#B03A2E", "#2E6B4F", "#8A6A1F"] },
  station:    { fam: fSignpost,   name: "محطة",       bg: "#F4F6F8", ink: "#14202B", sub: "#5C6B78", rule: "#DCE3E9", rowFill: "#EAEFF3", headerBg: "#14202B", headerInk: "#FFFFFF", onAccent: "#FFFFFF", mark: "#D98324", deco: "#DCE3E9", fontTitle: F.kufi, accents: ["#14202B", "#D98324", "#1F4E8C", "#2E6B4F", "#7A2E4E", "#0E6E7A"], dayColors: ["#14202B", "#1F4E8C", "#2E6B4F", "#7A2E4E"] },
  mag:        { fam: fMagazine,   name: "مجلة",       bg: "#FFFDF9", ink: "#12100E", sub: "#6B6660", rule: "#E0DAD0", rowFill: "#FFFDF9", headerBg: "#12100E", headerInk: "#FFFDF9", onAccent: "#FFFDF9", mark: "#C0402B", deco: "#E0DAD0", fontTitle: F.alex, accents: ["#C0402B", "#12100E", "#1F4E8C", "#2E6B4F", "#8A6A1F", "#6B2E52"], dayColors: ["#C0402B", "#1F4E8C", "#2E6B4F", "#8A6A1F"] },
  score:      { fam: fScoreboard, name: "ملعب",       bg: "#F2F2EC", ink: "#101010", sub: "#5A5A52", rule: "#D5D5CC", rowFill: "#EAEAE2", headerBg: "#0B7A3B", headerInk: "#FFFFFF", onAccent: "#FFFFFF", mark: "#FF5A1F", deco: "#D5D5CC", fontTitle: F.alex, accents: ["#0B7A3B", "#FF5A1F", "#1F4E8C", "#B03A2E", "#8A6A1F", "#6B2E52"], dayColors: ["#0B7A3B", "#FF5A1F", "#1F4E8C", "#B03A2E"] },
  skleaf:     { fam: fStamp,      name: "تمبر",       bg: "#FBF7F1", ink: "#2E2422", sub: "#6E5E58", rule: "#E7DCD1", rowFill: "#FBF7F1", headerBg: "#7C8F6B", headerInk: "#FBF7F1", onAccent: "#FBF7F1", mark: "#4F5F42", deco: "#C9B7A6", fontTitle: F.amiri, accents: ["#4F5F42", "#8A5A2B", "#7A2E4E", "#1F4E8C", "#6B5B1F", "#5A3E6B"], dayColors: ["#4F5F42", "#8A5A2B", "#7A2E4E", "#1F4E8C"] },
  skscrap:    { fam: fTab,        name: "قصاصة",      bg: "#F3ECFF", ink: "#2A2238", sub: "#6B5A8A", rule: "#CBB8EE", rowFill: "#FFFFFF", headerBg: "#FFE58F", headerInk: "#4B2E83", onAccent: "#2A2238", mark: "#7C5CFF", deco: "#CBB8EE", fontTitle: F.baloo, accents: ["#7C5CFF", "#FF8FA3", "#3AAE8C", "#E0913A", "#5A6BD6", "#B85C9E"], dayColors: ["#7C5CFF", "#FF8FA3", "#3AAE8C", "#E0913A"] },
  skschool:   { fam: fChalk,      name: "سبورة",      bg: "#1B2B26", ink: "#F4F7F2", sub: "#A9BDB2", rule: "#33463E", rowFill: "none", headerBg: "#1B2B26", headerInk: "#F4F7F2", onAccent: "#1B2B26", mark: "#D8E6A8", deco: "#33463E", fontTitle: F.ruqaa, accents: ["#D8E6A8", "#9FD6E8", "#F5C7A9", "#E8B4D0", "#C9E4A6", "#B7C7F0"], dayColors: ["#D8E6A8", "#9FD6E8", "#F5C7A9", "#E8B4D0"] },
  skpop:      { fam: fMosaic,     name: "فسيفساء",    bg: "#FFF8F2", ink: "#1E1A2E", sub: "#6A6480", rule: "#E6DCEF", rowFill: "#FFFFFF", headerBg: "#FF5C8A", headerInk: "#FFFFFF", onAccent: "#1E1A2E", mark: "#3AAE8C", deco: "#E6DCEF", fontTitle: F.baloo, accents: ["#FF5C8A", "#3AAE8C", "#F4A11A", "#6A5BE2", "#E0432F", "#1FA2C4"], dayColors: ["#FF5C8A", "#3AAE8C", "#F4A11A", "#6A5BE2"] },
  skholo:     { fam: fTicket,     name: "تذكرة",      bg: "#F7F9FC", ink: "#16233A", sub: "#61708A", rule: "#D6DEEA", rowFill: "#FFFFFF", headerBg: "#16233A", headerInk: "#FFFFFF", onAccent: "#FFFFFF", mark: "#4C9AFF", deco: "#D6DEEA", fontTitle: F.kufi, accents: ["#16233A", "#4C9AFF", "#2ED3A6", "#E0913A", "#B85C9E", "#6A5BE2"], dayColors: ["#16233A", "#4C9AFF", "#2ED3A6", "#E0913A"] }
};

// ===== عائلة ١٨ · الجدول العادي (نهاري/ليلي) =====
function fPlain(t, d, lay) {
  const gs = groups(d.blocks);
  const X = { name: Math.round(lay.W * 0.86), time: Math.round(lay.W * 0.655), group: Math.round(lay.W * 0.465), place: Math.round(lay.W * 0.38) };
  const ROW = 34, BAND = 38, S = 12.5;
  const body = [];
  const title = titleBlock(t, lay, { font: t.fontTitle, fill: t.ink, size: 17, weight: 600, top: 40, lh: 24, lines: ["جدول المحاضرات"] });
  let y = title.bottom + 22;
  const HY = y + 12;
  const lab = (x, txt) => `<text x="${x}" y="${HY}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="11" font-weight="500" fill="${t.sub}">${txt}</text>`;
  body.push(title.svg);
  body.push(lab(lay.RIGHT - 14, "اليوم"));
  body.push(lab(X.name, "المادة"));
  body.push(lab(X.time, "الوقت"));
  body.push(lab(X.group, "المجموعة"));
  body.push(lab(X.place, "المكان"));
  y = HY + 12;
  body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${y}" y2="${y}" stroke="${t.hair}" stroke-width="1"/>`);
  y += 8;
  gs.forEach(g => {
    body.push(`<rect x="${lay.PAD}" y="${y}" width="${lay.RIGHT - lay.PAD}" height="${BAND}" fill="${t.band}"/>`);
    body.push(`<text x="${lay.RIGHT - 14}" y="${y + BAND / 2 + 6}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="15" font-weight="700" fill="${t.ink}">${AR[g.day - 1]}</text>`);
    y += BAND;
    g.items.forEach(b => {
      const rh = rowHeight(b, lay, ROW);
      const acc = (t.cmap && t.cmap.get(b.code)) || courseColor(b.code, t.accents);
      const mid = y + rh / 2;
      body.push(`<rect x="${lay.PAD}" y="${mid - 11}" width="4" height="22" rx="2" fill="${acc}"/>`);
      const codeW = 14 + String(b.code || "").length * S * 0.66;
      body.push(`<text x="${X.name}" y="${mid + S * 0.36}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" font-weight="700" fill="${acc}">${esc(b.code)}</text>`);
      body.push(`<text x="${X.name - codeW}" y="${mid + S * 0.36}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" font-weight="400" fill="${t.ink}">${kindLabel(b.kind)}</text>`);
      body.push(`<text x="${X.time}" y="${mid + S * 0.36}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.ink}">${esc("\u2066" + timeRange(b.startMin, b.endMin).replace(/ – /g, " - ") + "\u2069")}</text>`);
      body.push(`<text x="${X.group}" y="${mid + S * 0.36}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.ink}">${esc(b.group || "")}</text>`);
      const avail = X.place - lay.PAD - 18;
      const lines = placeLines(b.place, S, avail);
      lines.forEach((ln, i) => {
        const ty = lines.length === 1 ? mid + S * 0.36 : mid + (i === 0 ? -1 : S + 4);
        body.push(`<text x="${X.place}" y="${ty}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.sub}">${esc(ln)}</text>`);
      });
      y += rh;
      body.push(`<line x1="${lay.PAD}" x2="${lay.RIGHT}" y1="${y}" y2="${y}" stroke="${t.hair}" stroke-width="1"/>`);
    });
    y += 6;
  });
  const h = y + 18;
  return { w: lay.W, h, inner: `<rect width="${lay.W}" height="${h}" fill="${t.bg}"/>${body.join("")}` };
}
const PLAIN_LIGHT = { fam: fPlain, name: "الجدول", bg: "#F7F3EA", ink: "#17231F", sub: "#6B6A5E", hair: "#DCD6C6", band: "#EFE9DB", fontTitle: F.plex, fontUi: F.plex, accents: ["#2E7D5B", "#A2691F", "#5B5BD6", "#2F6FC4", "#6B6B2E", "#8A3E6B"], dayColors: ["#2E7D5B", "#A2691F", "#5B5BD6", "#2F6FC4"] };
const PLAIN_DARK = { fam: fPlain, name: "ليلي", bg: "#0E1613", ink: "#F2F5F3", sub: "#93A29B", hair: "rgba(255,255,255,.13)", band: "#16211C", fontTitle: F.plex, fontUi: F.plex, accents: ["#7BD3A8", "#E0A45E", "#B9A8FF", "#7FB3FF", "#C9D86B", "#F09AC0"], dayColors: ["#7BD3A8", "#E0A45E", "#B9A8FF", "#7FB3FF"] };
THEMES.plain = PLAIN_LIGHT;
THEMES.plainDark = PLAIN_DARK;

// ===== التصدير الأفقي: الجدول بيدور — الأيام أعمدة والمواعيد تحت بعضها =====
function rotatedSheet(t, d, plain) {
  const gs = groups(d.blocks);
  const W = 1180, PAD = 34, RIGHT = W - PAD;
  const n = Math.max(gs.length, 1);
  const GAP = 12;
  const avail = RIGHT - PAD - GAP * (n - 1);
  let need = 0;
  gs.forEach(g => g.items.forEach(b => {
    const w = Math.max(tw(timeRange(b.startMin, b.endMin), 11), tw(b.place || "", 11), tw(`${kindLabel(b.kind)} ${b.code}`, 10.5)) + 34;
    need = Math.max(need, w);
  }));
  const colW = Math.max(Math.min(need, 230), Math.floor(avail / n));
  const HEAD = 44, CARDGAP = 10;
  const title = titleBlock(t, { W, PAD, RIGHT }, { font: t.fontTitle, fill: t.ink, size: 20, weight: 700, top: 42, lh: 28, lines: ["جدول المحاضرات"] });
  const top = title.bottom + 20;
  const body = [title.svg];
  const S = 11, P = 12;
  let maxBottom = top;
  gs.forEach((g, i) => {
    const x0 = RIGHT - (i + 1) * colW - i * GAP;   // من اليمين للشمال
    const dc = t.dayColors[i % t.dayColors.length];
    // رأس اليوم
    if (plain) {
      body.push(`<rect x="${x0}" y="${top}" width="${colW}" height="${HEAD}" fill="${t.band}"/>`);
      body.push(`<text x="${x0 + colW - P}" y="${top + HEAD / 2 + 6}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="15" font-weight="700" fill="${t.ink}">${AR[g.day - 1]}</text>`);
    } else {
      body.push(`<rect x="${x0}" y="${top}" width="${colW}" height="${HEAD}" rx="${t.headerRadius || 4}" fill="${dc}"/>`);
      body.push(`<text x="${x0 + colW - P}" y="${top + HEAD / 2 + 6}" text-anchor="start" direction="rtl" font-family="${t.fontTitle}" font-size="15" font-weight="700" fill="${t.headerInk}">${AR[g.day - 1]}</text>`);
    }
    let y = top + HEAD + (plain ? 0 : 10);
    g.items.forEach(b => {
      const acc = (t.cmap && t.cmap.get(b.code)) || courseColor(b.code, t.accents);
      const inner = colW - P * 2 - 8;
      const lines = placeLines(b.place, S, inner);
      const cardH = 26 + 16 + 16 + lines.length * 15 + 10;
      if (plain) {
        body.push(`<rect x="${x0}" y="${y + 6}" width="4" height="${cardH - 12}" rx="2" fill="${acc}"/>`);
        body.push(`<text x="${x0 + colW - P - 8}" y="${y + 20}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="10.5" font-weight="700" fill="${acc}">${esc(b.code)}</text>`);
        body.push(`<text x="${x0 + colW - P - 8 - (14 + String(b.code || "").length * 10.5 * 0.66)}" y="${y + 20}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="10.5" font-weight="400" fill="${t.ink}">${kindLabel(b.kind)}</text>`);
        body.push(`<text x="${x0 + colW - P - 8}" y="${y + 37}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.ink}">${esc("\u2066" + timeRange(b.startMin, b.endMin).replace(/ – /g, " - ") + "\u2069")}</text>`);
        body.push(`<text x="${x0 + colW - P - 8}" y="${y + 53}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.ink}">${esc("مجموعة " + (b.group || ""))}</text>`);
        lines.forEach((ln, k) => body.push(`<text x="${x0 + colW - P - 8}" y="${y + 69 + k * 15}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.sub}">${esc(ln)}</text>`));
        y += cardH;
        body.push(`<line x1="${x0}" x2="${x0 + colW}" y1="${y}" y2="${y}" stroke="${t.hair}" stroke-width="1"/>`);
      } else {
        body.push(`<rect x="${x0}" y="${y}" width="${colW}" height="${cardH}" rx="${t.cardRadius || 6}" fill="${t.rowFill}" stroke="${t.rule}" stroke-width="1"/>`);
        const tag = `${kindLabel(b.kind)} ${b.code}`;
        const pw = Math.min(colW - P * 2, Math.max(64, 16 + tw(tag, 10)));
        const px = x0 + colW - P - pw;
        if (t.pillStyle === "fill") body.push(`<rect x="${px}" y="${y + 10}" width="${pw}" height="18" rx="${t.pillR || 3}" fill="${acc}"/>`);
        else body.push(`<rect x="${px}" y="${y + 10}" width="${pw}" height="18" rx="${t.pillR || 3}" fill="none" stroke="${acc}" stroke-width="1.1"/>`);
        body.push(`<text x="${px + pw / 2}" y="${y + 23}" text-anchor="middle" direction="rtl" font-family="${t.fontUi}" font-size="10" font-weight="700" fill="${t.pillStyle === "fill" ? t.onAccent : acc}">${esc(tag)}</text>`);
        body.push(`<text x="${x0 + colW - P}" y="${y + 45}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.ink}">${esc("\u2066" + timeRange(b.startMin, b.endMin) + "\u2069")}</text>`);
        body.push(`<text x="${x0 + colW - P}" y="${y + 61}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.ink}">${esc("مجموعة " + (b.group || ""))}</text>`);
        lines.forEach((ln, k) => body.push(`<text x="${x0 + colW - P}" y="${y + 77 + k * 15}" text-anchor="start" direction="rtl" font-family="${t.fontUi}" font-size="${S}" fill="${t.sub}">${esc(ln)}</text>`));
        y += cardH + CARDGAP;
      }
    });
    maxBottom = Math.max(maxBottom, y);
  });
  const h = maxBottom + 26;
  return { w: W, h, inner: `<rect width="${W}" height="${h}" fill="${t.bg}"/>${body.join("")}` };
}

export function themeName(id) { return THEMES[id] ? THEMES[id].name : id; }
export function themeIds() { const ids = Object.keys(THEMES); return ["plain","plainDark",...ids.filter(i => i !== "plain" && i !== "plainDark")]; }
export function sheet3(design, d, opts) {
  const t = THEMES[design];
  if (!t) return null;
  const lay = layout(!!(opts && opts.landscape));
  // لون ثابت لكل مادة: hash على الكود، ولو اتقابلوا في نفس الجدول بيتزحزحوا لخانة فاضية
  const codes = [...new Set((d.blocks || []).map(b => b.code))].sort();
  const used = new Set(); const cmap = new Map();
  for (const c of codes) {
    let i = hash(c) % t.accents.length, k = 0;
    while (used.has(i) && k < t.accents.length) { i = (i + 1) % t.accents.length; k++; }
    used.add(i); cmap.set(c, t.accents[i]);
  }
  const T = Object.assign({}, t, { cmap, pillStyle: t.pill || (t.fam === fPlain ? "none" : "outline"), pillR: 3, onAccent: t.onAccent || "#FFFFFF", cardRadius: 6 });
  if (lay.landscape) return rotatedSheet(T, d, T.fam === fPlain);
  return T.fam(T, d, lay);
}
export default { sheet3 };
