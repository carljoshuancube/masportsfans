// MA Sports Fans API. Plain Node, one function. `sql` is a Neon tagged-template client.
const crypto = require("crypto");
const catalog = require("./_catalog.json");

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = (m) => new HttpError(400, m);

/* ---------- passwords and session tokens ---------- */
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return "scrypt$" + salt.toString("hex") + "$" + crypto.scryptSync(pw, salt, 64).toString("hex");
}
function checkPassword(pw, stored) {
  const p = String(stored || "").split("$");
  if (p.length !== 3 || p[0] !== "scrypt") return false;
  const want = Buffer.from(p[2], "hex"), got = crypto.scryptSync(pw, Buffer.from(p[1], "hex"), want.length);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
const b64 = (b) => Buffer.from(b).toString("base64url");
function sign(secret, fanId, days) {
  const body = b64(JSON.stringify({ sub: fanId, exp: Math.floor(Date.now() / 1000) + days * 86400 }));
  return body + "." + crypto.createHmac("sha256", secret).update(body).digest("base64url");
}
function verify(secret, token) {
  const [body, mac] = String(token || "").split(".");
  if (!body || !mac) return null;
  const good = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try { const p = JSON.parse(Buffer.from(body, "base64url").toString()); return p.exp > Date.now() / 1000 ? p.sub : null; } catch (e) { return null; }
}

/* ---------- helpers ---------- */
const money = (n) => Math.round(n * 100) / 100;
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
function ticketCode() { const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = crypto.randomBytes(6); let s = ""; for (let i = 0; i < 3; i++) s += c[b[i] % c.length]; return "MAF-" + s + "-" + (100 + (b[3] * 256 + b[4]) % 900); }
const zonesFor = (ev) => ev.price ? [["General", ev.price], ["Fan Zone", ev.price + 10], ["VIP lounge", ev.price + 35]] : [["RSVP", 0]];

function createApp(sql, env) {
  const secret = env.SESSION_SECRET;
  const need = () => { if (!secret || secret.length < 16) throw new HttpError(500, "SESSION_SECRET is not set"); };

  const fanOut = (f) => ({ id: f.id, username: f.username, displayName: f.display_name, team: f.favourite_team, city: f.city, balance: Number(f.wallet_balance), points: f.loyalty_points, isAdmin: f.is_admin });

  async function me(fanId) {
    const [fans, tickets, activity, week] = await Promise.all([
      sql`SELECT * FROM fans WHERE id = ${fanId}`,
      sql`SELECT code, event_title, event_when, venue, zone, qty FROM tickets WHERE fan_id = ${fanId} ORDER BY created_at DESC LIMIT 20`,
      sql`SELECT kind, text, points, amount, created_at FROM activity WHERE fan_id = ${fanId} ORDER BY created_at DESC LIMIT 20`,
      sql`SELECT to_char(d, 'Dy') AS day, COALESCE(c.n, 0)::int AS n FROM generate_series(current_date - 6, current_date, '1 day') d
          LEFT JOIN (SELECT created_at::date AS dd, count(*) AS n FROM activity WHERE fan_id = ${fanId} AND created_at >= current_date - 6 GROUP BY 1) c ON c.dd = d::date ORDER BY d`
    ]);
    if (!fans.length) throw new HttpError(401, "Please log in again");
    return {
      fan: fanOut(fans[0]),
      tickets: tickets.map((t) => ({ id: t.code, event: t.event_title, when: t.event_when, venue: t.venue, zone: t.zone, qty: t.qty })),
      activity: activity.map((a) => ({ kind: a.kind, text: a.text, points: a.points, amount: a.amount == null ? null : Number(a.amount), at: a.created_at })),
      week: week.map((w) => [w.day, w.n])
    };
  }

  const routes = {
    "POST /auth/login": async ({ body, ip }) => {
      need(); const u = clean(body.username, 40), p = String(body.password || "").slice(0, 200);
      if (!u || !p) throw bad("Enter your username and password.");
      const r = await sql`SELECT id, password_hash FROM fans WHERE lower(username) = lower(${u})`;
      if (!r.length || !checkPassword(p, r[0].password_hash)) throw new HttpError(401, "That username or password is not right.");
      return { token: sign(secret, r[0].id, 30), me: await me(r[0].id) };
    },
    "POST /auth/register": async ({ body }) => {
      need(); const u = clean(body.username, 24), p = String(body.password || ""), dn = clean(body.displayName, 40) || u;
      if (!/^[A-Za-z0-9_]{3,24}$/.test(u)) throw bad("Usernames use 3 to 24 letters, numbers or underscores.");
      if (p.length < 6 || p.length > 72) throw bad("Passwords need 6 to 72 characters.");
      const taken = await sql`SELECT 1 FROM fans WHERE lower(username) = lower(${u})`;
      if (taken.length) throw new HttpError(409, "That username is taken.");
      const r = await sql`INSERT INTO fans (username, display_name, password_hash, favourite_team, city) VALUES (${u}, ${dn}, ${hashPassword(p)}, ${clean(body.team, 60) || null}, ${clean(body.city, 60) || null})
        ON CONFLICT DO NOTHING RETURNING id`;
      if (!r.length) throw new HttpError(409, "That username is taken.");
      await sql`UPDATE fans SET loyalty_points = 100 WHERE id = ${r[0].id}`;
      await sql`INSERT INTO activity (fan_id, kind, text, points) VALUES (${r[0].id}, 'welcome', 'Joined MA Sports Fans', 100)`;
      return { token: sign(secret, r[0].id, 30), me: await me(r[0].id) };
    },
    "GET /me": async ({ fanId }) => me(fanId),

    "POST /tickets": async ({ body, fanId }) => {
      const ev = catalog.events[body.event | 0], qty = body.qty | 0;
      if (!ev || qty < 1 || qty > 10) throw bad("That booking is not valid.");
      const z = zonesFor(ev)[body.zone | 0]; if (!z) throw bad("Pick a ticket zone.");
      const total = money(z[1] * qty), pts = Math.round(total * 5) + (total ? 0 : 30), code = ticketCode();
      const text = (total ? "Booked " : "RSVP for ") + ev.title, ref = String(body.event | 0);
      const r = await sql`WITH upd AS (UPDATE fans SET wallet_balance = wallet_balance - ${total}, loyalty_points = loyalty_points + ${pts} WHERE id = ${fanId} AND wallet_balance >= ${total} RETURNING id),
        t AS (INSERT INTO tickets (fan_id, event_ref, event_title, event_when, venue, zone, qty, total, code) SELECT id, ${ref}, ${ev.title}, ${ev.when}, ${ev.venue}, ${z[0]}, ${qty}, ${total}, ${code} FROM upd RETURNING 1),
        a AS (INSERT INTO activity (fan_id, kind, text, points, amount) SELECT id, 'ticket', ${text}, ${pts}, ${total ? -total : null} FROM upd RETURNING 1)
        SELECT count(*)::int AS ok FROM upd`;
      if (!r[0].ok) throw new HttpError(402, "Your wallet balance is too low for this booking.");
      return { me: await me(fanId) };
    },
    "POST /orders": async ({ body, fanId }) => {
      const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [], lines = [];
      let total = 0;
      for (const it of items) { const p = catalog.shop[it.i | 0], q = it.q | 0; if (!p || q < 1 || q > 20) throw bad("That order is not valid."); lines.push({ name: p.name, price: p.price, qty: q }); total += p.price * q; }
      if (!lines.length) throw bad("Your cart is empty.");
      total = money(total); const pts = Math.round(total * 5), n = lines.reduce((a, l) => a + l.qty, 0);
      const r = await sql`WITH upd AS (UPDATE fans SET wallet_balance = wallet_balance - ${total}, loyalty_points = loyalty_points + ${pts} WHERE id = ${fanId} AND wallet_balance >= ${total} RETURNING id),
        o AS (INSERT INTO orders (fan_id, items, total, points_earned) SELECT id, ${JSON.stringify(lines)}::jsonb, ${total}, ${pts} FROM upd RETURNING 1),
        a AS (INSERT INTO activity (fan_id, kind, text, points, amount) SELECT id, 'shop', ${"Fan shop order (" + n + " items)"}, ${pts}, ${-total} FROM upd RETURNING 1)
        SELECT count(*)::int AS ok FROM upd`;
      if (!r[0].ok) throw new HttpError(402, "Your wallet balance is too low for this order.");
      return { me: await me(fanId) };
    },
    "POST /wallet/topup": async ({ body, fanId }) => {
      if (env.DEMO_TOPUP === "off") throw new HttpError(403, "Top-ups are switched off.");
      const a = Number(body.amount); if (![10, 20, 50, 100].includes(a)) throw bad("Choose $10, $20, $50 or $100.");
      await sql`WITH u AS (UPDATE fans SET wallet_balance = wallet_balance + ${a} WHERE id = ${fanId} RETURNING id)
        INSERT INTO activity (fan_id, kind, text, points, amount) SELECT id, 'wallet', 'Wallet top-up', 0, ${a} FROM u`;
      return { me: await me(fanId) };
    },

    "GET /posts": async ({ fanId }) => {
      const rows = await sql`SELECT p.id, p.body, p.likes, p.created_at, f.display_name, f.favourite_team,
          (${fanId}::uuid IS NOT NULL AND EXISTS (SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.fan_id = ${fanId})) AS liked, (p.fan_id = ${fanId}) AS mine
        FROM fan_posts p JOIN fans f ON f.id = p.fan_id ORDER BY p.created_at DESC LIMIT 30`;
      return { posts: rows.map((r) => ({ id: r.id, text: r.body, likes: r.likes, at: r.created_at, author: r.display_name, team: r.favourite_team, liked: !!r.liked, mine: !!r.mine })) };
    },
    "POST /posts": async ({ body, fanId }) => {
      const text = clean(body.text, 400); if (!text) throw bad("Write something first.");
      const recent = await sql`SELECT count(*)::int AS n FROM fan_posts WHERE fan_id = ${fanId} AND created_at > now() - interval '1 hour'`;
      if (recent[0].n >= 10) throw new HttpError(429, "That is 10 posts in an hour. Try again later.");
      const r = await sql`INSERT INTO fan_posts (fan_id, body) VALUES (${fanId}, ${text}) RETURNING id`;
      await sql`INSERT INTO activity (fan_id, kind, text, points) VALUES (${fanId}, 'post', 'Posted on the fan wall', 5)`;
      await sql`UPDATE fans SET loyalty_points = loyalty_points + 5 WHERE id = ${fanId}`;
      return { id: r[0].id, me: await me(fanId) };
    },
    "POST /posts/:id/like": async ({ params, fanId }) => {
      const r = await sql`WITH ins AS (INSERT INTO post_likes (post_id, fan_id) VALUES (${params.id}, ${fanId}) ON CONFLICT DO NOTHING RETURNING 1)
        UPDATE fan_posts SET likes = likes + (SELECT count(*) FROM ins)::int WHERE id = ${params.id} RETURNING likes`;
      if (!r.length) throw new HttpError(404, "Post not found.");
      return { likes: r[0].likes };
    },
    "DELETE /posts/:id": async ({ params, fanId }) => {
      const r = await sql`DELETE FROM fan_posts p WHERE p.id = ${params.id} AND (p.fan_id = ${fanId} OR EXISTS (SELECT 1 FROM fans WHERE id = ${fanId} AND is_admin)) RETURNING 1`;
      if (!r.length) throw new HttpError(404, "Post not found.");
      return { ok: true };
    },
    "GET /leaderboard": async () => {
      const rows = await sql`SELECT display_name, favourite_team, loyalty_points FROM fans ORDER BY loyalty_points DESC, created_at LIMIT 10`;
      return { fans: rows.map((r) => ({ name: r.display_name, team: r.favourite_team, points: r.loyalty_points })) };
    },

    "GET /articles": async () => {
      const rows = await sql`SELECT a.id, a.title, a.summary, a.body, a.image, a.created_at, f.display_name FROM articles a LEFT JOIN fans f ON f.id = a.fan_id WHERE a.published ORDER BY a.created_at DESC LIMIT 12`;
      return { articles: rows.map((r) => ({ id: r.id, title: r.title, summary: r.summary, body: r.body, image: r.image, at: r.created_at, author: r.display_name })) };
    },
    "POST /articles": async ({ body, fanId }) => {
      const title = clean(body.title, 140), summary = clean(body.summary, 400), image = String(body.image || "");
      const paras = (Array.isArray(body.body) ? body.body : []).slice(0, 20).map((p) => clean(p, 2000)).filter(Boolean);
      if (!title || !summary) throw bad("An article needs a title and a summary.");
      if (image && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > 450000)) throw bad("The picture must be a JPEG under about 330 KB.");
      const r = await sql`INSERT INTO articles (fan_id, title, summary, body, image) VALUES (${fanId}, ${title}, ${summary}, ${JSON.stringify(paras.length ? paras : [summary])}::jsonb, ${image || null}) RETURNING id`;
      await sql`INSERT INTO activity (fan_id, kind, text, points) VALUES (${fanId}, 'article', ${"Shared the article: " + title.slice(0, 60)}, 25)`;
      await sql`UPDATE fans SET loyalty_points = loyalty_points + 25 WHERE id = ${fanId}`;
      return { id: r[0].id, me: await me(fanId) };
    },
    "DELETE /articles/:id": async ({ params, fanId }) => {
      const r = await sql`DELETE FROM articles a WHERE a.id = ${params.id} AND (a.fan_id = ${fanId} OR EXISTS (SELECT 1 FROM fans WHERE id = ${fanId} AND is_admin)) RETURNING 1`;
      if (!r.length) throw new HttpError(404, "Article not found.");
      return { ok: true };
    },

    "GET /admin/stats": async ({ fanId }) => {
      const a = await sql`SELECT is_admin FROM fans WHERE id = ${fanId}`; if (!a[0] || !a[0].is_admin) throw new HttpError(403, "Admins only.");
      const r = await sql`SELECT (SELECT count(*) FROM fans)::int AS fans, (SELECT count(*) FROM tickets)::int AS tickets, (SELECT coalesce(sum(total),0) FROM tickets)::float AS ticket_sales,
        (SELECT count(*) FROM orders)::int AS orders, (SELECT coalesce(sum(total),0) FROM orders)::float AS shop_sales, (SELECT count(*) FROM fan_posts)::int AS posts, (SELECT count(*) FROM articles)::int AS articles,
        (SELECT count(*) FROM fans WHERE created_at > now() - interval '7 days')::int AS new_fans_7d`;
      return r[0];
    }
  };
  const PUBLIC = new Set(["POST /auth/login", "POST /auth/register", "GET /leaderboard", "GET /articles"]);
  const OPTIONAL_AUTH = new Set(["GET /posts"]);

  function match(method, path) {
    const parts = path.split("/").filter(Boolean);
    for (const key of Object.keys(routes)) {
      const [m, pat] = key.split(" "); if (m !== method) continue;
      const pp = pat.split("/").filter(Boolean); if (pp.length !== parts.length) continue;
      const params = {}; let ok = true;
      pp.forEach((s, i) => { if (s[0] === ":") params[s.slice(1)] = parts[i]; else if (s !== parts[i]) ok = false; });
      if (ok) return { key, params };
    }
    return null;
  }

  return async function handle(method, path, headers, body, ip) {
    try {
      const m = match(method, path); if (!m) throw new HttpError(404, "Not found");
      if (m.params.id && !/^[0-9a-f-]{36}$/i.test(m.params.id)) throw bad("That id is not valid.");
      let fanId = null;
      if (!PUBLIC.has(m.key)) {
        need(); const h = String(headers.authorization || ""), tok = h.startsWith("Bearer ") ? h.slice(7) : "";
        fanId = verify(secret, tok);
        if (!fanId && !OPTIONAL_AUTH.has(m.key)) throw new HttpError(401, "Please log in.");
      }
      return { status: 200, json: await routes[m.key]({ body: body && typeof body === "object" ? body : {}, fanId, params: m.params, ip }) };
    } catch (e) {
      if (e instanceof HttpError) return { status: e.status, json: { error: e.message } };
      console.error(e);
      return { status: 500, json: { error: "Something went wrong on our side." } };
    }
  };
}
module.exports = { createApp, hashPassword, checkPassword, sign, verify };
