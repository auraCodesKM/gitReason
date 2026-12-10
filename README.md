<div align="center">

<img src="client/public/favicon.svg" alt="GitReason logo" width="120">

# GitReason

**Paste a GitHub repository. Get its architecture explained, drawn and simulated,<br>with every node checked against the real file tree.**

![Node.js 22](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![Express 4](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white) ![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white) ![Mongoose 9](https://img.shields.io/badge/Mongoose-9-880000?style=flat-square&logo=mongoose&logoColor=white) ![React 18](https://img.shields.io/badge/React-18-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white) ![D3 force graph](https://img.shields.io/badge/D3-force%20graph-F9A03C?style=flat-square&logo=d3&logoColor=white) ![Mermaid 11](https://img.shields.io/badge/Mermaid-11-FF3670?style=flat-square&logo=mermaid&logoColor=white) ![Gemini API](https://img.shields.io/badge/Gemini-API-8E75B2?style=flat-square&logo=googlegemini&logoColor=white) ![Vercel live](https://img.shields.io/badge/Vercel-live-000000?style=flat-square&logo=vercel&logoColor=white)

<a href="https://git-reason.vercel.app/demo.mp4">
  <img src="docs/images/demo.webp" alt="GitReason demo: paste a repository, watch the analysis, explore the system design and graph" width="900">
</a>

**[Try it live](https://git-reason.vercel.app)** &nbsp;·&nbsp; [Watch in HD with sound](https://git-reason.vercel.app/demo.mp4) &nbsp;·&nbsp; [Run it locally](#quickstart) &nbsp;·&nbsp; [API](#api)

</div>

## Why

Joining an unfamiliar codebase means hours of clicking through folders. An AI summary helps, but a diagram is only useful
if every box in it points at something real. GitReason asks the model for the map, then **checks the map against the
repository** before showing it.

## Features

<table>
<tr>
<td width="50%" valign="top">

### Live system design

The **HLD** tab turns the repository into a running design. Raise the traffic, crash a part, find where it breaks.

<img src="docs/images/system-design.webp" alt="System design tab simulating an AI backend under load">

</td>
<td width="50%" valign="top">

### Verified dependency graph

Click a node for its source, dependencies and blast radius. Every node is a real file or folder.

<img src="docs/images/graph.webp" alt="Dependency graph with the RAG Engine node selected">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Plain-English architecture

What the project does, its layers and how they connect, next to a diagram and the file tree.

<img src="docs/images/explanation.webp" alt="Architecture tab explaining the GitReason repository">

</td>
<td width="50%" valign="top">

### A dashboard that remembers

Saved analyses, GitHub activity and language breakdown for every repository you have analysed.

<img src="docs/images/dashboard.webp" alt="Dashboard with saved analyses and GitHub activity">

</td>
</tr>
</table>

Also:

- **Public and private repositories.** Public ones need no sign-in; private ones use GitHub OAuth.
- **Live progress.** Every step streams to the browser over Server-Sent Events.
- **AI systems understood.** Agents, models, vector stores, rerankers and tools get their own component types.
- **Knowledge tab.** Attach design docs and diagrams (PDF, PNG, JPG, Markdown, text) to an analysis.
- **Your own Gemini key.** Validated when you save it, stored encrypted, never sent back to the browser.
- **No repeat work.** If the repository has not changed, the saved analysis is returned without calling the model.

## Architecture

![Isometric architecture diagram: the browser calls one Vercel project holding the React build and a five-layer Express server, which talks to GitHub, Gemini and MongoDB Atlas](docs/images/architecture.webp)

Dependencies point one way: routes → middleware → controllers → services → models, one folder per feature (`auth`,
`users`, `analyses`, `uploads`). Services know nothing about HTTP. Outbound calls live only in `integrations/`.

**The part that matters is step 4.** Language models invent file names. GitReason validates every node against the real
tree, sends the list of mistakes back for correction (up to 3 attempts), and prunes anything still wrong.

## Numbers

Measured on the live site, 10 December 2026, from India. Server functions run in Washington, D.C.

| Full analysis | Files read | Graph | Time |
|---|--:|--:|--:|
| [`tiangolo/typer`](https://github.com/tiangolo/typer) | 917 | 8 nodes | **10.4 s** |
| [`pallets/flask`](https://github.com/pallets/flask) | 278 | 13 nodes | **11.6 s** |
| [`sindresorhus/ky`](https://github.com/sindresorhus/ky) | 125 | 17 nodes | **13.3 s** |
| [`expressjs/express`](https://github.com/expressjs/express) | 284 | 9 nodes | **15.1 s** |
| [`auraCodesKM/gitReason`](https://github.com/auraCodesKM/gitReason) | 240 | 19 nodes | **18.5 s** |

<sub>One run each, so expect variation; almost all of the time is Gemini. "Files read" counts file-tree entries after noise filtering.</sub>

| | Result |
|---|---|
| Graph nodes pointing at a missing file | **0 of 66** across those five repositories (enforced by validation) |
| Page load (Lighthouse, desktop) | **91** performance · **96** accessibility · **100** best practices |
| First / largest contentful paint | **0.9 s** / **1.3 s** |
| Landing page, time to response | **141 ms** median of 10 |
| API, time to response | **391 ms** median of 10; about 5 s for the first call after idle |
| Automated tests | **53 / 53** passing in 3.5 s |
| Postman suite | **34 / 34** assertions over 25 requests |
| Surface | **21** endpoints · **4** collections · **3** server dependencies |

## Security

- **Sign-in:** GitHub OAuth with opaque `HttpOnly` session cookies. MongoDB stores only the SHA-256 of the cookie value.
- **Secrets:** GitHub tokens and Gemini keys are encrypted at rest with AES-256-GCM, and never logged.
- **Ownership:** every query filters by owner, so another user's record returns 404, not 403.
- **Uploads:** 4 MB, 20 per analysis, and the bytes must match the extension. Served as attachments with `nosniff`.
- **Privacy:** Gemini sees the filtered file tree, the start of the README and dependency names. **Never source code.**

## Tech stack

| Layer | Used |
|---|---|
| Client | React 18, React Router 7, Vite 8, D3 (force, zoom, drag), Mermaid, Shiki, [Breakscale](https://github.com/workersio/breakscale) (MIT) |
| Server | Node.js 22, Express 4, Mongoose 9, Multer 2, Server-Sent Events |
| Data | MongoDB Atlas |
| AI | Google Gemini (`generateContent`); model set by `GEMINI_MODEL` |
| Hosting | Vercel: static build plus one serverless function |

## Tests

```bash
cd server && npm test        # 53 tests, no .env needed
```

A throwaway MongoDB starts in memory. GitHub and Gemini are stubbed; Express, Multer, Mongoose and MongoDB are real.
`npm run test:atlas` runs the same suite on a real cluster, in a separate `gitreason_test` database. The
[Postman collection](docs/postman/GitReason.postman_collection.json) tests a running server.

## Quickstart

Requirements: Node.js 22.9+, MongoDB 6+ (local or a free Atlas cluster), a GitHub OAuth App, a Gemini API key from
[Google AI Studio](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/auraCodesKM/gitReason.git
cd gitReason
(cd client && npm install)
(cd server && npm install)
cp server/.env.example server/.env
```

Create a [GitHub OAuth App](https://github.com/settings/developers) with homepage `http://localhost:5173` and callback
`http://localhost:4000/api/auth/github/callback`, then fill in `server/.env`:

```env
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GITHUB_CALLBACK_URL=http://localhost:4000/api/auth/github/callback
CLIENT_ORIGIN=http://localhost:5173
SESSION_SECRET=...        # node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
GEMINI_API_KEY=...
MONGODB_URI=mongodb://127.0.0.1:27017
```

`npm start` / `npm run dev` also read `../atlas-credentials.env` (the file Atlas generates); keep `MONGODB_URI` in one
place. The server refuses to start without a reachable MongoDB; collections and indexes are created on startup.

```bash
(cd server && npm run dev)     # terminal 1, http://localhost:4000
(cd client && npm run dev)     # terminal 2, http://localhost:5173
curl http://localhost:4000/health
# {"status":"ok","database":"ok","databaseName":"gitreason",...}
```

Upgrading from the older SQLite version: `cd server && node --env-file-if-exists=.env scripts/migrate-sqlite-to-mongo.js`
(read-only on the SQLite side, safe to re-run).

## API

All routes are under the server origin. Auth: *optional* = works signed out, *required* = needs a session, *owner* = the
record must belong to you.

| Area | Routes |
|---|---|
| Health | `GET /health` (server + MongoDB status) |
| Analysis | `GET /api/analyze/stream?repo=` (SSE, optional) · `GET /api/repo/check` · `GET /api/repo/file` |
| Auth | `GET /api/auth/github/start` · `GET /api/auth/github/callback` · `GET /api/auth/session` · `POST /api/auth/logout` |
| Account | `POST`/`DELETE /api/user/gemini-key` · `GET /api/user/github-activity` · `GET /api/user/repo-languages` (required) |
| History | `GET /api/user/history` (required, paged, max 100) · `GET`/`PATCH`/`DELETE /api/user/history/:id` (owner) |
| Uploads | `POST`/`GET /api/user/history/:id/uploads` · `GET`/`DELETE /api/user/uploads/:uploadId` (owner) |

MongoDB collections: `users`, `sessions` (TTL on `expiresAt`), `analyses` (graph and file tree embedded), `uploads`
(files attached to analyses). Details: [`docs/BACKEND_GUIDE.md`](docs/BACKEND_GUIDE.md).

## Deployment

One Vercel project runs everything at one address: the React build as static files, and the Express app as one
serverless function (`api/index.js`). `vercel.json` sends `/api/*` to the function and every other path to React.

1. **MongoDB Atlas** → Network Access → allow `0.0.0.0/0` (Vercel has no fixed IP address). Use a strong database password.
2. **GitHub** → Settings → Developer settings → OAuth Apps → new app for production. Homepage `https://<your-app>.vercel.app`,
   callback `https://<your-app>.vercel.app/api/auth/github/callback`. Keep the localhost app for development.
3. **Vercel** → import the repository. Leave **Root Directory** empty. Add these environment variables, then deploy:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas connection string |
| `MONGODB_DB` | `gitreason` |
| `SESSION_SECRET` | a long random value (command in Quickstart) |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | from the production OAuth App |
| `GITHUB_CALLBACK_URL` | `https://<your-app>.vercel.app/api/auth/github/callback` |
| `CLIENT_ORIGIN` | `https://<your-app>.vercel.app` |
| `GEMINI_API_KEY` | used for visitors who are not signed in |

Do not set `VITE_API_URL`. Check `https://<your-app>.vercel.app/health`: it should say `"status":"ok"`.

Atlas Free is 512 MB. The app caps saved analyses, reuses them for unchanged repositories, and expires sessions.

## Project structure

```text
client/src/
  main.jsx        entry point
  App.jsx         routes
  pages/          one component per page
  components/     reusable pieces: common, home, dashboard, settings, analyze
  context/        the signed-in user (Context API)
  hooks/          custom hooks
  utils/          API client and plain helpers
  styles/         page styles
api/index.js      Vercel entry point for the server
server/
  src/server.js   entry: env check → MongoDB → HTTP
  src/app.js      Express app: middleware order + routers
  src/config/     env.js, database.js
  src/middleware/ cors, require-auth, require-ownership, validate, error-handler
  src/integrations/ github.js, gemini.js
  src/modules/    auth, users, analyses, uploads
  scripts/        one-off SQLite → MongoDB migration
  test/           unit (pure functions) and integration (API + startup)
```

More: [`REACT_GUIDE`](docs/REACT_GUIDE.md) · [`BACKEND_GUIDE`](docs/BACKEND_GUIDE.md) ·
[`BACKEND_VIVA_GUIDE`](docs/BACKEND_VIVA_GUIDE.md) · [`MANUAL_TESTING`](docs/MANUAL_TESTING.md) ·
[`EVALUATION_READINESS`](docs/EVALUATION_READINESS.md)

## Design choices and roadmap

- **Structure from the tree and README.** The model works from the filtered file tree and up to 4,000 characters of the
  README, which keeps each analysis to an explanation call plus a graph call (up to three with corrections); node paths are
  then validated against the real tree.
- **Reuse by tree SHA.** An unchanged repository returns its saved analysis instantly, with no model call and no duplicate
  storage, which also keeps the app inside the Atlas free tier.
- **Bring your own key.** Signed-in users run analyses on their own Gemini key, encrypted at rest, so usage scales without
  a shared quota.
- **Roadmap:** retrieval-augmented Q&A over the code, git-history risk and change-impact analysis, a graph-accuracy
  evaluation set, and agent-facing context through MCP.
