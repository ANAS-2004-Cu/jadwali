// ثلاثة تصاميم تصدير جديدة: تحريري، نيون بنفسجي، ملصق الحرم.
// كل واحد بيرجع SVG كامل من نفس البيانات، ومفيش أي حاجة خارجية.
const AR = ["السبت","الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة"];
const EN = ["SATURDAY","SUNDAY","MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY"];
const KIND = { lecture: "محاضرة", lab: "معمل", section: "سكشن" };
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function hhmm(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${m < 10 ? "0" + m : m}`;
}
function mark(min) { return Math.floor(min / 60) < 12 ? "ص" : "م"; }
function timeRange(a, b) {
  return mark(a) === mark(b) ? `${hhmm(a)} – ${hhmm(b)} ${mark(b)}` : `${hhmm(a)} ${mark(a)} – ${hhmm(b)} ${mark(b)}`;
}
const W = 780, PAD = 30, RIGHT = W - PAD;
const COL = { name: RIGHT, time: 520, group: 390, place: 296 };

const ICON = {
  clock: (c) => `<path d="M6 1.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8Zm0 1.3v3.3l2 1.2" fill="none" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>`,
  group: (c) => `<circle cx="4.3" cy="3.4" r="1.7" fill="${c}"/><path d="M1.1 8.9c0-1.9 1.4-3 3.2-3s3.2 1.1 3.2 3Z" fill="${c}"/><circle cx="8.3" cy="3.9" r="1.3" fill="${c}" opacity=".65"/><path d="M7 6.9c1.7 0 3.2.9 3.2 2.6H7.6c0-1-.2-1.9-.6-2.6Z" fill="${c}" opacity=".65"/>`,
  pin: (c) => `<path d="M6 1.2c-2 0-3.6 1.6-3.6 3.6 0 2.6 3.6 6.2 3.6 6.2s3.6-3.6 3.6-6.2c0-2-1.6-3.6-3.6-3.6Zm0 4.9a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Z" fill="${c}"/>`
};
function icon(kind, x, y, color) {
  return `<g transform="translate(${x} ${y})">${ICON[kind](color)}</g>`;
}
function groups(blocks) {
  const by = new Map();
  (blocks || []).forEach(b => {
    if (!by.has(b.day)) by.set(b.day, []);
    by.get(b.day).push(b);
  });
  return [...by.entries()].sort((a, b) => a[0] - b[0])
    .map(([day, items]) => ({ day, items: items.slice().sort((a, b) => a.startMin - b.startMin) }))
    .filter(g => g.items.length);
}
function clip(s, n) { return s && s.length > n ? s.slice(0, n - 1) + "…" : (s || ""); }
const F = { plex: "IBM Plex Sans Arabic", alex: "Alexandria", kufi: "Noto Kufi Arabic", baloo: "Baloo Bhaijaan 2", amiri: "Amiri", mono: "IBM Plex Mono" };

// صف واحد: شيب النوع + الكود، اسم المادة، الوقت، المجموعة، المكان — من اليمين للشمال
function rowContent(b, mid, o) {
  const kind = KIND[b.kind] || KIND.lecture;
  const tag = `${kind} ${b.code}`;
  const pillW = Math.max(74, 16 + tag.length * o.pillSize * 0.56);
  const pillX = COL.name - pillW;
  let s = "";
  if (o.pillStyle === "fill") s += `<rect x="${pillX}" y="${mid - o.pillH / 2}" width="${pillW}" height="${o.pillH}" rx="${o.pillR}" fill="${o.pillFill}"/>`;
  if (o.pillStyle === "outline") s += `<rect x="${pillX}" y="${mid - o.pillH / 2}" width="${pillW}" height="${o.pillH}" rx="${o.pillR}" fill="none" stroke="${o.pillStroke}" stroke-width="1.1"/>`;
  s += `<text x="${pillX + pillW / 2}" y="${mid + o.pillSize * 0.36}" text-anchor="middle" direction="rtl" font-family="${o.fontUi}" font-size="${o.pillSize}" font-weight="700" fill="${o.pillInk}">${esc(tag)}</text>`;
  const nameX = pillX - 10;
  if (b.name) s += `<text x="${nameX}" y="${mid + o.nameSize * 0.36}" text-anchor="start" direction="rtl" font-family="${o.fontName}" font-size="${o.nameSize}" font-weight="700" fill="${o.ink}">${esc(clip(b.name, 17))}</text>`;

  const tR = COL.time + 14;
  s += icon("clock", tR - 1, mid - 5.5, o.icon);
  s += `<text x="${tR - 14}" y="${mid + o.size * 0.36}" text-anchor="start" direction="rtl" font-family="${o.fontUi}" font-size="${o.size}" fill="${o.timeInk || o.ink}">${esc(timeRange(b.startMin, b.endMin))}</text>`;
  const gR = COL.group + 14;
  s += icon("group", gR - 1, mid - 5.5, o.icon);
  s += `<text x="${gR - 14}" y="${mid + o.size * 0.36}" text-anchor="start" direction="rtl" font-family="${o.fontUi}" font-size="${o.size}" fill="${o.ink}">${esc(b.group || "")}</text>`;
  const pR = COL.place + 14;
  s += icon("pin", pR - 1, mid - 5.5, o.icon);
  s += `<text x="${pR - 14}" y="${mid + o.size * 0.36}" text-anchor="start" direction="rtl" font-family="${o.fontUi}" font-size="${o.size}" fill="${o.sub}">${esc(clip(b.place, 16))}</text>`;
  return s;
}
function titleLines(t) {
  const w = String(t || "جدول الأسبوع").trim().split(/\s+/);
  if (w.length <= 1) return [String(t || "جدول الأسبوع"), ""];
  if (String(t).length <= 16) return [String(t), ""];
  const half = Math.ceil(w.length / 2);
  return [w.slice(0, half).join(" "), w.slice(half).join(" ")];
}
// ===== ١ · تحريري =====
function renderEdit(d) {
  const gs = groups(d.blocks), l1 = "جدول المحاضرات", l2 = "الأسبوعي";
  const ROW = 34, HEAD = 30, GAP = 20;
  let y = 146; const body = [];
  const COLS = ["#B03A2E", "#16224A", "#2E6B4F", "#C08A2E"];
  gs.forEach((g, i) => {
    const c = COLS[i % COLS.length];
    const h = HEAD + g.items.length * ROW;
    body.push(`<rect x="${PAD}" y="${y + HEAD}" width="${RIGHT - PAD}" height="${h - HEAD}" fill="#FFFDF8" stroke="${c}" stroke-width="1.2"/>`);
    body.push(`<path d="M${PAD} ${y} H${RIGHT} V${y + HEAD} H${PAD + 18} L${PAD} ${y + HEAD / 2} Z" fill="${c}"/>`);
    body.push(`<text x="${RIGHT - 14}" y="${y + HEAD / 2 + 6}" text-anchor="start" direction="rtl" font-family="${F.alex}" font-size="16" font-weight="700" fill="#FBF8F1">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${PAD + 30}" y="${y + HEAD / 2 + 4}" text-anchor="start" direction="ltr" font-family="${F.plex}" font-size="10" font-weight="600" letter-spacing="1.6" fill="#FBF8F1" opacity=".92">${EN[g.day - 1]}</text>`);
    let ry = y + HEAD;
    g.items.forEach((b, j) => {
      if (j > 0) body.push(`<line x1="${PAD}" x2="${RIGHT}" y1="${ry}" y2="${ry}" stroke="${c}" stroke-opacity=".3" stroke-width="1"/>`);
      body.push(rowContent(b, ry + ROW / 2, { ink: "#16224A", sub: "#3A4468", pillStyle: "fill", pillFill: c, pillInk: "#FBF8F1", pillH: 19, pillR: 2, pillSize: 10, size: 11.5, nameSize: 13, fontUi: F.plex, fontName: F.amiri, icon: c }));
      ry += ROW;
    });
    y = ry + GAP;
  });
  const h = y + 46;
  let deco = "";
  for (let ty = 150; ty < h - 60; ty += 13) deco += `<line x1="${PAD - 16}" x2="${PAD - 16 + (ty % 26 === 0 ? 9 : 5)}" y1="${ty}" y2="${ty}" stroke="#B9AE96" stroke-width=".8"/>`;
  const seal = `<g transform="translate(${PAD + 34} 54)"><circle r="22" fill="none" stroke="#16224A" stroke-width="1.1"/>${Array.from({ length: 24 }, (_, k) => `<line x1="0" y1="-19" x2="0" y2="-16" stroke="#16224A" stroke-width=".9" transform="rotate(${k * 15})"/>`).join("")}<text y="4" text-anchor="middle" font-family="${F.plex}" font-size="8" font-weight="700" fill="#16224A">2026</text></g>`;
  const head = `<rect x="13" y="13" width="${W - 26}" height="${h - 26}" fill="none" stroke="#16224A" stroke-width="1"/>
    <rect x="19" y="19" width="${W - 38}" height="${h - 38}" fill="none" stroke="#C9C0AC" stroke-width=".6"/>
    ${seal}${deco}
    <text x="${RIGHT - 4}" y="66" text-anchor="start" direction="rtl" font-family="${F.alex}" font-size="31" font-weight="700" fill="#16224A">${esc(l1)}</text>
    ${l2 ? `<text x="${RIGHT - 4}" y="101" text-anchor="start" direction="rtl" font-family="${F.alex}" font-size="31" font-weight="700" fill="#16224A">${esc(l2)}</text>` : ""}
    <line x1="${PAD + 84}" x2="${RIGHT - 4}" y1="120" y2="120" stroke="#16224A" stroke-width="1.4"/>
    <text x="${RIGHT - 4}" y="136" text-anchor="start" direction="rtl" font-family="${F.plex}" font-size="11" fill="#3A4468">${esc(d.subtitle || "")}</text>`;
  const foot = `<line x1="${PAD}" x2="${RIGHT}" y1="${h - 34}" y2="${h - 34}" stroke="#16224A" stroke-width="1"/>
    <text x="${RIGHT}" y="${h - 20}" text-anchor="start" direction="rtl" font-family="${F.plex}" font-size="9" fill="#6B6A5E">جدولي · ${esc(d.title || "")}</text>
    <text x="${PAD}" y="${h - 20}" text-anchor="start" direction="ltr" font-family="${F.plex}" font-size="9" fill="#6B6A5E">${(d.blocks || []).length} SLOTS</text>`;
  return { w: W, h, inner: `<rect width="${W}" height="${h}" fill="#F4F0E7"/>${head}${body.join("")}${foot}` };
}
// ===== ٢ · نيون بنفسجي =====
function renderNeon(d) {
  const gs = groups(d.blocks), l1 = "جدول المحاضرات", l2 = "الأسبوعي";
  const CARD = 40, GAPR = 6, HEADH = 32, GAPD = 26;
  let y = 186; const body = []; const segs = [];
  const DAYC = ["#FF6B8A", "#38BDF8", "#34D399", "#FBBF24"];
  const pills = [];
  gs.forEach((g, i) => {
    const c = DAYC[i % DAYC.length];
    const pw = 300, px = (W - pw) / 2;
    pills.push([y + HEADH / 2, c]);
    segs.push({ pt: y, pb: y + HEADH, cb: null });
    body.push(`<rect x="${px}" y="${y}" width="${pw}" height="${HEADH}" rx="${HEADH / 2}" fill="#0B0714" stroke="${c}" stroke-width="1.5" filter="url(#glow)"/>`);
    body.push(`<text x="${W / 2}" y="${y + HEADH / 2 + 7}" text-anchor="middle" direction="rtl" font-family="${F.kufi}" font-size="17" font-weight="700" fill="${c}">${AR[g.day - 1]} · ${EN[g.day - 1]}</text>`);
    let ry = y + HEADH + 12;
    g.items.forEach((b) => {
      body.push(`<rect x="${PAD}" y="${ry}" width="${RIGHT - PAD}" height="${CARD}" rx="11" fill="rgba(255,255,255,.045)" stroke="rgba(255,255,255,.13)" stroke-width="1"/>`);
      body.push(rowContent(b, ry + CARD / 2, { ink: "#F2EEFF", sub: "#B9B0D6", timeInk: "#DCD5F2", pillStyle: "outline", pillStroke: c, pillInk: c, pillH: 20, pillR: 10, pillSize: 10, size: 11.5, nameSize: 12.5, fontUi: F.plex, fontName: F.plex, icon: c }));
      ry += CARD + GAPR;
    });
    segs[segs.length - 1].cb = ry - GAPR;
    y = ry - GAPR + GAPD;
  });
  const h = y + 26;
  let spine = "";
  segs.forEach((sg, i) => {
    spine += `<line x1="${W / 2}" x2="${W / 2}" y1="${sg.pb}" y2="${sg.cb}" stroke="#A78BFA" stroke-width="2" opacity=".55"/>`;
    const nxt = segs[i + 1];
    if (nxt) spine += `<line x1="${W / 2}" x2="${W / 2}" y1="${sg.cb}" y2="${nxt.pt}" stroke="#A78BFA" stroke-width="2" opacity=".55"/>`;
    spine += `<circle cx="${W / 2}" cy="${sg.cb + (nxt ? (nxt.pt - sg.cb) / 2 : 0)}" r="3.2" fill="#0B0714" stroke="#A78BFA" stroke-width="1.6"/>`;
  });
  let grid = "";
  for (let gy = 0; gy < h; gy += 40) grid += `<line x1="0" x2="${W}" y1="${gy}" y2="${gy}" stroke="rgba(255,255,255,.05)" stroke-width="1"/>`;
  for (let gx = 0; gx < W; gx += 40) grid += `<line x1="${gx}" x2="${gx}" y1="0" y2="${h}" stroke="rgba(255,255,255,.05)" stroke-width="1"/>`;
  const defs = `<defs>
    <linearGradient id="tg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C4B5FD"/><stop offset=".55" stop-color="#F472B6"/><stop offset="1" stop-color="#FDA4D4"/></linearGradient>
    <linearGradient id="spine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6B8A"/><stop offset=".5" stop-color="#38BDF8"/><stop offset="1" stop-color="#FBBF24"/></linearGradient>
    <radialGradient id="halo" cx=".5" cy=".2" r=".9"><stop offset="0" stop-color="#7C3AED" stop-opacity=".55"/><stop offset="1" stop-color="#0B0714" stop-opacity="0"/></radialGradient>
    <filter id="glow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
  const head = `<rect width="${W}" height="${h}" fill="#0B0714"/><rect width="${W}" height="${h}" fill="url(#halo)"/>${grid}${spine}
    <text x="${RIGHT}" y="74" text-anchor="start" direction="rtl" font-family="${F.kufi}" font-size="29" font-weight="700" fill="url(#tg)" filter="url(#glow)">${esc(l1)}</text>
    ${l2 ? `<text x="${RIGHT}" y="110" text-anchor="start" direction="rtl" font-family="${F.kufi}" font-size="29" font-weight="700" fill="url(#tg)" filter="url(#glow)">${esc(l2)}</text>` : ""}
    <rect x="${RIGHT - 300}" y="138" width="300" height="24" rx="12" fill="rgba(124,58,237,.16)" stroke="rgba(167,139,250,.55)"/>
    <text x="${RIGHT - 14}" y="154" text-anchor="start" direction="rtl" font-family="${F.plex}" font-size="11" fill="#D9D0F5">${esc(d.subtitle || "")}</text>`;
  return { w: W, h, inner: `${defs}<rect width="${W}" height="${h}" fill="#0B0714"/>${head}${body.join("")}` };
}
// ===== ٣ · ملصق الحرم =====
function renderPoster(d) {
  const gs = groups(d.blocks), l1 = "جدول المحاضرات", l2 = "الأسبوعي";
  const ROW = 36, HEADH = 30, GAP = 18;
  let y = 200; const body = [];
  gs.forEach((g, i) => {
    body.push(`<rect x="${PAD}" y="${y}" width="${RIGHT - PAD}" height="${HEADH}" fill="#111"/>`);
    body.push(`<rect x="${PAD}" y="${y}" width="6" height="${HEADH}" fill="#E23A16"/>`);
    body.push(`<text x="${RIGHT - 12}" y="${y + HEADH / 2 + 7}" text-anchor="start" direction="rtl" font-family="${F.baloo}" font-size="19" font-weight="800" fill="#FFFFFF">${AR[g.day - 1]}</text>`);
    body.push(`<text x="${PAD + 18}" y="${y + HEADH / 2 + 4}" text-anchor="start" direction="ltr" font-family="${F.plex}" font-size="11" font-weight="600" letter-spacing="2.2" fill="#FFFFFF" opacity=".85">${EN[g.day - 1]}</text>`);
    let ry = y + HEADH;
    g.items.forEach((b, j) => {
      body.push(`<line x1="${PAD}" x2="${RIGHT}" y1="${ry}" y2="${ry}" stroke="#111" stroke-width="${j === 0 ? 2 : 1.4}"/>`);
      body.push(rowContent(b, ry + ROW / 2, { ink: "#111", sub: "#111", timeInk: "#111", pillStyle: "outline", pillStroke: "#111", pillInk: "#111", pillH: 20, pillR: 3, pillSize: 10, size: 11.5, nameSize: 13, fontUi: F.plex, fontName: F.baloo, icon: "#111" }));
      ry += ROW;
    });
    body.push(`<line x1="${PAD}" x2="${RIGHT}" y1="${ry}" y2="${ry}" stroke="#111" stroke-width="2"/>`);
    y = ry + GAP;
  });
  const h = y + 52;
  const head = `<rect width="${W}" height="${h}" fill="#FFFFFF"/>
    <text x="${RIGHT}" y="80" text-anchor="start" direction="rtl" font-family="${F.baloo}" font-size="46" font-weight="800" fill="#111">${esc(l1)}</text>
    ${l2 ? `<text x="${RIGHT}" y="124" text-anchor="start" direction="rtl" font-family="${F.baloo}" font-size="46" font-weight="800" fill="#111">${esc(l2)}</text>` : ""}
    <line x1="${PAD}" x2="${RIGHT}" y1="146" y2="146" stroke="#111" stroke-width="3"/>
    <text x="${RIGHT}" y="134" text-anchor="start" direction="rtl" font-family="${F.plex}" font-size="11" fill="#111" opacity="0">${esc(d.subtitle || "")}</text>
    <text x="${PAD}" y="176" text-anchor="start" direction="ltr" font-family="${F.plex}" font-size="11" font-weight="600" letter-spacing="1.6" fill="#E23A16">${esc(d.issued || "")}</text>
    <text x="${RIGHT}" y="176" text-anchor="start" direction="rtl" font-family="${F.plex}" font-size="12" fill="#111">${esc(d.subtitle || "")}</text>`;
  const foot = `<text x="${RIGHT}" y="${h - 18}" text-anchor="start" direction="rtl" font-family="${F.plex}" font-size="9.5" fill="#111">جدولي · ${esc(d.title || "")}</text>
    <text x="${PAD}" y="${h - 18}" text-anchor="start" direction="ltr" font-family="${F.plex}" font-size="9.5" fill="#111">${(d.blocks || []).length} SLOTS · ${new Set((d.blocks || []).map(b => b.code)).size} COURSES</text>`;
  return { w: W, h, inner: `${head}${body.join("")}${foot}` };
}
export function sheet3(design, d) {
  if (design === "edit") return renderEdit(d);
  if (design === "neon") return renderNeon(d);
  if (design === "poster") return renderPoster(d);
  return null;
}
export default { sheet3 };
