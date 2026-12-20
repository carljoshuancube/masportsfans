# masportsfans
Sports Entertainment

MA Sports Fans is a landscape, slide-deck style website for watch parties, news, scores, the fan shop and live commentary.

## Files
- `index.html` the site (slides, carousels, tickers, login demo)
- `studio.js`, `studio.css` the graphic studio: score cards, goal alerts, team sheets, formations, memes and Instagram article stories, exported as JPEG with the MA Sports Fans logo
- `img/`, `media/` thumbnails, logo and hero videos

## Run it
Serve the folder with any static server, for example `python3 -m http.server`, then open `index.html`.

## Notes
- Demo login: username `Fans`, password `fans`.
- Articles saved in the studio are kept in the visitor's browser (localStorage) and appear in the Home news carousel and the news ticker.
- Live soccer headlines load from `/api/soccer` when the page is hosted beside that route, or from `window.MAF_FEED_URL`. Otherwise sample news is shown.

## Fan database and dashboard (Neon Postgres)

The site stores fan accounts, wallet balances, loyalty points, tickets, shop orders, fan wall posts and shared articles in a Neon Postgres database, served by serverless functions in `api/`.

**Set up**

1. Create a Neon project and run `db/schema.sql` in its SQL editor.
2. Deploy this repo to Vercel (the `api/` folder becomes `/api/*`).
3. In the Vercel project settings add these environment variables (see `.env.example`):
   - `DATABASE_URL` is the pooled Neon connection string.
   - `SESSION_SECRET` is any random string of 16 or more characters, for example `openssl rand -hex 32`.
   - `DEMO_TOPUP=off` switches off the free wallet top-up buttons once you take real payments.
4. Never commit a real connection string. `.env*` files are git-ignored.

**What it does**

| Endpoint | Purpose |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Sign up and log in. Passwords are hashed with scrypt, sessions are signed tokens. |
| `GET /api/me` | Dashboard data: wallet, points, tickets, activity, weekly bars. |
| `POST /api/tickets`, `POST /api/orders` | Book events and buy merchandise. Prices come from `api/_catalog.json`, never from the browser. Wallet and points update in one atomic statement. |
| `POST /api/wallet/topup` | Demo top-up of $10, $20, $50 or $100. |
| `GET/POST /api/posts`, `POST /api/posts/:id/like`, `DELETE /api/posts/:id` | Fan wall. |
| `GET/POST /api/articles`, `DELETE /api/articles/:id` | Articles saved from the Live Commentary studio, shared with every visitor. |
| `GET /api/leaderboard`, `GET /api/admin/stats` | Top fans by points, and totals for admins. |

Keep `api/_catalog.json` in step with the `EVENTS` and `SHOP` lists in `index.html`.

When the API cannot be reached (for example the claude.ai artifact preview), the site falls back to the local demo login `Fans` / `fans`.
