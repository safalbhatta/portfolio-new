# Portfolio API — Cloudflare Worker (free, no card)

Stores the site content, admin login and uploaded pictures/CV in one Workers KV namespace, so edits made in
`/admin.html` go live without touching GitHub. Runs on Cloudflare's free plan (100,000 requests/day).

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/content` | public | Content the website loads |
| POST | `/api/login` | — | `{ password }` → 12 h token (10 tries / 15 min per IP) |
| PUT | `/api/content` | token | Save content |
| POST | `/api/upload` | token | JPG/PNG/WebP/PDF ≤ 4 MB → `{ url }` |
| GET | `/api/files/:id` | public | Serve an uploaded file |

## Deploy
```bash
cd worker
npm install
npx wrangler login                    # opens the browser to sign in to Cloudflare
npx wrangler deploy                   # creates the KV namespace automatically
npx wrangler secret put ADMIN_PASSWORD   # type your admin password (10+ chars)
npx wrangler secret put JWT_SECRET       # type a long random string (32+ chars)
```
`deploy` prints the API URL, e.g. `https://portfolio-api.<your-subdomain>.workers.dev`.
Put it in `js/config.js` (`window.PORTFOLIO_API = '...'`), commit and push.

If `deploy` does not create the KV namespace on your Wrangler version, run
`npx wrangler kv namespace create PORTFOLIO` and add the printed `id = "..."` under `[[kv_namespaces]]` in `wrangler.toml`.

## Notes
- Edit `ALLOWED_ORIGINS` in `wrangler.toml` if your site is served from another address, then redeploy.
- Optional: serve the API on your own domain by adding a route for `shafalbhatta.com.np/api/*` in the Cloudflare dashboard (Workers → portfolio-api → Settings → Domains & Routes), and use `https://shafalbhatta.com.np` as `PORTFOLIO_API`.
- Local test: `npm test` (mocked KV). Local run: create `.dev.vars` with `ADMIN_PASSWORD=...` and `JWT_SECRET=...`, then `npm run dev`.
