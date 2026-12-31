# Skill Doctor

Prove what you know. Pick a skill, solve one real problem per level, and get a
certificate for your resume.

- **Skills:** Python, JavaScript, HTML & CSS, DSA (in JavaScript) and SQL.
- **Problems:** 5 levels for each skill, 25 built-in hands-on problems. No multiple choice.
- **Checkers:** run in the browser. JavaScript and DSA in a Web Worker, Python with
  Pyodide, SQL with sql.js, HTML & CSS in a sandboxed frame.
- **Levels:** 1 Novice, 2 Learner, 3 Intermediate, 4 Proficient, 5 Expert.
  Timers: 10, 15, 25, 35 and 50 minutes. Pass a level to open the next one.
- **Certificate:** 4:3 certificate for the best clean pass in each skill.
  It shows "Verified" in green.
- **Crazy Doctor:** an AI study helper. It gives hints in English and Hindi, speaks
  answers aloud and can write a new question for a level. It needs a Gemini API key.

## Run on your computer

You need Node.js 22.5 or newer (Node 24 is best) or Bun.

```bash
npm install
cp .env.example .env        # then put your GEMINI_API_KEY in .env
npm run server              # API on http://127.0.0.1:8787
npm run dev                 # app on http://127.0.0.1:5173
```

The app sends `/api` calls to port 8787 through the Vite proxy.

- `.env` holds `GEMINI_API_KEY`. Get a key from Google AI Studio.
  Keep `.env` private. It is in `.gitignore`.
- Without a key the site still works. Only Crazy Doctor and new AI questions are off.
- Accounts, attempts and certificate data are saved in `server/data/skilldoctor.db`.
- Guests keep skill choices and progress in this browser only.

## Build and run the whole site from one server

```bash
npm run build               # writes dist/
npm run server              # serves dist/ and /api/ on port 8787
```

Open http://127.0.0.1:8787. Any path that is not a file and not `/api/*` gets
`index.html`, so page links work.

Useful settings (environment variables):

| Name | Default | What it does |
| --- | --- | --- |
| `PORT` | `8787` | Port to listen on. |
| `HOST` | `127.0.0.1` (`0.0.0.0` when `NODE_ENV=production`) | Address to listen on. |
| `NODE_ENV` | - | Set `production` on a server. Adds `Secure` to the login cookie and listens on all addresses. |
| `INSECURE_COOKIE` | - | Set `1` to keep the cookie without `Secure` on a plain HTTP server. |
| `GEMINI_API_KEY` | - | Key for Crazy Doctor, voice and new questions. |
| `GOOGLE_CLIENT_ID` | site Client ID | Client ID for "Continue with Google". A Client ID is public, not a secret. |
| `VISITS_KEY` | made once and saved in the database | Key for the visits page at `/visits?key=...`. Set your own to keep the link the same. |

### Turn on "Continue with Google"

1. Open Google Cloud Console, create (or pick) a project, and open **Google Auth Platform → Clients → Create client** (API: *Google Identity Services*).
2. Application type: **Web application**.
3. Under **Authorized JavaScript origins**, add your site URLs. For example `http://localhost:5173`, `http://127.0.0.1:5173` and `https://skill-doctor.onrender.com` (use your real site URL).
4. Create the client and copy the **Client ID** (it ends with `.apps.googleusercontent.com`).
5. The site Client ID is already set in `server/server.js` (default) and `render.yaml`. To use a different client, put its ID in `.env` as `GOOGLE_CLIENT_ID=...` and set the same variable on Render.

No client secret is needed. The server checks the Google token on every sign in. A Google account with the same email as an email account signs in to that same account, so that email account then needs "Continue with Google".

## Deploy

The site needs the Node server, because accounts, results, the certificate and
Crazy Doctor use `/api`. Static hosts alone (GitHub Pages) cannot run it.

### Render (one service for page and API)

1. Push this folder to a GitHub repository (`.env`, `dist` and `server/data` stay out of git).
2. In Render: **New → Blueprint** and pick the repository. Render reads `render.yaml`.
3. When Render asks for `GEMINI_API_KEY`, paste your key. Do not put keys in `render.yaml`. `GOOGLE_CLIENT_ID` is already in `render.yaml` (see above).
4. Deploy. The health check is `/api/health`. Open the service URL.

Notes for Render:

- The free plan has a short-lived disk. Accounts and results can reset when the
  service restarts or redeploys. Add a paid disk and point the database to it
  (or move to a hosted database) if data must last.
- Each page open is saved in the `visits` table and written to the log as a
  `[visit]` line. To read recent visits, open `/visits?key=<key>`. The start log
  prints the full link. The key is `VISITS_KEY` if set, or a random key saved in
  the database on first start.
- The server needs Node 22.5 or newer for `node:sqlite`. `render.yaml` sets Node 24.
- Python runs in the browser (Pyodide from a CDN). The first Python run needs internet.

## Checks

```bash
npm run build               # typecheck and build
npm run lint                # oxlint
```

## Folder map

- `src/App.tsx` - home page, hero, skills, story, view switching.
- `src/components/TestScreen.tsx` - test screen, editor, timer, results, solution page.
- `src/components/LevelPicker.tsx`, `progress.ts` - levels, unlocking, progress.
- `src/components/CertificateScreen.tsx`, `CertificateCard.tsx` - certificate.
- `src/components/CrazyDoctor.tsx` - AI helper chat and voice.
- `src/lib/problems.ts` - all 25 problems, tests and reference solutions.
- `src/lib/runChecks.ts` - starts the right checker for a problem.
- `src/lib/*.worker.ts`, `htmlRunner.ts` - the four checkers.
- `server/server.js` - API server: auth, attempts, certificate, AI routes, built site.
- `render.yaml` - Render blueprint.
