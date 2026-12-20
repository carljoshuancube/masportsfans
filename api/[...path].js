const { neon } = require("@neondatabase/serverless");
const { createApp } = require("./_app");

let app;
function get() {
  if (!app) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    app = createApp(neon(process.env.DATABASE_URL), process.env);
  }
  return app;
}

module.exports = async (req, res) => {
  const origin = process.env.ALLOWED_ORIGIN;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  res.setHeader("Cache-Control", "no-store");
  let out;
  try {
    const path = new URL(req.url, "http://x").pathname.replace(/^\/api/, "");
    out = await get()(req.method, path, req.headers, req.body, req.headers["x-forwarded-for"]);
  } catch (e) {
    console.error(e); out = { status: 500, json: { error: "The server is not set up yet." } };
  }
  res.statusCode = out.status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(out.json));
};
