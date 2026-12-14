# Portfolio API (Express + MongoDB)

Stores the portfolio content, the admin login and uploaded pictures/CV so edits made in `/admin.html`
appear on the live site without touching GitHub.

## Endpoints
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/content` | public | Site content (the website loads this) |
| POST | `/api/login` | — | `{ password }` → 12 h token (10 tries / 15 min) |
| PUT | `/api/content` | token | Save content |
| POST | `/api/upload` | token | Upload JPG/PNG/WebP/PDF (≤ 4 MB) → `{ url }` |
| GET | `/api/files/:id` | public | Serve an uploaded file |

## Deploy (Render example)
1. **MongoDB Atlas:** create a free cluster, a database user, and allow network access (`0.0.0.0/0` is fine for Render's free tier). Copy the connection string.
2. **Render → New → Web Service** from this repo: root directory `server`, build `npm install`, start `npm start`.
3. Set these **environment variables** (never commit them):
   - `MONGODB_URI` — the Atlas connection string
   - `ADMIN_PASSWORD` — your admin password (10+ characters)
   - `JWT_SECRET` — a long random string (16+ characters)
   - `ALLOWED_ORIGINS` — `https://shafalbhatta.com.np,https://www.shafalbhatta.com.np`
4. Copy the service URL (e.g. `https://portfolio-api.onrender.com`) into `js/config.js`:
   ```js
   window.PORTFOLIO_API = 'https://portfolio-api.onrender.com';
   ```
   Commit and push. Open `/admin.html`, sign in with `ADMIN_PASSWORD`, edit, click **Save to website**.

Notes: Render's free tier sleeps when idle, so the first request after a pause can take ~30 s. Visitors still
see the site instantly because it shows the last-known content and refreshes in the background. If
`PORTFOLIO_API` is empty the site runs fully static from `js/content.js`.

## Local run / tests
```bash
cd server && cp .env.example .env   # fill in values
npm install && npm start
npm test                            # uses an in-memory MongoDB
```
