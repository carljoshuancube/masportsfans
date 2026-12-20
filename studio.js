/* MA Sports Fans graphic studio: draws Instagram graphics on a canvas and exports them as JPEG with the logo. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var U = function (t) { return String(t == null ? "" : t).toUpperCase(); };
  var FD = '"Barlow Condensed","Arial Narrow",Impact,sans-serif';
  var FB = '"Barlow",Arial,sans-serif';
  var SAMPLES = ["fans", "boxpark", "roar", "netball", "rugby", "cricket", "football"];

  /* ---------- clubs (invented clubs, crests are drawn in code) ---------- */
  var CLUBS = [
    { n: "Young Warriors", s: "YWA", a: "#ffc928", b: "#0d8a4f", p: "stripes", i: "star" },
    { n: "Chipolopolo", s: "CHI", a: "#19b36b", b: "#d2691e", p: "half", i: "ball" },
    { n: "Sables", s: "SAB", a: "#ffffff", b: "#0d8a4f", p: "hoops", i: "bolt" },
    { n: "Chevrons", s: "CHV", a: "#e5262b", b: "#ffc928", p: "chevron", i: "star" },
    { n: "Queens", s: "QNS", a: "#7a3cff", b: "#ffffff", p: "cross", i: "crown" },
    { n: "Fan Zone FC", s: "FZC", a: "#14b5d6", b: "#061418", p: "half", i: "ball" },
    { n: "City Lions", s: "CLI", a: "#1b5fd1", b: "#ffffff", p: "stripes", i: "crown" },
    { n: "Bulls", s: "BUL", a: "#222222", b: "#ff9f1c", p: "hoops", i: "bolt" },
    { n: "Falls United", s: "FUN", a: "#0c9fc4", b: "#f2fbff", p: "chevron", i: "ball" },
    { n: "Visitors", s: "VIS", a: "#c0392b", b: "#f4f1ea", p: "half", i: "star" },
    { n: "Rivals", s: "RIV", a: "#2c3e50", b: "#f1c40f", p: "cross", i: "bolt" }
  ];
  var TEMPLATES = [
    { id: "score", title: "Score card", desc: "Full-time, half-time or live score with both crests and scorers.", img: "boxpark", tag: "Match" },
    { id: "goal", title: "Player goal", desc: "A goal alert with your player photo, minute and new scoreline.", img: "football", tag: "Goal" },
    { id: "sheet", title: "Team sheet", desc: "Starting XI, subs and kick-off details for your club.", img: "rugby", tag: "Line-up" },
    { id: "formation", title: "Formation", desc: "Your eleven placed on a pitch in any formation.", img: "fans", tag: "Tactics" },
    { id: "story", title: "Article story", desc: "Upload a picture, add a title and article. It saves to the site and makes an Instagram story.", img: "football", tag: "Article" },
    { id: "meme", title: "Meme", desc: "Classic top and bottom caption, or a two-panel meme.", img: "roar", tag: "Fun" }
  ];
  var FORMS = { "4-3-3": [1, 4, 3, 3], "4-4-2": [1, 4, 4, 2], "3-5-2": [1, 3, 5, 2], "4-2-3-1": [1, 4, 2, 3, 1], "5-3-2": [1, 5, 3, 2], "3-4-3": [1, 3, 4, 3], "4-1-4-1": [1, 4, 1, 4, 1] };
  var SWATCHES = ["auto", "#ffc928", "#14b5d6", "#ff4d4d", "#19b36b", "#ffffff"];

  var ST = {
    tpl: "score", ratio: "4:5", accent: "auto", logoPos: "br", home: 0, away: 9,
    photo: { a: null, b: null }, pos: { a: { x: 0.5, y: 0.5, z: 1 }, b: { x: 0.5, y: 0.5, z: 1 } }, crest: { home: null, away: null },
    f: {
      comp: "Premier Fan League", status: "FT", liveMin: "63'", hsc: 2, asc: 1, homeName: "", awayName: "",
      hScorers: "Moyo 23'\nDube 67'", aScorers: "Phiri 80'", venue: "Fan Zone Stadium", date: "Sat 12 Dec",
      player: "Tafara Moyo", number: 9, minute: "67'", assist: "Assist: Sibanda",
      opp: "Visitors", kick: "17:00", formation: "4-3-3",
      lineup: "Chirwa\nMoyo\nDube\nSibanda\nNdlovu\nPhiri\nBanda\nMwale\nTembo\nZulu\nKunda",
      subs: "Chanda, Mutale, Sithole, Ncube, Lungu, Jere, Katanga",
      gx: 50, gy: 50, side: "left", tagline: "SEE YOU NEXT WEEK", sStyle: "stadium", gStyle: "frame", tStyle: "split", title: "Fan Zone crowd breaks the watch party record", article: "More than 4,000 fans packed the Fan Zone for Saturday's derby, the biggest watch party the site has hosted. Gates opened at noon and the big screens were full by kick-off. Organisers say the next one moves to a bigger venue.", summary: "", memeLayout: "classic", topText: "When the referee says 5 minutes of added time", botText: "And the whole fan zone starts counting", capA: "Expectation", capB: "Reality"
    }
  };
  var cv, ctx, W = 1080, H = 1350, dl = null, root, ctl, built = false, raf = 0, lastFocus = null;

  /* ---------- drawing helpers ---------- */
  function hex2rgb(h) { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join(""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function shade(h, k) { var c = hex2rgb(h).map(function (v) { return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); }); return "rgb(" + c.join(",") + ")"; }
  function lum(h) { var c = hex2rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function inkOn(h) { return lum(h) > 0.45 ? "#061418" : "#ffffff"; }
  function accent() { return ST.accent === "auto" ? (lum(CLUBS[ST.home].a) < 0.08 ? "#ffc928" : CLUBS[ST.home].a) : ST.accent; }
  function cname(who) { return (ST.f[who + "Name"] || "").trim() || CLUBS[ST[who]].n; }

  function T(x, str, px, py, o) {
    o = o || {}; var size = o.size || 40, wt = o.weight || 800, fam = o.body ? FB : FD;
    var set = function (s) { x.font = (o.italic ? "italic " : "") + wt + " " + s + "px " + fam; };
    if ("letterSpacing" in x) x.letterSpacing = (o.ls || 0) + "px";
    set(size);
    if (o.max) { while (size > 12 && x.measureText(str).width > o.max) { size -= 2; set(size); } }
    x.textAlign = o.align || "left"; x.textBaseline = o.base || "alphabetic";
    if (o.stroke) { x.lineWidth = o.sw || 8; x.strokeStyle = o.stroke; x.lineJoin = "round"; x.strokeText(str, px, py); }
    x.fillStyle = o.color || "#fff"; x.fillText(str, px, py);
    if ("letterSpacing" in x) x.letterSpacing = "0px";
    return size;
  }
  function measure(x, str, size, o) { o = o || {}; x.font = (o.italic ? "italic " : "") + (o.weight || 800) + " " + size + "px " + (o.body ? FB : FD); if ("letterSpacing" in x) x.letterSpacing = (o.ls || 0) + "px"; var w = x.measureText(str).width; if ("letterSpacing" in x) x.letterSpacing = "0px"; return w; }
  function para(x, px, py, w, h, sk, fill) { x.beginPath(); x.moveTo(px + sk, py); x.lineTo(px + w, py); x.lineTo(px + w - sk, py + h); x.lineTo(px, py + h); x.closePath(); x.fillStyle = fill; x.fill(); }
  function cover(x, img, dx, dy, dw, dh, p) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, s = Math.max(dw / iw, dh / ih) * (p.z || 1), w = iw * s, h = ih * s;
    x.save(); x.beginPath(); x.rect(dx, dy, dw, dh); x.clip(); x.drawImage(img, dx + (dw - w) * p.x, dy + (dh - h) * p.y, w, h); x.restore();
  }
  function placeholder(x, dx, dy, dw, dh, label) {
    var g = x.createLinearGradient(dx, dy, dx + dw, dy + dh); g.addColorStop(0, "#0e2830"); g.addColorStop(1, "#061418"); x.fillStyle = g; x.fillRect(dx, dy, dw, dh);
    T(x, label, dx + dw / 2, dy + dh / 2, { size: 54, weight: 700, align: "center", color: "rgba(255,255,255,.35)", ls: 4 });
  }
  function icon(x, t, cx, cy, r, col) {
    x.fillStyle = col; x.strokeStyle = col; x.beginPath();
    if (t === "star") { for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
    else if (t === "bolt") { [[0.2, -1], [-0.6, 0.15], [-0.05, 0.15], [-0.25, 1], [0.6, -0.2], [0.05, -0.2]].forEach(function (p, k) { x[k ? "lineTo" : "moveTo"](cx + p[0] * r, cy + p[1] * r); }); x.closePath(); x.fill(); }
    else if (t === "crown") { [[-1, 0.7], [-1, -0.5], [-0.5, 0.05], [0, -0.85], [0.5, 0.05], [1, -0.5], [1, 0.7]].forEach(function (p, k) { x[k ? "lineTo" : "moveTo"](cx + p[0] * r, cy + p[1] * r); }); x.closePath(); x.fill(); }
    else { x.lineWidth = r * 0.16; x.arc(cx, cy, r, 0, 7); x.stroke(); x.beginPath(); for (var k = 0; k < 5; k++) { var b = -Math.PI / 2 + k * 2 * Math.PI / 5; x.lineTo(cx + Math.cos(b) * r * 0.38, cy + Math.sin(b) * r * 0.38); } x.closePath(); x.fill(); for (var m = 0; m < 5; m++) { var c2 = -Math.PI / 2 + m * 2 * Math.PI / 5; x.beginPath(); x.moveTo(cx + Math.cos(c2) * r * 0.38, cy + Math.sin(c2) * r * 0.38); x.lineTo(cx + Math.cos(c2) * r * 0.95, cy + Math.sin(c2) * r * 0.95); x.stroke(); } }
  }
  function crest(x, cx, cy, s, club, img) {
    if (img) {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(s / iw, s / ih);
      x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = s * 0.06; x.shadowOffsetY = s * 0.02; x.drawImage(img, cx - iw * k / 2, cy - ih * k / 2, iw * k, ih * k); x.restore(); return;
    }
    var w = s * 0.82, h = s * 0.98, l = cx - w / 2, t = cy - h / 2, i;
    function path() { x.beginPath(); x.moveTo(l, t); x.lineTo(l + w, t); x.lineTo(l + w, t + h * 0.52); x.quadraticCurveTo(l + w, t + h * 0.86, cx, t + h); x.quadraticCurveTo(l, t + h * 0.86, l, t + h * 0.52); x.closePath(); }
    x.save(); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowBlur = s * 0.07; x.shadowOffsetY = s * 0.025; path(); x.fillStyle = "#fff"; x.fill(); x.restore();
    x.save(); path(); x.clip(); x.fillStyle = club.b; x.fillRect(l, t, w, h); x.fillStyle = club.a;
    if (club.p === "stripes") { for (i = 0; i < 5; i += 2) x.fillRect(l + i * w / 5, t, w / 5, h); }
    else if (club.p === "hoops") { for (i = 1; i < 6; i += 2) x.fillRect(l, t + i * h / 6, w, h / 6); }
    else if (club.p === "half") { x.fillRect(l, t, w / 2, h); }
    else if (club.p === "chevron") { x.beginPath(); x.moveTo(l, t + h * 0.18); x.lineTo(cx, t + h * 0.5); x.lineTo(l + w, t + h * 0.18); x.lineTo(l + w, t + h * 0.4); x.lineTo(cx, t + h * 0.72); x.lineTo(l, t + h * 0.4); x.closePath(); x.fill(); }
    else { x.fillRect(cx - w * 0.11, t, w * 0.22, h); x.fillRect(l, t + h * 0.26, w, h * 0.2); }
    x.restore();
    x.save(); path(); x.lineWidth = s * 0.04; x.strokeStyle = "#fff"; x.stroke(); x.restore();
    var br = s * 0.2, by = cy - h * 0.12;
    x.beginPath(); x.arc(cx, by, br, 0, 7); x.fillStyle = "#fff"; x.fill(); x.lineWidth = s * 0.02; x.strokeStyle = "rgba(6,20,24,.55)"; x.stroke();
    icon(x, club.i, cx, by, br * 0.66, lum(club.b) < 0.55 ? club.b : "#061418");
    T(x, club.s, cx, cy + h * 0.37, { size: s * 0.2, weight: 900, italic: true, align: "center", stroke: "rgba(6,20,24,.9)", sw: s * 0.04 });
  }
  function wrap(x, str, maxW) { var words = str.split(/\s+/), lines = [], cur = ""; words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
  function lineup() {
    var lines = (ST.f.lineup || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean), out = [];
    for (var i = 0; i < 11; i++) { var l = lines[i] || "Player " + (i + 1), m = l.match(/^(\d{1,2})[.\s-]+(.+)$/); out.push(m ? { n: +m[1], name: m[2] } : { n: i + 1, name: l }); }
    return out;
  }
  function bgBase(x, cols, photo, dim) {
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2] || cols[0]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (photo) { cover(x, photo, 0, 0, W, H, ST.pos.a); x.fillStyle = "rgba(6,20,24," + dim + ")"; x.fillRect(0, 0, W, H); }
    x.save(); x.globalAlpha = 0.07; x.fillStyle = accent(); for (var i = 0; i < 3; i++) { x.beginPath(); x.moveTo(W * (0.1 + i * 0.35), H); x.lineTo(W * (0.22 + i * 0.35), H); x.lineTo(W * (0.5 + i * 0.35), 0); x.lineTo(W * (0.38 + i * 0.35), 0); x.closePath(); x.fill(); } x.restore();
  }

  /* ---------- templates ---------- */
  function drawScore(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent(), cs = Math.min(290, H * 0.215), cy = H * 0.3;
    bgBase(x, [shade(hc.a, -0.6), "#061418", shade(ac.a, -0.6)], ST.photo.a, 0.72);
    x.save(); posShift(x);
    T(x, U(f.comp), W / 2, H * 0.085, { size: 54, weight: 800, align: "center", ls: 6, max: W - 140 });
    para(x, W / 2 - 70, H * 0.1, 140, 10, 8, acc);
    var live = f.status === "LIVE", label = live ? "LIVE " + (f.liveMin || "") : f.status === "HT" ? "HALF TIME" : "FULL TIME", tw = measure(x, label, 44, { ls: 4 }), pw = tw + (live ? 90 : 70), py = H * 0.125;
    para(x, W / 2 - pw / 2, py, pw, 70, 14, live ? "#e5262b" : acc);
    if (live) { x.beginPath(); x.arc(W / 2 - pw / 2 + 42, py + 35, 9, 0, 7); x.fillStyle = "#fff"; x.fill(); }
    T(x, label, W / 2 + (live ? 20 : 0), py + 50, { size: 44, align: "center", ls: 4, color: live ? "#fff" : inkOn(acc) });
    crest(x, W * 0.2, cy, cs, hc, ST.crest.home); crest(x, W * 0.8, cy, cs, ac, ST.crest.away);
    T(x, U(cname("home")), W * 0.2, cy + cs * 0.68, { size: 56, weight: 900, italic: true, align: "center", max: 360 });
    T(x, U(cname("away")), W * 0.8, cy + cs * 0.68, { size: 56, weight: 900, italic: true, align: "center", max: 360 });
    var sz = 240, sy = cy + sz * 0.34;
    T(x, String(f.hsc === "" ? 0 : f.hsc), W / 2 - 95, sy, { size: sz, weight: 900, italic: true, align: "center", stroke: "#061418", sw: 14 });
    T(x, String(f.asc === "" ? 0 : f.asc), W / 2 + 95, sy, { size: sz, weight: 900, italic: true, align: "center", stroke: "#061418", sw: 14 });
    para(x, W / 2 - 28, cy - 8, 56, 16, 6, acc);
    var gy = cy + cs * 0.68 + 90;
    [["hScorers", W * 0.2], ["aScorers", W * 0.8]].forEach(function (c) {
      var lines = (f[c[0]] || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6);
      if (lines.length) { T(x, "GOALS", c[1], gy, { size: 30, align: "center", ls: 8, color: acc }); }
      lines.forEach(function (l, k) { T(x, l, c[1], gy + 56 + k * 52, { size: 46, weight: 700, align: "center", max: 400, body: false }); });
    });
    T(x, U((f.venue || "") + (f.venue && f.date ? "  ·  " : "") + (f.date || "")), W / 2, H - Math.max(215, H * 0.165), { size: 40, weight: 700, align: "center", ls: 4, color: "rgba(255,255,255,.72)", max: W - 140 });
    x.restore();
  }
  function drawGoal(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent();
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, shade(hc.a, -0.35)); g.addColorStop(1, "#061418"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (ST.photo.a) cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a);
    else T(x, String(f.number), W / 2, H * 0.72, { size: H * 0.72, weight: 900, italic: true, align: "center", color: "rgba(255,255,255,.1)" });
    var sh = x.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, "rgba(6,20,24,.6)"); sh.addColorStop(0.32, "rgba(6,20,24,0)"); sh.addColorStop(0.5, "rgba(6,20,24,.15)"); sh.addColorStop(0.9, "rgba(6,20,24,.96)"); x.fillStyle = sh; x.fillRect(0, 0, W, H);
    x.save(); posShift(x);
    T(x, "GOAL!", W / 2, H * 0.205, { size: 400, weight: 900, italic: true, align: "center", color: acc, stroke: "#061418", sw: 22, max: W - 120 });
    var mw = measure(x, f.minute || "", 92, { italic: true, weight: 900 }) + 90; para(x, W / 2 - mw / 2, H * 0.222, mw, 112, 16, "#fff");
    T(x, f.minute || "", W / 2, H * 0.222 + 88, { size: 92, weight: 900, italic: true, align: "center", color: "#061418" });
    var parts = (f.player || "Player").trim().split(/\s+/), last = parts.pop() || "", first = parts.join(" "), ny = H * 0.53;
    if (first) T(x, U(first), 70, ny, { size: 78, weight: 700, italic: true, ls: 6 });
    var ls = T(x, U(last), 70, ny + 160, { size: 200, weight: 900, italic: true, max: W - 140 - 190, stroke: "#061418", sw: 10 });
    T(x, "#" + f.number, W - 70, ny + 160, { size: Math.min(170, ls), weight: 900, italic: true, align: "right", color: acc, stroke: "#061418", sw: 10 });
    var ry = H * 0.8;
    crest(x, W / 2 - 280, ry, 130, hc, ST.crest.home); crest(x, W / 2 + 280, ry, 130, ac, ST.crest.away);
    T(x, (f.hsc === "" ? 0 : f.hsc) + " – " + (f.asc === "" ? 0 : f.asc), W / 2, ry + 52, { size: 150, weight: 900, italic: true, align: "center", stroke: "#061418", sw: 10 });
    T(x, U(cname("home") + "  v  " + cname("away")), W / 2, ry + 120, { size: 40, weight: 700, align: "center", ls: 4, max: W - 440, color: "rgba(255,255,255,.8)" });
    if (f.assist) T(x, U(f.assist), W / 2, ry + 168, { size: 42, weight: 700, align: "center", ls: 4, color: acc, max: W - 440 });
    x.restore();
  }
  function drawSheet(x) {
    var f = ST.f, hc = CLUBS[ST.home], acc = accent(), L = lineup(), two = H <= 1100;
    bgBase(x, [shade(hc.a, -0.55), "#061418", shade(hc.b, -0.6)], ST.photo.a, 0.8);
    crest(x, 170, 215, 200, hc, ST.crest.home);
    T(x, "TEAM NEWS", 300, 130, { size: 42, ls: 10, color: acc });
    T(x, "STARTING XI", 300, 250, { size: 150, weight: 900, italic: true, max: W - 340 });
    var fw = measure(x, f.formation, 46, { ls: 3 }) + 60; para(x, W - 60 - fw, 56, fw, 62, 10, acc); T(x, f.formation, W - 60 - fw / 2, 102, { size: 46, align: "center", ls: 3, color: inkOn(acc) });
    T(x, U(cname("home") + "  v  " + (f.opp || "Opponent")), 70, 360, { size: 62, weight: 800, italic: true, max: W - 140 });
    T(x, U([f.comp, f.date, f.kick ? "KO " + f.kick : "", f.venue].filter(Boolean).join("  ·  ")), 70, 410, { size: 34, weight: 600, ls: 2, color: "rgba(255,255,255,.7)", max: W - 140 });
    var top = 470, bottom = H - Math.max(300, H * 0.22), rows = two ? 6 : 11, rh = Math.min(92, (bottom - top) / rows), colW = two ? (W - 140) / 2 : W - 140;
    L.forEach(function (p, i) {
      var col = two ? (i < 6 ? 0 : 1) : 0, r = two ? (i < 6 ? i : i - 6) : i, px = 70 + col * colW, py = top + r * rh + rh / 2;
      var rr = rh * 0.36; x.beginPath(); x.arc(px + rr, py, rr, 0, 7); x.fillStyle = acc; x.fill();
      T(x, String(p.n), px + rr, py + rr * 0.38, { size: rr * 1.2, weight: 900, align: "center", color: inkOn(acc) });
      T(x, U(p.name), px + rr * 2 + 24, py + rh * 0.17, { size: rh * 0.58, weight: 800, italic: true, max: colW - rr * 2 - 50 });
    });
    var subs = (f.subs || "").trim();
    if (subs) {
      var sy = two ? top + 6 * rh + 40 : top + 11 * rh + 40; T(x, "SUBS", 70, sy, { size: 32, ls: 8, color: acc });
      x.font = "600 36px " + FD; wrap(x, subs, W - 140).slice(0, 3).forEach(function (l, k) { T(x, l, 70, sy + 46 + k * 46, { size: 36, weight: 600, color: "rgba(255,255,255,.85)" }); });
    }
  }
  function drawFormation(x) {
    var f = ST.f, hc = CLUBS[ST.home], acc = accent(), L = lineup(), rows = FORMS[f.formation] || FORMS["4-3-3"];
    bgBase(x, [shade(hc.a, -0.6), "#061418", shade(hc.b, -0.6)], null, 0);
    crest(x, 130, 130, 150, hc, ST.crest.home);
    T(x, U(cname("home")), 240, 118, { size: 92, weight: 900, italic: true, max: W - 300 });
    T(x, "FORMATION  " + f.formation, 240, 176, { size: 46, ls: 6, color: acc });
    var px = 50, py = Math.round(H * 0.17), pw = W - 100, ph = Math.round(H * 0.74);
    var g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, "#14803f"); g.addColorStop(1, "#0d6a33"); x.fillStyle = g; x.fillRect(px, py, pw, ph);
    for (var s = 0; s < 8; s += 2) { x.fillStyle = "rgba(255,255,255,.045)"; x.fillRect(px, py + s * ph / 8, pw, ph / 8); }
    x.strokeStyle = "rgba(255,255,255,.7)"; x.lineWidth = 5; x.strokeRect(px, py, pw, ph);
    x.beginPath(); x.moveTo(px, py + ph / 2); x.lineTo(px + pw, py + ph / 2); x.stroke(); x.beginPath(); x.arc(px + pw / 2, py + ph / 2, ph * 0.09, 0, 7); x.stroke();
    var bw = pw * 0.56, bh = ph * 0.15, gw = pw * 0.26, gh = ph * 0.055;
    x.strokeRect(px + (pw - bw) / 2, py, bw, bh); x.strokeRect(px + (pw - gw) / 2, py, gw, gh); x.strokeRect(px + (pw - bw) / 2, py + ph - bh, bw, bh); x.strokeRect(px + (pw - gw) / 2, py + ph - gh, gw, gh);
    var idx = 0, nr = rows.length, r = Math.min(46, pw / 17);
    rows.forEach(function (n, ri) {
      var y = py + ph * (0.9 - ri * (0.78 / (nr - 1)));
      for (var i = 0; i < n; i++) {
        var p = L[idx++], cx = px + pw * (i + 1) / (n + 1);
        x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 14; x.shadowOffsetY = 5; x.beginPath(); x.arc(cx, y, r, 0, 7); x.fillStyle = hc.a; x.fill(); x.restore();
        x.lineWidth = 6; x.strokeStyle = hc.b; x.beginPath(); x.arc(cx, y, r, 0, 7); x.stroke();
        T(x, String(p.n), cx, y + r * 0.36, { size: r * 1.05, weight: 900, align: "center", color: inkOn(hc.a) });
        T(x, U(p.name), cx, y + r + 40, { size: 38, weight: 800, align: "center", stroke: "rgba(6,20,24,.85)", sw: 8, max: pw / (n + 0.4) });
      }
    });
  }
  function drawMeme(x) {
    var f = ST.f;
    function caption(str, cy, maxLines, fromBottom) {
      str = U(str); if (!str) return; var size = 150, lines, wmax = W - 90;
      for (; size > 40; size -= 6) { x.font = "900 " + size + "px " + FD; lines = wrap(x, str, wmax); if (lines.length <= maxLines) break; }
      var lh = size * 1.02, y0 = fromBottom ? cy - (lines.length - 1) * lh : cy + size * 0.8;
      lines.forEach(function (l, k) { T(x, l, W / 2, y0 + k * lh, { size: size, weight: 900, align: "center", stroke: "#000", sw: size * 0.14 }); });
    }
    if (f.memeLayout === "two") {
      var hh = H / 2;
      [["a", 0, f.capA], ["b", hh, f.capB]].forEach(function (p) {
        if (ST.photo[p[0]]) cover(x, ST.photo[p[0]], 0, p[1], W, hh, ST.pos[p[0]]); else placeholder(x, 0, p[1], W, hh, "ADD PHOTO " + p[0].toUpperCase());
        var tw = measure(x, U(p[2]), 62, { weight: 900 }) + 60; x.fillStyle = "#fff"; x.fillRect(0, p[1] + 36, tw + 40, 96); T(x, U(p[2]), 40, p[1] + 108, { size: 62, weight: 900, color: "#061418" });
      });
      x.fillStyle = "#061418"; x.fillRect(0, hh - 5, W, 10);
    } else {
      if (ST.photo.a) cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a); else placeholder(x, 0, 0, W, H, "ADD A PHOTO");
      caption(f.topText, 34, 3, false); caption(f.botText, H - Math.max(190, H * 0.145), 3, true);
    }
  }

  /* ---------- reference-style layouts ---------- */
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function second(hc) { return lum(hc.b) < 0.4 ? hc.b : shade(hc.a, -0.55); }
  function fadeCover(x, img, dx, dy, dw, dh, p, fade) {
    var o = document.createElement("canvas"); o.width = dw; o.height = dh; var g = o.getContext("2d");
    cover(g, img, 0, 0, dw, dh, p); g.globalCompositeOperation = "destination-in";
    var lg = g.createLinearGradient(0, 0, dw * fade, 0); lg.addColorStop(0, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = lg; g.fillRect(0, 0, dw, dh);
    x.drawImage(o, dx, dy);
  }
  function listRows(x, L, px, top, bottom, o) {
    var rh = (bottom - top) / 11;
    L.forEach(function (p, i) {
      var y = top + i * rh + rh * 0.78;
      T(x, String(p.n), px + (o.numW || 40), y - rh * 0.06, { size: rh * 0.42, weight: 600, align: "right", color: o.numColor });
      T(x, o.upper ? U(p.name) : p.name, px + (o.numW || 40) + o.gap, y, { size: rh * o.k, weight: o.weight, color: o.color, max: o.max });
    });
  }
  function subsBlock(x, px, py, w, o) {
    var s = (ST.f.subs || "").trim(); if (!s) return;
    T(x, o.title, px, py, { size: 30, ls: o.ls || 6, color: o.tcolor, weight: 800 });
    if (o.upper) s = U(s); x.font = "700 " + o.size + "px " + FD; wrap(x, s, w - 30).slice(0, 4).forEach(function (l, k) { T(x, l, px, py + 48 + k * (o.size * 1.3), { size: o.size, weight: 700, ls: o.ls2 || 0, color: o.color }); });
  }
  function drawScoreStadium(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent();
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#020a18"); g.addColorStop(1, "#0a2238"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (ST.photo.a) cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a);
    else { var rg = x.createRadialGradient(W / 2, H * 0.52, 20, W / 2, H * 0.52, W * 0.8); rg.addColorStop(0, "rgba(120,170,230,.55)"); rg.addColorStop(1, "rgba(120,170,230,0)"); x.fillStyle = rg; x.fillRect(0, 0, W, H); for (var i = 0; i < 14; i++) { x.beginPath(); x.arc(W * (0.08 + i * 0.065), H * (0.44 + Math.abs(7 - i) * 0.006), 9, 0, 7); x.fillStyle = "rgba(255,255,255,.85)"; x.fill(); } x.fillStyle = "#0d6a33"; x.fillRect(0, H * 0.7, W, H * 0.3); }
    var sh = x.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, "rgba(2,8,20,.9)"); sh.addColorStop(0.42, "rgba(2,8,20,.35)"); sh.addColorStop(0.7, "rgba(2,8,20,0)"); x.fillStyle = sh; x.fillRect(0, 0, W, H);
    x.save(); posShift(x);
    T(x, U(f.comp), W / 2, H * 0.1, { size: 50, weight: 800, align: "center", ls: 10, max: W - 160 });
    para(x, W / 2 - 40, H * 0.115, 80, 8, 6, acc);
    var cy = H * 0.27, sz = Math.min(330, H * 0.25), by = cy + sz * 0.34;
    crest(x, W * 0.13, cy, 170, hc, ST.crest.home); crest(x, W * 0.87, cy, 170, ac, ST.crest.away);
    T(x, String(f.hsc === "" ? 0 : f.hsc), W / 2 - 150, by, { size: sz, weight: 500, align: "center" });
    T(x, String(f.asc === "" ? 0 : f.asc), W / 2 + 150, by, { size: sz, weight: 500, align: "center" });
    var st = f.status === "LIVE" ? "LIVE " + (f.liveMin || "") : f.status === "HT" ? "HALF-TIME" : "FULL-TIME";
    T(x, st, W / 2, by - sz * 0.72 - 26, { size: 36, weight: 600, align: "center", ls: 3, color: f.status === "LIVE" ? "#ff5d5d" : "#fff" });
    x.fillStyle = "#fff"; x.fillRect(W / 2 - 38, cy - 5, 76, 11);
    var sc = (f.hScorers || "").split("\n").concat((f.aScorers || "").split("\n")).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8);
    sc.forEach(function (l, k) { T(x, U(l), W / 2, by + 56 + k * 40, { size: 31, weight: 600, align: "center", ls: 2, color: "rgba(255,255,255,.92)" }); });
    x.restore();
  }
  function drawGoalFrame(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], navy = "#0b1470", m = Math.round(W * 0.06);
    var pg = x.createLinearGradient(0, 0, W, H); pg.addColorStop(0, "#ff4d6d"); pg.addColorStop(1, "#d6258f"); x.fillStyle = pg; x.fillRect(0, 0, W, H);
    x.fillStyle = "#07104f"; for (var i = -1; i < 12; i++) { para(x, i * 130, 0, 70, m, 40, "rgba(7,16,79,.55)"); para(x, i * 130 + 40, H - m, 70, m, 40, "rgba(7,16,79,.55)"); }
    var ng = x.createLinearGradient(0, m, 0, H - m); ng.addColorStop(0, "#0d1b86"); ng.addColorStop(1, "#08104f"); x.fillStyle = ng; x.fillRect(m, m, W - 2 * m, H - 2 * m);
    if (ST.photo.a) { x.save(); x.beginPath(); x.rect(m, m, W - 2 * m, H - 2 * m); x.clip(); cover(x, ST.photo.a, m, m, W - 2 * m, H - 2 * m, ST.pos.a); x.fillStyle = "rgba(8,16,79,.62)"; x.fillRect(m, m, W - 2 * m, H - 2 * m); x.restore(); }
    x.strokeStyle = "rgba(90,120,255,.22)"; x.lineWidth = 3; for (var k = 0; k < 4; k++) { x.beginPath(); x.moveTo(m, H * (0.2 + k * 0.22)); x.bezierCurveTo(W * 0.3, H * (0.1 + k * 0.22), W * 0.6, H * (0.32 + k * 0.22), W - m, H * (0.18 + k * 0.22)); x.stroke(); }
    x.save(); posShift(x);
    crest(x, W / 2, H * 0.17, Math.min(210, H * 0.17), hc, ST.crest.home);
    var gy = H * 0.56, gg = x.createLinearGradient(0, gy - 330, 0, gy); gg.addColorStop(0, "#e11d8e"); gg.addColorStop(1, "#ff4d4d");
    T(x, "GOAL!", W / 2 - 10, gy, { size: 460, weight: 900, italic: true, align: "center", color: gg, max: W - 2 * m - 60 });
    var bw = W * 0.66, bh = 112, by = gy + 40; x.fillStyle = "#0a1050"; x.fillRect(W / 2 - bw / 2, by, bw, bh);
    T(x, U(f.player), W / 2, by + 74, { size: 62, weight: 800, align: "center", ls: 2, color: "#ff3d7f", max: bw - 60 });
    T(x, (f.minute || "") + "   ·   " + CLUBS[ST.home].s + " " + (f.hsc === "" ? 0 : f.hsc) + " – " + (f.asc === "" ? 0 : f.asc) + " " + CLUBS[ST.away].s, W / 2, by + bh + 64, { size: 46, weight: 700, align: "center", ls: 4, color: "#fff" });
    if (f.assist) T(x, U(f.assist), W / 2, by + bh + 120, { size: 34, weight: 600, align: "center", ls: 4, color: "rgba(255,255,255,.7)" });
    x.restore();
  }
  function drawSheetSplit(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent(), dark = second(hc), L = lineup(), sx = Math.round(W * 0.52), ink = inkOn(acc);
    x.fillStyle = dark; x.fillRect(0, 0, W, H);
    if (ST.photo.a) {
      x.save(); x.beginPath(); x.rect(sx, 0, W - sx, H); x.clip(); try { x.filter = "grayscale(1) contrast(1.1)"; } catch (e) {}
      cover(x, ST.photo.a, sx - 40, 0, W - sx + 40, H, ST.pos.a); x.filter = "none"; x.globalCompositeOperation = "multiply"; x.fillStyle = shade(dark, 0.5); x.fillRect(sx, 0, W - sx, H); x.restore();
    } else placeholder(x, sx, 0, W - sx, H, "ADD PLAYER PHOTO");
    x.beginPath(); x.moveTo(0, 0); x.lineTo(sx, 0); x.lineTo(sx - W * 0.03, H); x.lineTo(0, H); x.closePath(); x.fillStyle = acc; x.fill();
    var r = rng(7); for (var i = 0; i < 2600; i++) { var px = r() * sx, py = r() * H, rr = 0.6 + r() * 2.4; x.fillStyle = r() > 0.35 ? "rgba(0,0,0,.09)" : "rgba(255,255,255,.12)"; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); }
    var g = x.createLinearGradient(0, 0, sx * 0.6, 0); g.addColorStop(0, "rgba(0,0,0,.18)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, sx, H);
    x.save(); x.translate(sx + 2, H * 0.3); x.rotate(-Math.PI / 2); x.fillStyle = dark; x.fillRect(-330, -62, 660, 124); T(x, "STARTING XI", 0, 36, { max: 600, size: 100, weight: 900, italic: true, align: "center", color: acc, ls: 2 }); x.restore();
    x.fillStyle = "#fff"; x.fillRect(W - 140, H * 0.1, 110, 280); crest(x, W - 85, H * 0.1 + 70, 84, hc, ST.crest.home); crest(x, W - 85, H * 0.1 + 205, 84, ac, ST.crest.away);
    T(x, U(cname("home") + " v " + (f.opp || cname("away"))), 70, H * 0.085, { size: 46, weight: 800, italic: true, color: ink, max: sx - 140 });
    T(x, U([f.comp, f.date, f.kick].filter(Boolean).join("  ·  ")), 70, H * 0.12, { size: 28, weight: 700, ls: 3, color: ink, max: sx - 140 });
    listRows(x, L, 40, H * 0.2, H * 0.78, { numW: 52, gap: 24, k: 0.68, weight: 800, color: ink, numColor: ink, upper: true, max: sx - 200 });
    subsBlock(x, 70, H * 0.83, sx - 150, { title: "SUBS", tcolor: ink, color: ink, size: 32, upper: true, ls2: 2 });
  }
  function drawSheetSky(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], L = lineup();
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#4f8fe8"); g.addColorStop(0.55, "#b9d4f6"); g.addColorStop(1, "#7a5a8c"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (ST.photo.a) fadeCover(x, ST.photo.a, W * 0.4, H * 0.1, W * 0.6, H * 0.9, ST.pos.a, 0.45);
    var wsz = 68, w1 = measure(x, "Starting ", wsz, { weight: 600 });
    T(x, "Starting ", 60, 118, { size: wsz, weight: 600, color: "#fff" }); T(x, "XI", 60 + w1, 118, { size: wsz, weight: 900, color: "#fff" });
    T(x, cname("home"), W * 0.42, 82, { size: 30, weight: 600, color: "#fff", max: W * 0.22 }); T(x, "vs " + (f.opp || cname("away")), W * 0.42, 120, { size: 30, weight: 600, color: "#fff", max: W * 0.22 });
    T(x, f.date || "", W * 0.66, 82, { size: 30, weight: 600, color: "#fff", max: W * 0.22 }); T(x, f.comp || "", W * 0.66, 120, { size: 30, weight: 600, color: "#fff", max: W * 0.16 });
    x.strokeStyle = "#ff4b4b"; x.lineWidth = 16; x.lineCap = "square"; x.beginPath(); x.moveTo(W - 70, 56); x.lineTo(W - 150, 136); x.moveTo(W - 150, 80); x.lineTo(W - 150, 136); x.lineTo(W - 94, 136); x.stroke(); x.lineCap = "butt";
    x.fillStyle = "rgba(255,255,255,.55)"; x.fillRect(0, 172, W, 2); x.fillRect(0, H * 0.655, W * 0.5, 2);
    listRows(x, L, 20, 200, H * 0.64, { numW: 82, gap: 22, k: 0.8, weight: 500, color: "#fff", numColor: "#fff", max: W * 0.4 });
    subsBlock(x, 70, H * 0.7, W * 0.42, { title: "Subs", ls: 1, tcolor: "#fff", color: "#fff", size: 30 });
    x.fillStyle = "rgba(255,255,255,.55)"; x.fillRect(0, H * 0.84, W * 0.5, 2);
    crest(x, 130, H * 0.915, 150, hc, ST.crest.home); crest(x, 320, H * 0.915, 150, ac, ST.crest.away);
    x.fillStyle = "#e5262b"; x.fillRect(0, H - 16, W * 0.5, 16); x.fillStyle = "#fff"; x.fillRect(W * 0.5, H - 16, W * 0.5, 16);
  }
  function drawSheetEmerald(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], dark = second(hc), L = lineup(), gold = "#d8b98a", px = 150, pw = Math.round(W * 0.55);
    x.fillStyle = shade(dark, -0.15); x.fillRect(0, 0, W, H);
    if (ST.photo.a) { x.save(); x.beginPath(); x.rect(pw, 0, W - pw, H); x.clip(); cover(x, ST.photo.a, pw, 0, W - pw, H, ST.pos.a); x.globalCompositeOperation = "soft-light"; x.fillStyle = shade(dark, 0.25); x.fillRect(pw, 0, W - pw, H); x.restore(); }
    else placeholder(x, pw, 0, W - pw, H, "ADD PLAYER PHOTO");
    x.fillStyle = dark; x.fillRect(Math.round(W * 0.08), 0, pw - Math.round(W * 0.08), H);
        x.save(); x.translate(34, H * 0.5); x.rotate(-Math.PI / 2); T(x, U(cname("home")) + "   ·   " + U(f.comp || ""), 0, 0, { size: 20, weight: 600, align: "center", ls: 9, color: "rgba(255,255,255,.55)", max: H * 0.8 }); x.restore();
    crest(x, px + 40, H * 0.945, 100, hc, ST.crest.home); crest(x, px + 160, H * 0.945, 100, ac, ST.crest.away);
    T(x, U([f.date, f.kick].filter(Boolean).join(" - ")), px, H * 0.1, { size: 34, weight: 600, ls: 3, color: "#fff" });
    T(x, U(cname("home")) + "  vs  " + U(f.opp || cname("away")), px, H * 0.135, { size: 34, weight: 600, ls: 3, color: gold, max: pw - px - 100 });
    T(x, U(cname("home")), px, H * 0.225, { size: 104, weight: 800, color: "#fff", max: pw - px - 40 }); T(x, "LINE-UP", px, H * 0.3, { size: 104, weight: 800, color: "#fff" });
    listRows(x, L, px - 70, H * 0.345, H * 0.695, { numW: 70, gap: 26, k: 0.78, weight: 500, color: "#fff", numColor: gold, max: pw - px - 120 });
    subsBlock(x, px, H * 0.75, pw - px - 40, { title: "SUBS", ls: 2, tcolor: gold, color: "#fff", size: 32 });
    x.strokeStyle = "rgba(216,185,138,.5)"; x.lineWidth = 2; x.strokeRect(px - 20, H * 0.075 - 30, 0, 0);
  }

  /* ---------- article story (Instagram story, 1080x1920) ---------- */
  function fitLines(x, str, maxW, maxLines) {
    var lines = wrap(x, str, maxW);
    if (lines.length <= maxLines) return lines;
    lines = lines.slice(0, maxLines); var l = lines[maxLines - 1].replace(/[\s,.;:!?-]+$/, "");
    while (l.length > 1 && x.measureText(l + "…").width > maxW) l = l.slice(0, -1).replace(/\s+$/, "");
    lines[maxLines - 1] = l + "…"; return lines;
  }
  function autoSummary() {
    var s = (ST.f.summary || "").trim(); if (s) return s;
    var a = (ST.f.article || "").replace(/\s+/g, " ").trim(), m = a.match(/[^.!?]+[.!?]+/g);
    return m ? m.slice(0, 2).join(" ").trim() : a;
  }
  function socialIcon(x, kind, cx, cy, s) {
    x.save(); x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.lineCap = "round"; x.lineJoin = "round"; x.lineWidth = s * 0.09;
    if (kind === "ig") {
      var r = s * 0.2, l = cx - s / 2 + x.lineWidth / 2, t = cy - s / 2 + x.lineWidth / 2, w = s - x.lineWidth;
      x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + w, r); x.arcTo(l + w, t + w, l, t + w, r); x.arcTo(l, t + w, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); x.stroke();
      x.beginPath(); x.arc(cx, cy, s * 0.22, 0, 7); x.stroke(); x.beginPath(); x.arc(cx + s * 0.27, cy - s * 0.27, s * 0.055, 0, 7); x.fill();
    } else if (kind === "fb") {
      x.beginPath(); x.arc(cx, cy, s / 2, 0, 7); x.fill(); x.strokeStyle = "#061418"; x.lineWidth = s * 0.12;
      x.beginPath(); x.moveTo(cx + s * 0.22, cy - s * 0.46); x.quadraticCurveTo(cx - s * 0.02, cy - s * 0.5, cx - s * 0.02, cy - s * 0.2); x.lineTo(cx - s * 0.02, cy + s * 0.5); x.moveTo(cx - s * 0.2, cy - s * 0.04); x.lineTo(cx + s * 0.2, cy - s * 0.04); x.stroke();
    } else {
      x.beginPath(); x.moveTo(cx + s * 0.1, cy - s * 0.42); x.lineTo(cx + s * 0.1, cy + s * 0.14); x.stroke();
      x.beginPath(); x.arc(cx - s * 0.08, cy + s * 0.18, s * 0.19, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(cx + s * 0.1, cy - s * 0.42); x.quadraticCurveTo(cx + s * 0.14, cy - s * 0.14, cx + s * 0.4, cy - s * 0.12); x.stroke();
    }
    x.restore();
  }
  function drawStory(x) {
    var f = ST.f, acc = accent(), mx = 70, mw = W - 2 * mx;
    x.fillStyle = "#061418"; x.fillRect(0, 0, W, H);
    if (ST.photo.a) cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a); else placeholder(x, 0, 0, W, H, "ADD ARTICLE PICTURE");
    var tg = x.createLinearGradient(0, 0, 0, H * 0.22); tg.addColorStop(0, "rgba(0,0,0,.5)"); tg.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = tg; x.fillRect(0, 0, W, H * 0.22);
    var g = x.createLinearGradient(0, H * 0.34, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(0,0,0,.78)"); g.addColorStop(1, "rgba(0,0,0,.98)"); x.fillStyle = g; x.fillRect(0, H * 0.34, W, H * 0.66);
    T(x, "FOLLOW MASPORTSFANS", W / 2, H - 120, { size: 50, weight: 800, align: "center", ls: 5, max: mw });
    var is = 86, gap = 70, cy = H - 120 - 50 - is / 2 - 20, x0 = W / 2 - is - gap;
    socialIcon(x, "tt", x0, cy, is); socialIcon(x, "ig", W / 2, cy, is); socialIcon(x, "fb", W / 2 + is + gap, cy, is);
    var bs = 44, bl = 58; x.font = "500 " + bs + "px " + FB; var body = fitLines(x, autoSummary(), mw, 3);
    var bodyTop = cy - is / 2 - 70 - (body.length - 1) * bl;
    body.forEach(function (l, k) { T(x, l, mx, bodyTop + k * bl, { size: bs, weight: 500, body: true, color: "rgba(255,255,255,.92)" }); });
    var ts = 120, tl, title = U(f.title || "Your headline here");
    for (; ts >= 64; ts -= 4) { x.font = "italic 900 " + ts + "px " + FD; tl = wrap(x, title, mw); if (tl.length <= 2) break; }
    x.font = "italic 900 " + ts + "px " + FD; tl = fitLines(x, title, mw, 2);
    var lh = ts * 0.98, tBase = bodyTop - bl - 24 - (tl.length - 1) * lh;
    para(x, mx, tBase - ts * 0.8 - 46, 150, 12, 8, acc);
    tl.forEach(function (l, k) { T(x, l, mx, tBase + k * lh, { size: ts, weight: 900, italic: true }); });
  }

  /* ---------- more layouts (score cards and goal graphics) ---------- */
  function posShift(x) { x.translate((ST.f.gx - 50) * W / 100 * 0.5, (ST.f.gy - 50) * H / 100 * 0.5); }
  function deepc(c) { return lum(c.a) > 0.4 ? (lum(c.b) < 0.4 ? c.b : shade(c.a, -0.55)) : c.a; }
  function nums() { return [ST.f.hsc === "" ? 0 : ST.f.hsc, ST.f.asc === "" ? 0 : ST.f.asc]; }
  function words() { var s = ST.f.status; return s === "LIVE" ? ["LIVE", "SCORE"] : s === "HT" ? ["HALF", "TIME"] : ["FULL", "TIME"]; }
  function scorersOf(k) { return (ST.f[k + "Scorers"] || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6); }
  function rgba(h, a) { var c = hex2rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function photoOr(x, dx, dy, dw, dh, c1, c2, dim) {
    var g = x.createLinearGradient(dx, dy, dx + dw, dy + dh); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(dx, dy, dw, dh);
    if (ST.photo.a) { cover(x, ST.photo.a, dx, dy, dw, dh, ST.pos.a); if (dim) { x.fillStyle = "rgba(0,0,0," + dim + ")"; x.fillRect(dx, dy, dw, dh); } }
  }
  function torn(x, px, py, pw, top) {
    var r = rng(top ? 5 : 9), dir = top ? -1 : 1; x.save(); x.shadowColor = "rgba(0,0,0,.25)"; x.shadowBlur = 14; x.shadowOffsetY = 4 * dir * -1;
    x.beginPath(); x.moveTo(px - 6, py + dir * 40);
    for (var i = 0; i <= pw + 12; i += 14) x.lineTo(px - 6 + i, py + (top ? -1 : 1) * (r() * 20 - 8) * -1);
    x.lineTo(px + pw + 6, py + dir * 40); x.closePath(); x.fillStyle = "#f6f6f6"; x.fill(); x.restore();
  }
  function drawScoreTorn(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], n = nums(), r = rng(11), dh = deepc(hc), da = deepc(ac), i;
    x.fillStyle = "#f3f1f4"; x.fillRect(0, 0, W, H);
    if (ST.photo.a) { x.globalAlpha = 0.16; cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a); x.globalAlpha = 1; }
    x.strokeStyle = "rgba(0,0,0,.07)"; x.lineWidth = 3; for (i = 0; i < 9; i++) { x.beginPath(); x.moveTo(r() * W, r() * H); x.bezierCurveTo(r() * W, r() * H, r() * W, r() * H, r() * W, r() * H); x.stroke(); }
    para(x, -60, H - 260, 300, 260, 0, dh); para(x, W - 240, H - 260, 300, 260, 0, da);
    x.save(); posShift(x);
    var py = H * 0.34, ph = H * 0.33, pw = W * 0.37, lx = W * 0.1, rx = W * 0.53, w2 = words();
    x.save(); x.translate(W / 2, py - 90); x.rotate(-0.07); var tg = x.createLinearGradient(-W * 0.3, 0, W * 0.3, 0); tg.addColorStop(0, dh); tg.addColorStop(1, da);
    T(x, w2[0] + "-" + w2[1], 0, 0, { size: Math.min(220, H * 0.16), weight: 900, italic: true, align: "center", color: tg, stroke: "#fff", sw: 10, max: W * 0.8 }); x.restore();
    [[lx, dh, n[0], -1, cname("home")], [rx, da, n[1], 1, cname("away")]].forEach(function (p, k) {
      var g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, k ? shade(p[1], 0.35) : shade(p[1], -0.3)); g.addColorStop(1, k ? shade(p[1], -0.3) : shade(p[1], 0.35)); x.fillStyle = g; x.fillRect(p[0], py, pw, ph);
      torn(x, p[0], py, pw, true); torn(x, p[0], py + ph, pw, false);
      T(x, String(p[2]), p[0] + pw / 2, py + ph * 0.5 + ph * 0.3, { size: ph * 0.85, weight: 700, align: "center", color: "#fff" });
      x.save(); x.translate(p[3] < 0 ? p[0] - 36 : p[0] + pw + 36, py + ph / 2); x.rotate(p[3] * -Math.PI / 2); x.fillStyle = shade(p[1], 0.15); x.fillRect(-170, -32, 340, 64); T(x, U(p[4]), 0, 14, { size: 40, weight: 800, align: "center", ls: 3, max: 310 }); x.restore();
      scorersOf(k ? "a" : "h").forEach(function (l, j) { T(x, U(l), p[0] + pw / 2, py + ph + 70 + j * 42, { size: 32, weight: 700, align: "center", ls: 3, color: p[1] }); });
    });
    T(x, U(f.comp), 70, H * 0.075, { size: 34, weight: 800, color: dh, ls: 3, max: W * 0.4 }); T(x, U(f.date), W - 70, H * 0.075, { size: 34, weight: 800, color: da, ls: 3, align: "right", max: W * 0.4 });
    crest(x, W / 2 - 80, H * 0.9, 110, hc, ST.crest.home); crest(x, W / 2 + 80, H * 0.9, 110, ac, ST.crest.away);
    x.restore();
  }
  function drawScoreRed(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent(), n = nums(), i;
    photoOr(x, 0, 0, W, H, "#050a14", "#16263a", 0.25);
    if (!ST.photo.a) { var rg = x.createRadialGradient(W * 0.2, H * 0.5, 10, W * 0.2, H * 0.5, W * 0.6); rg.addColorStop(0, "rgba(255,255,255,.7)"); rg.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = rg; x.fillRect(0, 0, W, H); }
    var by = H * 0.585; x.fillStyle = rgba(acc, 0.82); x.fillRect(0, by, W, H - by);
    x.save(); posShift(x);
    var w2 = f.status === "FT" ? ["FINAL", "SCORE"] : words();
    T(x, w2[0], 80, H * 0.185, { size: 250, weight: 900, color: acc, stroke: "rgba(0,0,0,.35)", sw: 8, max: W * 0.5 }); T(x, w2[1], 80, H * 0.185 + 250, { size: 250, weight: 900, max: W * 0.55 });
    x.save(); x.translate(W / 2, by); x.rotate(-0.012); x.fillStyle = "#fff"; x.fillRect(-W * 0.35, -85, W * 0.7, 170);
    crest(x, -W * 0.2, 0, 130, hc, ST.crest.home); crest(x, W * 0.2, 0, 130, ac, ST.crest.away); T(x, "VS", 0, 38, { size: 110, weight: 900, italic: true, align: "center", color: "#061418" }); x.restore();
    var sb = by + 85 + 235; T(x, n[0] + " - " + n[1], W / 2, sb, { size: 270, weight: 700, align: "center", max: W * 0.7 });
    scorersOf("h").concat(scorersOf("a")).slice(0, 4).forEach(function (l, j) { T(x, l, W * 0.47, sb + 60 + j * 40, { size: 36, weight: 700, align: "right", color: "rgba(255,255,255,.92)" }); });
    for (i = 0; i < 3; i++) { x.strokeStyle = "#fff"; x.lineWidth = 14; x.lineCap = "round"; x.beginPath(); x.moveTo(W * 0.09, by + 120 + i * 60); x.lineTo(W * 0.09 + 36, by + 156 + i * 60); x.moveTo(W * 0.09 + 36, by + 120 + i * 60); x.lineTo(W * 0.09, by + 156 + i * 60); x.stroke(); }
    x.fillStyle = "#fff"; [[0.86, 0.66], [0.94, 0.7], [0.9, 0.8]].forEach(function () { });
    x.beginPath(); x.moveTo(W * 0.93, by + 110); x.lineTo(W * 0.8, by + 330); x.lineTo(W * 0.86, by + 320); x.lineTo(W * 0.78, by + 470); x.lineTo(W * 0.9, by + 300); x.lineTo(W * 0.84, by + 305); x.closePath(); x.fill();
    T(x, U(f.tagline), W / 2, H - 40, { size: 38, weight: 700, align: "center", ls: 3, max: W * 0.55 }); x.restore();
  }
  function drawScoreMinimal(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], n = nums(), base = deepc(hc), navy = shade(base, -0.4), r = rng(3), i;
    x.fillStyle = "#fbfaf6"; x.fillRect(0, 0, W, H); var g = x.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, rgba(base, 0)); g.addColorStop(1, rgba(base, 0.6)); x.fillStyle = g; x.fillRect(0, H * 0.55, W, H * 0.45);
    for (i = 0; i < 6; i++) { var tx = W * (0.08 + r() * 0.84), ty = H * (0.1 + r() * 0.8), ts = 14 + r() * 26; x.fillStyle = base; x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + ts, ty + ts * 0.5); x.lineTo(tx, ty + ts); x.closePath(); x.fill(); }
    x.save(); posShift(x);
    var w2 = words(), s1 = Math.min(300, H * 0.22, (W - 160) / (measure(x, w2[0] + w2[1], 100, { weight: 800 }) / 100)), a = measure(x, w2[0], s1, { weight: 800 }), b = measure(x, w2[1], s1, { weight: 800 }), sx = (W - a - b) / 2;
    T(x, U(cname("home")) + "   VS   " + U(cname("away")), W / 2, H * 0.26, { size: 38, weight: 700, align: "center", ls: 14, color: navy, max: W - 140 });
    T(x, w2[0], sx, H * 0.26 + s1 * 0.82, { size: s1, weight: 800, color: navy }); T(x, w2[1], sx + a, H * 0.26 + s1 * 0.82, { size: s1, weight: 800, color: base });
    var s2 = s1 * 1.3, sy = H * 0.55 + s2 * 0.35, wA = measure(x, String(n[0]), s2, { weight: 700 }), wB = measure(x, String(n[1]), s2, { weight: 700 }), wd = measure(x, "-", s2, { weight: 700 }), s0 = (W - wA - wB - wd) / 2;
    T(x, String(n[0]), s0, sy, { size: s2, weight: 700, color: navy }); T(x, "-", s0 + wA, sy, { size: s2, weight: 700, color: navy }); T(x, String(n[1]), s0 + wA + wd, sy, { size: s2, weight: 700, color: base });
    crest(x, W / 2, H * 0.75, 140, hc, ST.crest.home); T(x, U(f.tagline), W / 2, H * 0.83, { size: 34, weight: 700, align: "center", ls: 12, color: navy, max: W - 140 }); x.restore();
  }
  function drawScoreDiag(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], n = nums(), d = deepc(hc), w2 = words();
    x.fillStyle = "#f1f1ee"; x.fillRect(0, 0, W, H);
    function tri(a) { x.save(); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[2], a[3]); x.lineTo(a[4], a[5]); x.closePath(); x.clip(); x.fillStyle = shade(d, -0.3); x.fillRect(0, 0, W, H); if (ST.photo.a) { x.globalAlpha = 0.55; cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a); x.globalAlpha = 1; } x.fillStyle = rgba(d, 0.5); x.fillRect(0, 0, W, H); x.restore(); }
    tri([0, 0, W * 0.3, 0, 0, H * 0.36]); tri([W, H, W * 0.7, H, W, H * 0.64]);
    x.save(); x.translate(46, H * 0.8); x.rotate(-Math.PI / 2); T(x, w2[0] + w2[1], 0, 0, { size: 110, weight: 900, italic: true, color: "rgba(255,255,255,.0)", stroke: "rgba(255,255,255,.55)", sw: 3 }); x.restore();
    x.save(); posShift(x);
    T(x, w2[0], W / 2, H * 0.17, { size: 170, weight: 900, italic: true, align: "center", color: d }); T(x, w2[1], W / 2, H * 0.17 + 140, { size: 170, weight: 900, italic: true, align: "center", color: d });
    var py = H * 0.43, ph = H * 0.34;
    x.fillStyle = shade(d, 0.08); x.fillRect(W * 0.21, py + ph * 0.1, W * 0.13, ph * 0.8); x.fillRect(W * 0.66, py + ph * 0.1, W * 0.13, ph * 0.8); x.fillStyle = d; x.fillRect(W * 0.33, py, W * 0.34, ph);
    T(x, n[0] + "-" + n[1], W / 2, py + ph * 0.72, { size: ph * 0.78, weight: 800, align: "center", max: W * 0.32 });
    crest(x, W * 0.275, py + ph / 2, 100, hc, ST.crest.home); crest(x, W * 0.725, py + ph / 2, 100, ac, ST.crest.away);
    scorersOf("h").forEach(function (l, j) { T(x, U(l), W * 0.3, py + ph + 56 + j * 42, { size: 32, weight: 700, align: "center", ls: 2, color: "#222" }); });
    scorersOf("a").forEach(function (l, j) { T(x, U(l), W * 0.7, py + ph + 56 + j * 42, { size: 32, weight: 700, align: "center", ls: 2, color: "#222" }); });
    x.restore();
  }
  function drawScoreBrush(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent(), n = nums(), base = lum(hc.b) < 0.3 ? hc.b : "#0a1a8f", r = rng(21), i, w2 = words();
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, shade(base, -0.1)); g.addColorStop(1, shade(base, -0.45)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (ST.photo.a) { x.globalAlpha = 0.18; cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a); x.globalAlpha = 1; }
    function strokes(cx, cy, ang, len, cnt) { for (var k = 0; k < cnt; k++) { var o = (k - cnt / 2) * 14 + r() * 10, l = len * (0.5 + r() * 0.6); x.save(); x.translate(cx, cy); x.rotate(ang + (r() - 0.5) * 0.05); x.beginPath(); x.moveTo(0, o); x.lineTo(l, o + 4 + r() * 6); x.lineTo(l, o + 6 + r() * 8); x.lineTo(0, o + 12 + r() * 8); x.closePath(); x.fillStyle = acc; x.fill(); x.restore(); } }
    strokes(W * 0.62, -40, 0.82, W * 0.7, 22); strokes(-40, H * 0.68, 0.7, W * 0.55, 20);
    x.fillStyle = rgba(acc, 0.5); for (i = 0; i < 420; i++) { var hx = W * 0.62 + r() * W * 0.38, hy = r() * H * 0.22; if (hx - W * 0.62 + hy * 0.9 < W * 0.2) continue; x.beginPath(); x.arc(hx, hy, 2.2, 0, 7); x.fill(); }
    x.save(); posShift(x);
    T(x, w2[0] + w2[1], 60, H * 0.145, { size: 190, weight: 900, color: acc, stroke: "#fff", sw: 3, max: W * 0.66 });
    T(x, U(f.comp), W * 0.5, H * 0.235, { size: 52, weight: 800, align: "center", max: W * 0.5 });
    var cy = H * 0.57, sz = Math.min(560, H * 0.4);
    T(x, U(cname("home")), W * 0.14, cy - 90, { size: 52, weight: 800, align: "center", max: 220 }); T(x, U(cname("away")), W * 0.86, cy - 90, { size: 52, weight: 800, align: "center", max: 220 });
    crest(x, W * 0.14, cy + 30, 200, hc, ST.crest.home); crest(x, W * 0.86, cy + 30, 200, ac, ST.crest.away);
    T(x, String(n[0]), W * 0.375, cy + sz * 0.33, { size: sz, weight: 700, align: "center", color: acc }); T(x, String(n[1]), W * 0.625, cy + sz * 0.33, { size: sz, weight: 700, align: "center", color: acc });
    x.fillStyle = "#fff"; x.fillRect(W / 2 - 2, cy - sz * 0.45, 4, sz * 1.5);
    scorersOf("h").forEach(function (l, j) { T(x, U(l), W * 0.475, cy + sz * 0.33 + 60 + j * 38, { size: 32, weight: 700, align: "right" }); });
    scorersOf("a").forEach(function (l, j) { T(x, U(l), W * 0.525, cy + sz * 0.33 + 60 + j * 38, { size: 32, weight: 700 }); });
    T(x, U(f.tagline), W / 2, H - 90, { size: 36, weight: 800, align: "center", color: acc, ls: 3, max: W * 0.5 }); x.restore();
  }
  function goalName() { var p = (ST.f.player || "Player").trim().split(/\s+/), l = p.pop() || ""; return [p.join(" "), l]; }
  function drawGoalGiant(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], nm = goalName(), n = nums();
    photoOr(x, 0, 0, W, H, shade(deepc(hc), -0.2), "#031820", 0.12);
    x.save(); posShift(x);
    T(x, U(nm[0]), 110, H * 0.2, { size: 44, weight: 500, ls: 6 }); T(x, U(nm[1]), 110, H * 0.2 + 50, { size: 50, weight: 900, ls: 4 }); T(x, f.minute || "", 110, H * 0.2 + 110, { size: 40, weight: 500, color: "rgba(255,255,255,.7)" });
    var gs = Math.min(H * 0.27, W * 0.42); x.save(); x.shadowColor = "rgba(0,0,0,.25)"; x.shadowBlur = 40;
    T(x, "GO", -10, H * 0.6, { size: gs, weight: 800, color: "#fff" }); T(x, "AL", W * 0.46, H * 0.6 + gs * 0.8, { size: gs, weight: 800, color: "#fff" }); x.restore();
    x.fillStyle = "rgba(255,255,255,.8)"; x.fillRect(110, H * 0.75, W * 0.36, 2); x.fillRect(110, H * 0.835, W * 0.36, 2);
    T(x, U(cname("home")), 110, H * 0.775, { size: 40, weight: 800, ls: 2, max: 330 }); T(x, String(n[0]), 110 + W * 0.36, H * 0.775, { size: 40, weight: 700, align: "right" });
    T(x, U(cname("away")), 110, H * 0.815, { size: 40, weight: 500, ls: 2, max: 330 }); T(x, String(n[1]), 110 + W * 0.36, H * 0.815, { size: 40, weight: 500, align: "right" });
    x.restore();
    T(x, U(f.comp), 130, H - 70, { size: 28, weight: 700, ls: 4, max: W * 0.4 });
  }
  function drawGoalEcho(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent(), nm = f.player || "Player";
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, shade(acc, 0.25)); g.addColorStop(0.6, acc); g.addColorStop(1, shade(acc, -0.45)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (ST.photo.a) { x.globalAlpha = 0.22; cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a); x.globalAlpha = 1; }
    var r = rng(4); for (var i = 0; i < 2500; i++) { x.fillStyle = r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)"; x.fillRect(r() * W, r() * H, 2, 2); }
    x.save(); posShift(x);
    crest(x, W / 2 - 55, H * 0.075, 76, hc, ST.crest.home); crest(x, W / 2 + 55, H * 0.075, 76, ac, ST.crest.away);
    var s = Math.min(W * 0.23, H * 0.17), cy = H * 0.46;
    [[-1, 1], [0, 0], [1, 1]].forEach(function (p) { var y = cy + p[0] * s * 1.0 + s * 0.35; if (p[1]) T(x, "GOAL!", W / 2, y, { size: s, weight: 900, italic: true, align: "center", color: "rgba(255,255,255,0)", stroke: "rgba(255,255,255,.5)", sw: 3, max: W - 140 }); else T(x, "GOAL!", W / 2, y, { size: s * 1.05, weight: 900, italic: true, align: "center", max: W - 140 }); });
    var ny = H * 0.8, nz = T(x, U(nm), 100, ny, { size: 64, weight: 900, italic: true, max: W * 0.55 }), nw = measure(x, U(nm), nz, { weight: 900, italic: true });
    var mw = measure(x, f.minute || "", 36, { weight: 700 }) + 30; x.fillStyle = shade(acc, -0.6); x.fillRect(100 + nw + 16, ny - 46, mw, 52); T(x, f.minute || "", 100 + nw + 31, ny - 6, { size: 36, weight: 700 });
    if (f.assist) T(x, "(" + U(f.assist) + ")", 100, ny + 56, { size: 44, weight: 700, italic: true, max: W * 0.7 }); x.restore();
  }
  function drawGoalSide(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent(), ink = inkOn(acc), left = f.side !== "right", pw = Math.round(W * 0.42), px = left ? 0 : W - pw, n = nums();
    x.fillStyle = acc; x.fillRect(0, 0, W, H);
    if (ST.photo.a) { x.save(); x.beginPath(); x.rect(left ? pw : 0, 0, W - pw, H); x.clip(); cover(x, ST.photo.a, left ? pw : 0, 0, W - pw, H, ST.pos.a); x.restore(); } else placeholder(x, left ? pw : 0, 0, W - pw, H, "ADD PLAYER PHOTO");
    x.fillStyle = acc; x.fillRect(px, 0, pw, H);
    var r = rng(8); for (var i = 0; i < 700; i++) { x.fillStyle = "rgba(0,0,0,.05)"; x.fillRect(px + r() * pw, r() * H, 2, 2); }
    x.save(); posShift(x);
    x.save(); x.translate(px + pw * 0.05 + pw * 0.5, H * 0.55); x.rotate(-Math.PI / 2); x.globalAlpha = 0.14; T(x, "GOAL!", 40, pw * 0.4 + 60, { size: pw * 1.1, weight: 900, italic: true, align: "center", color: ink, max: H * 0.7 }); x.globalAlpha = 1;
    T(x, "GOAL!", 0, pw * 0.36, { size: pw * 1.05, weight: 900, italic: false, align: "center", color: ink, max: H * 0.66 }); x.restore();
    crest(x, px + 90, 110, 120, hc, ST.crest.home); crest(x, px + 230, 110, 120, ac, ST.crest.away);
    T(x, (f.minute || "") + "  " + (f.player || ""), px + 60, H - 96, { size: 74, weight: 700, italic: true, color: ink, max: W - 140 });
    T(x, U(CLUBS[ST.home].s) + " " + n[0] + " – " + n[1] + " " + U(CLUBS[ST.away].s), px + 60, H - 40, { size: 34, weight: 700, ls: 4, color: ink }); x.restore();
  }
  function drawGoalFramed(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], acc = accent(), n = nums(), nm = U(f.player || "Player").split("").join(" ");
    x.fillStyle = "#1b1b1b"; x.fillRect(0, 0, W, H); x.fillStyle = "#050505"; [[0.0, 0.0, 0.34, 0.0, 0.0, 0.6], [W, 0, W * 0.66, 0, W, H * 0.62]].forEach(function (p) { }); 
    x.beginPath(); x.moveTo(0, H * 0.72); x.lineTo(W * 0.2, H); x.lineTo(0, H); x.closePath(); x.fill(); x.beginPath(); x.moveTo(W, H * 0.25); x.lineTo(W, H * 0.62); x.lineTo(W * 0.86, H * 0.9); x.lineTo(W * 0.88, H * 0.4); x.closePath(); x.fill();
    var fx = W * 0.145, fy = H * 0.115, fw = W * 0.71, fh = H * 0.775;
    photoOr(x, fx, fy, fw, fh, shade(acc, -0.1), shade(acc, -0.6), 0);
    x.save(); posShift(x);
    var gg = x.createLinearGradient(0, H * 0.02, 0, H * 0.28); gg.addColorStop(0, shade(acc, 0.25)); gg.addColorStop(1, shade(acc, -0.15));
    T(x, "GOAL", W / 2, H * 0.215, { size: Math.min(330, H * 0.25), weight: 800, align: "center", color: gg, max: W * 0.82 });
    x.save(); x.translate(W * 0.045, H * 0.5); x.rotate(-Math.PI / 2); T(x, nm, 0, 0, { size: 24, weight: 500, align: "center", ls: 6, max: H * 0.4 }); x.restore(); x.save(); x.translate(W * 0.955, H * 0.5); x.rotate(Math.PI / 2); T(x, nm, 0, 0, { size: 24, weight: 500, align: "center", ls: 6, max: H * 0.4 }); x.restore();
    var bx = W * 0.26, bw = W * 0.48, bh = H * 0.1, by = H * 0.835; x.fillStyle = "#1b1b1b"; x.fillRect(bx, by, bw / 2, bh); x.fillStyle = acc; x.fillRect(bx + bw / 2, by, bw / 2, bh);
    crest(x, bx + bw * 0.14, by + bh / 2, bh * 0.82, hc, ST.crest.home); crest(x, bx + bw * 0.86, by + bh / 2, bh * 0.82, ac, ST.crest.away);
    T(x, String(n[0]), bx + bw * 0.38, by + bh * 0.72, { size: bh * 0.8, weight: 800, align: "center" }); T(x, String(n[1]), bx + bw * 0.62, by + bh * 0.72, { size: bh * 0.8, weight: 800, align: "center", color: inkOn(acc) });
    T(x, f.minute || "", W / 2, by + bh + 38, { size: 30, weight: 600, align: "center", ls: 4, color: "rgba(255,255,255,.75)" }); x.restore();
  }
  function drawGoalGlitch(x) {
    var f = ST.f, hc = CLUBS[ST.home], ac = CLUBS[ST.away], n = nums(), nm = goalName(), pc = shade(deepc(hc), -0.1), m = W * 0.08;
    x.fillStyle = "#101319"; x.fillRect(0, 0, W, H);
    if (ST.photo.a) { x.save(); try { x.filter = "grayscale(1)"; } catch (e) {} cover(x, ST.photo.a, 0, 0, W, H, ST.pos.a); x.filter = "none"; x.restore(); x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(0, 0, W, H); }
    x.fillStyle = pc; x.fillRect(m, H * 0.06, W - 2 * m, H * 0.88);
    x.strokeStyle = shade(pc, -0.3); x.lineWidth = 12; for (var i = 0; i < 9; i++) { x.beginPath(); x.moveTo(m, H * (0.3 + i * 0.07)); x.lineTo(W * 0.5, H * (0.5 + i * 0.01)); x.lineTo(W - m, H * (0.2 + i * 0.09)); x.stroke(); }
    x.save(); posShift(x);
    var fw = measure(x, U(nm[0]) + " ", 46, { weight: 300, ls: 12 });
    T(x, U(nm[0]), W / 2 - (fw + measure(x, U(nm[1]), 46, { weight: 800, ls: 12 })) / 2, H * 0.2, { size: 46, weight: 400, ls: 12 }); T(x, U(nm[1]), W / 2 - (fw + measure(x, U(nm[1]), 46, { weight: 800, ls: 12 })) / 2 + fw, H * 0.2, { size: 46, weight: 800, ls: 12 });
    var gs = Math.min(520, W * 0.5), gy = H * 0.6;
    T(x, "GOAL", W / 2, gy, { size: gs, weight: 800, align: "center", color: "#e9e9ea", max: W - 2 * m - 20 });
    [[gy - gs * 0.42, gy - gs * 0.28, -34], [gy - gs * 0.12, gy - gs * 0.02, 28]].forEach(function (b) { x.save(); x.beginPath(); x.rect(0, b[0], W, b[1] - b[0]); x.clip(); T(x, "GOAL", W / 2 + b[2], gy, { size: gs, weight: 800, align: "center", color: "#e9e9ea", max: W - 2 * m - 20 }); x.restore(); });
    x.save(); x.beginPath(); x.rect(0, gy + 6, W, gs * 0.12); x.clip(); x.translate(0, gy * 2 + gs * 0.1); x.scale(1, -1); T(x, "GOAL", W / 2 + 20, gy, { size: gs, weight: 800, align: "center", color: "#e9e9ea", max: W - 2 * m - 20 }); x.restore();
    crest(x, W * 0.3, H * 0.8, 150, hc, ST.crest.home); T(x, n[0] + "-" + n[1], W / 2, H * 0.8 + 34, { size: 120, weight: 600, align: "center", color: "#fff" }); crest(x, W * 0.7, H * 0.8, 150, ac, ST.crest.away);
    T(x, f.minute || "", W / 2, H * 0.89, { size: 36, weight: 600, align: "center", ls: 6, color: "rgba(255,255,255,.7)" }); x.restore();
  }

  /* ---------- logo ---------- */
  var LOGO = new Image(), HALO = null;
  LOGO.onload = function () {
    var c = document.createElement("canvas"); c.width = LOGO.naturalWidth; c.height = LOGO.naturalHeight; var g = c.getContext("2d");
    g.drawImage(LOGO, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); HALO = c; schedule();
  };
  LOGO.src = "img/logo.png";
  function drawLogo(x) {
    if (!HALO) return;
    var story = ST.tpl === "story", h = Math.round(W * (story ? 0.2 : 0.15)), w = Math.round(h * LOGO.naturalWidth / LOGO.naturalHeight), m = 34, p = ST.logoPos, lx = story ? Math.round((W - w) / 2) : p.charAt(1) === "l" ? m : W - w - m, ly = story ? 70 : p.charAt(0) === "t" ? m : H - h - m;
    var cxl = lx + w / 2, cyl = ly + h / 2, sc = x.createRadialGradient(cxl, cyl, h * 0.2, cxl, cyl, h * 1.25); sc.addColorStop(0, "rgba(6,20,24,.5)"); sc.addColorStop(1, "rgba(6,20,24,0)");
    x.fillStyle = sc; x.fillRect(cxl - w * 1.2, cyl - h * 1.3, w * 2.4, h * 2.6);
    var o = 5; [[-o, 0], [o, 0], [0, -o], [0, o], [-o * 0.7, -o * 0.7], [o * 0.7, -o * 0.7], [-o * 0.7, o * 0.7], [o * 0.7, o * 0.7]].forEach(function (d) { x.drawImage(HALO, lx + d[0], ly + d[1], w, h); });
    x.drawImage(LOGO, lx, ly, w, h);
  }

  var TPL = {
    score: { draw: function (x) { ({ stadium: drawScoreStadium, classic: drawScore, torn: drawScoreTorn, red: drawScoreRed, minimal: drawScoreMinimal, diag: drawScoreDiag, brush: drawScoreBrush })[ST.f.sStyle || "stadium"](x); }, photos: [["a", "Stadium or background photo"]], clubs: [["home", "Home club"], ["away", "Away club"]], live: true,
      fields: [["sStyle", "Layout", "select", [["stadium", "Stadium photo"], ["torn", "Torn paper"], ["red", "Red split"], ["minimal", "Minimal"], ["diag", "Diagonal"], ["brush", "Brush stroke"], ["classic", "Classic"]]], ["gy", "Move graphics up / down", "range"], ["gx", "Move graphics left / right", "range"], ["tagline", "Footer text (some layouts)", "text"], ["comp", "Competition", "text"], ["status", "Status", "select", [["FT", "Full time"], ["HT", "Half time"], ["LIVE", "Live"]]], ["liveMin", "Live minute", "text"], ["hsc", "Home score", "number"], ["asc", "Away score", "number"], ["hScorers", "Home scorers (one per line)", "area"], ["aScorers", "Away scorers (one per line)", "area"], ["venue", "Venue", "text"], ["date", "Date", "text"]] },
    goal: { draw: function (x) { ({ frame: drawGoalFrame, photo: drawGoal, giant: drawGoalGiant, echo: drawGoalEcho, side: drawGoalSide, framed: drawGoalFramed, glitch: drawGoalGlitch })[ST.f.gStyle || "frame"](x); }, photos: [["a", "Player photo"]], clubs: [["home", "Scoring club"], ["away", "Opponent"]],
      fields: [["gStyle", "Layout", "select", [["frame", "Colour frame"], ["giant", "Giant letters"], ["echo", "Echo"], ["side", "Side panel"], ["framed", "Gold frame"], ["glitch", "Glitch"], ["photo", "Full photo"]]], ["side", "Panel side (side panel)", "select", [["left", "Left"], ["right", "Right"]]], ["gy", "Move graphics up / down", "range"], ["gx", "Move graphics left / right", "range"], ["player", "Player name", "text"], ["number", "Shirt number", "number"], ["minute", "Minute", "text"], ["assist", "Assist line", "text"], ["hsc", "Scoreline, home", "number"], ["asc", "Scoreline, away", "number"]] },
    sheet: { draw: function (x) { ({ split: drawSheetSplit, sky: drawSheetSky, emerald: drawSheetEmerald, classic: drawSheet })[ST.f.tStyle || "split"](x); }, photos: [["a", "Player photo"]], clubs: [["home", "Your club"], ["away", "Opponent"]],
      fields: [["tStyle", "Layout", "select", [["split", "Split panel"], ["sky", "Sky blue"], ["emerald", "Deep green"], ["classic", "Classic"]]], ["opp", "Opponent name", "text"], ["comp", "Competition", "text"], ["date", "Date", "text"], ["kick", "Kick-off", "text"], ["venue", "Venue", "text"], ["formation", "Formation", "select", Object.keys(FORMS).map(function (k) { return [k, k]; })], ["lineup", "Starting XI (one per line, goalkeeper first)", "area11"], ["subs", "Substitutes", "area"]] },
    formation: { draw: drawFormation, photos: [], clubs: [["home", "Your club"]],
      fields: [["formation", "Formation", "select", Object.keys(FORMS).map(function (k) { return [k, k]; })], ["lineup", "Starting XI (one per line, goalkeeper first, defence to attack)", "area11"]] },
    story: { draw: drawStory, photos: [["a", "Article picture"]], clubs: [], story: true,
      fields: [["title", "Title (two lines at most)", "text"], ["article", "Article", "area8"], ["summary", "Story summary (optional, three lines at most)", "area"]] },
    meme: { draw: drawMeme, photos: [["a", "Photo"], ["b", "Second photo (two-panel only)"]], clubs: [],
      fields: [["memeLayout", "Layout", "select", [["classic", "Classic caption"], ["two", "Two panels"]]], ["topText", "Top text", "text"], ["botText", "Bottom text", "text"], ["capA", "Panel 1 label", "text"], ["capB", "Panel 2 label", "text"]] }
  };

  /* ---------- render ---------- */
  function dims() { if (ST.tpl === "story") return [1080, 1920]; return ST.ratio === "1:1" ? [1080, 1080] : ST.ratio === "9:16" ? [1080, 1920] : [1080, 1350]; }
  function render() {
    var d = dims(); W = d[0]; H = d[1]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#061418"; ctx.fillRect(0, 0, W, H);
    TPL[ST.tpl].draw(ctx); drawLogo(ctx);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (built) render(); }); }

  /* ---------- controls ---------- */
  function range(label, slot, axis, min, max) { return '<label class="st-r"><span>' + label + '</span><input type="range" min="' + min + '" max="' + max + '" step="0.01" value="' + ST.pos[slot][axis] + '" data-pos="' + slot + '" data-axis="' + axis + '"></label>'; }
  function photoCtl(p) {
    var slot = p[0];
    return '<section class="grp"><h4>' + p[1] + '</h4><label class="st-file"><input type="file" accept="image/*" data-file="' + slot + '"><span>Add your image</span></label><p class="st-note">Or drop an image onto the preview. Sample photos already include the MA Sports Fans logo.</p><div class="samples">' +
      SAMPLES.map(function (s) { return '<button type="button" data-sample="' + slot + '" data-src="img/' + s + '.jpg" aria-label="Use the ' + s + ' sample photo"><img src="img/' + s + '.jpg" alt=""></button>'; }).join("") + "</div>" +
      range("Zoom", slot, "z", 1, 3) + range("Left / right", slot, "x", 0, 1) + range("Up / down", slot, "y", 0, 1) + "</section>";
  }
  function clubCtl(c) {
    var who = c[0];
    return '<section class="grp"><h4>' + c[1] + '</h4><div class="clubs" data-who="' + who + '">' + CLUBS.map(function (cl, i) { return '<button type="button" class="club' + (ST[who] === i && !ST.crest[who] ? " on" : "") + '" data-club="' + who + '" data-i="' + i + '" aria-label="' + esc(cl.n) + '" title="' + esc(cl.n) + '"><canvas width="112" height="112"></canvas></button>'; }).join("") + "</div>" +
      '<div class="row2"><label class="st-file sm"><input type="file" accept="image/*" data-crest="' + who + '"><span>Upload your own crest</span></label><button type="button" class="st-mini" data-clear-crest="' + who + '"' + (ST.crest[who] ? "" : " hidden") + ">Use club crest</button></div>" +
      '<label class="st-f"><span>Club name (optional)</span><input type="text" data-f="' + who + 'Name" value="' + esc(ST.f[who + "Name"]) + '" placeholder="' + esc(CLUBS[ST[who]].n) + '"></label></section>';
  }
  function fieldHtml(d) {
    var k = d[0], v = ST.f[k], t = d[2], h;
    if (t === "select") h = "<select data-f=\"" + k + '">' + d[3].map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v) === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    else if (t === "range") h = '<input type="range" min="0" max="100" step="1" data-f="' + k + '" value="' + (v === "" ? 50 : v) + '">';
    else if (t.indexOf("area") === 0) h = '<textarea rows="' + (t === "area11" ? 11 : t === "area8" ? 8 : 3) + '" data-f="' + k + '">' + esc(v) + "</textarea>";
    else h = '<input type="' + t + '" data-f="' + k + '" value="' + esc(v) + '"' + (t === "number" ? ' inputmode="numeric" min="0"' : "") + ">";
    return '<label class="st-f"><span>' + d[1] + "</span>" + h + "</label>";
  }
  function buildCtl() {
    var t = TPL[ST.tpl];
    ctl.innerHTML = (t.story ? '<button type="button" class="st-mini wide save" data-save="1">Save to the website</button><p class="st-note">Saved articles appear in the Home news carousel and the news ticker in this browser.</p>' : "") + (t.live ? '<button type="button" class="st-mini wide" data-fill="live">Fill from the live match</button>' : "") +
      t.photos.map(photoCtl).join("") + t.clubs.map(clubCtl).join("") +
      '<section class="grp"><h4>Details</h4>' + t.fields.map(fieldHtml).join("") + "</section>" +
      (t.story ? '<section class="grp"><h4>Saved articles</h4><div id="stSaved"></div></section>' : "") + '<section class="grp"><h4>Style</h4><div class="swatches" role="group" aria-label="Accent colour">' + SWATCHES.map(function (c) { return '<button type="button" class="sw' + (ST.accent === c ? " on" : "") + '" data-acc="' + c + '" aria-label="' + (c === "auto" ? "Use club colour" : "Accent " + c) + '" style="' + (c === "auto" ? "" : "background:" + c) + '">' + (c === "auto" ? "Club" : "") + "</button>"; }).join("") + "</div>" +
      '<label class="st-f"><span>Logo position</span><select data-logo><option value="br"' + (ST.logoPos === "br" ? " selected" : "") + '>Bottom right</option><option value="bl"' + (ST.logoPos === "bl" ? " selected" : "") + '>Bottom left</option><option value="tr"' + (ST.logoPos === "tr" ? " selected" : "") + '>Top right</option><option value="tl"' + (ST.logoPos === "tl" ? " selected" : "") + ">Top left</option></select></label></section>";
    $$(".club canvas", ctl).forEach(function (c) { var b = c.parentNode, g = c.getContext("2d"); crest(g, 56, 56, 100, CLUBS[+b.dataset.i], null); });
    root.classList.toggle("story", ST.tpl === "story"); if (t.story) renderSaved();
    $$("#stTabs button", root).forEach(function (b) { b.classList.toggle("on", b.dataset.tpl === ST.tpl); b.setAttribute("aria-pressed", b.dataset.tpl === ST.tpl); });
  }
  function loadImg(file, cb) {
    if (!file || !/^image\//.test(file.type)) { toast("Please choose an image file."); return; }
    var im = new Image(); im.onload = function () { cb(im); }; im.onerror = function () { toast("That image could not be read."); }; im.src = URL.createObjectURL(file);
  }
  function setPhoto(slot, im) { ST.photo[slot] = im; ST.pos[slot] = { x: 0.5, y: 0.5, z: 1 }; $$('[data-pos="' + slot + '"]', ctl).forEach(function (r) { r.value = r.dataset.axis === "z" ? 1 : 0.5; }); schedule(); }
  function toast(m) { if (window.__maf && window.__maf.toast) window.__maf.toast(m); }

  function wire() {
    ctl.addEventListener("input", function (e) {
      var t = e.target;
      if (t.dataset.f) { ST.f[t.dataset.f] = (t.type === "number" || t.type === "range") ? (t.value === "" ? "" : +t.value) : t.value; }
      else if (t.dataset.pos) { ST.pos[t.dataset.pos][t.dataset.axis] = +t.value; }
      else if (t.hasAttribute("data-logo")) { ST.logoPos = t.value; }
      schedule();
    });
    ctl.addEventListener("change", function (e) {
      var t = e.target;
      if (t.dataset.file) { var s = t.dataset.file; loadImg(t.files[0], function (im) { setPhoto(s, im); }); t.value = ""; }
      else if (t.dataset.crest) { var w = t.dataset.crest; loadImg(t.files[0], function (im) { ST.crest[w] = im; $$('.club[data-club="' + w + '"]', ctl).forEach(function (b) { b.classList.remove("on"); }); var cl = $('[data-clear-crest="' + w + '"]', ctl); if (cl) cl.hidden = false; schedule(); }); t.value = ""; }
    });
    ctl.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.club) { var w = b.dataset.club; ST[w] = +b.dataset.i; ST.crest[w] = null; $$('.club[data-club="' + w + '"]', ctl).forEach(function (o) { o.classList.toggle("on", o === b); }); var cl = $('[data-clear-crest="' + w + '"]', ctl); if (cl) cl.hidden = true; var ph = $('[data-f="' + w + 'Name"]', ctl); if (ph) ph.placeholder = CLUBS[ST[w]].n; schedule(); }
      else if (b.dataset.sample) { var slot = b.dataset.sample, im = new Image(); im.onload = function () { setPhoto(slot, im); }; im.src = b.dataset.src; }
      else if (b.dataset.acc) { ST.accent = b.dataset.acc; $$(".sw", ctl).forEach(function (o) { o.classList.toggle("on", o === b); }); schedule(); }
      else if (b.dataset.save) { saveArticle(); }
      else if (b.dataset.del) { removeArticle(b.dataset.del); }
      else if (b.dataset.clearCrest) { var w2 = b.dataset.clearCrest; ST.crest[w2] = null; b.hidden = true; $$('.club[data-club="' + w2 + '"]', ctl).forEach(function (o) { o.classList.toggle("on", +o.dataset.i === ST[w2]); }); schedule(); }
      else if (b.dataset.fill === "live") { var lv = (api.live && api.live()) || { min: 63 }; ST.home = 0; ST.away = 9; ST.crest.home = ST.crest.away = null; ST.f.status = "LIVE"; ST.f.liveMin = lv.min + "'"; ST.f.hsc = 1; ST.f.asc = 1; ST.f.homeName = ST.f.awayName = ""; ST.f.hScorers = "Moyo 23'"; ST.f.aScorers = "Phiri 58'"; ST.f.comp = "Premier Fan League"; buildCtl(); schedule(); toast("Filled in from the live match."); }
    });
    $("#stTabs", root).addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; ST.tpl = b.dataset.tpl; buildCtl(); schedule(); });
    $(".st-ratio", root).addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; ST.ratio = b.dataset.ratio; $$(".st-ratio button", root).forEach(function (o) { o.classList.toggle("on", o === b); }); schedule(); });
    $("#stClose", root).addEventListener("click", close);
    $("#stExport", root).addEventListener("click", exportJpg);
    var stage = $("#stStage", root);
    ["dragenter", "dragover"].forEach(function (n) { stage.addEventListener(n, function (e) { e.preventDefault(); stage.classList.add("drop"); }); });
    ["dragleave", "drop"].forEach(function (n) { stage.addEventListener(n, function (e) { e.preventDefault(); stage.classList.remove("drop"); }); });
    stage.addEventListener("drop", function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f && TPL[ST.tpl].photos.length) loadImg(f, function (im) { setPhoto("a", im); }); });
  }


  /* ---------- saved articles (this browser) ---------- */
  var KEY = "maf.articles", mem = [];
  function readSaved() { try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return mem.slice(); } }
  function writeSaved(a) { mem = a.slice(); try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
  function renderSaved() {
    var box = $("#stSaved", root); if (!box) return; var a = readSaved();
    box.innerHTML = a.length ? a.map(function (r) { return '<div class="sv"><img alt="" src="' + esc(r.img) + '"><span>' + esc(r.title) + '</span><button type="button" class="st-mini" data-del="' + esc(r.id) + '">Remove</button></div>'; }).join("") : '<p class="st-note">Nothing saved yet.</p>';
  }
  function shrink(im) {
    var k = Math.min(1, 1000 / Math.max(im.naturalWidth || im.width, 1)), c = document.createElement("canvas");
    c.width = Math.round((im.naturalWidth || im.width) * k); c.height = Math.round((im.naturalHeight || im.height) * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.8);
  }
  function saveArticle() {
    var f = ST.f; if (!(f.title || "").trim()) { toast("Add a title first."); return; }
    if (!ST.photo.a) { toast("Add the article picture first."); return; }
    var d = new Date(), rec = { id: "a" + d.getTime(), title: f.title.trim(), summary: autoSummary(), body: (f.article || "").split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean), img: shrink(ST.photo.a), date: d.getDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()] };
    if (!rec.body.length) rec.body = [rec.summary];
    var all = [rec].concat(readSaved()).slice(0, 12), ok = writeSaved(all);
    var pr = api.onSave && api.onSave(rec); renderSaved();
    if (pr && pr.then) pr.then(function (stored) { if (stored) { writeSaved(readSaved().filter(function (r) { return r.id !== rec.id; })); renderSaved(); toast("Saved to the shared fan database."); } });
    toast(ok ? "Saved. It is now in the Home news carousel and the ticker." : "Added for this visit, but this browser would not keep it.");
  }
  function removeArticle(id) { writeSaved(readSaved().filter(function (r) { return r.id !== id; })); if (api.onRemove) api.onRemove(id); renderSaved(); }

  /* ---------- export ---------- */
  function exportJpg() {
    render();
    cv.toBlob(function (blob) {
      if (!blob) { toast("The image could not be created."); return; }
      var name = "masportsfans-" + ST.tpl + "-" + Date.now() + ".jpg";
      if (dl) {
        dl.save({ filename: name, data: blob }).then(function () { toast("Your JPEG is saved."); }).catch(function (err) {
          var c = err && err.code; if (c === "declined") return;
          if (c === "unavailable" || c === "host_unavailable" || c === "not_granted" || c === "capability_disabled" || c === "capability_removed") preview(blob); else toast("Could not save: " + ((err && err.message) || "please try again."));
        });
      } else preview(blob);
    }, "image/jpeg", 0.92);
  }
  function preview(blob) {
    var url = URL.createObjectURL(blob), box = document.createElement("div"); box.className = "st-prev";
    box.innerHTML = '<div class="st-prev-in"><p>Press and hold the image (or right-click it) to save your JPEG.</p><img alt="Your finished graphic" src="' + url + '"><button type="button" class="btn sm">Done</button></div>';
    root.appendChild(box); $("button", box).addEventListener("click", function () { box.remove(); URL.revokeObjectURL(url); }); $("button", box).focus();
  }

  /* ---------- open / close ---------- */
  function build() {
    root = document.createElement("div"); root.className = "studio"; root.id = "studio"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Graphic studio");
    root.innerHTML = '<div class="st-top"><div class="st-tabs" id="stTabs">' + TEMPLATES.map(function (t) { return '<button type="button" data-tpl="' + t.id + '">' + t.title + "</button>"; }).join("") + '</div><div class="st-right"><div class="st-ratio" role="group" aria-label="Shape"><button type="button" data-ratio="4:5" class="on">4:5</button><button type="button" data-ratio="1:1">1:1</button><button type="button" data-ratio="9:16">9:16</button></div>' +
      '<button type="button" class="btn sm" id="stExport"><svg class="ic" aria-hidden="true"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg> Export JPEG</button><button type="button" class="st-x" id="stClose" aria-label="Close studio"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button></div></div>' +
      '<div class="st-body"><div class="st-ctl" id="stCtl"></div><div class="st-stage" id="stStage"><canvas id="stCanvas" aria-label="Preview of your graphic"></canvas></div></div>';
    document.body.appendChild(root);
    cv = $("#stCanvas", root); ctx = cv.getContext("2d"); ctl = $("#stCtl", root);
    wire(); built = true;
  }
  function open(id) {
    if (!built) build();
    if (id && TPL[id]) ST.tpl = id;
    buildCtl(); lastFocus = document.activeElement; root.classList.add("show"); render();
    if (document.fonts && document.fonts.load) Promise.all(['italic 900 80px "Barlow Condensed"', '900 80px "Barlow Condensed"', '800 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '600 40px "Barlow"', '500 80px "Barlow Condensed"', '600 40px "Barlow Condensed"'].map(function (f) { return document.fonts.load(f).catch(function () {}); })).then(schedule);
    if (!dl && window.claude && window.claude.use) { try { window.claude.use("downloads").then(function (d) { dl = d || null; }).catch(function () {}); } catch (e) {} }
    setTimeout(function () { var b = $("#stTabs button.on", root); if (b) b.focus({ preventScroll: true }); }, 120);
  }
  function close() { if (!root) return; root.classList.remove("show"); var p = $(".st-prev", root); if (p) p.remove(); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  function isOpen() { return !!root && root.classList.contains("show"); }

  var api = { saved: readSaved, templates: TEMPLATES, open: open, close: close, isOpen: isOpen, live: null, _state: ST };
  window.MAFStudio = api;
  if (window.claude && window.claude.use) { try { window.claude.use("downloads").then(function (d) { dl = d || null; }).catch(function () {}); } catch (e) {} }
})();
