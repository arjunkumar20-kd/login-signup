# Authly — Login & Signup Web Application

A complete, secure authentication app with a static frontend (HTML5, CSS3, JavaScript + Vite), an Express REST API, and Supabase for PostgreSQL, Auth, and Row Level Security.

Every signup, login, logout, session refresh, email verification, and password reset runs against a real Supabase project. There are no fake users and no demo data.

---

## Features

**Signup page**
- Full name, email, password, confirm password
- Show/hide password on both password fields
- Live password strength meter (Weak / Fair / Good / Strong)
- Inline form validation
- Loading button during signup
- Success and error messages
- Link to the login page

**Login page**
- Email and password
- Show/hide password
- "Remember me on this device"
- Forgot password link
- Inline form validation
- Loading state
- Friendly error messages
- Link to the signup page

**Dashboard (protected)**
- Welcome message with the user's name
- Full name, email address, and account creation date
- Logout button
- Only signed-in users can open it. The profile is loaded from `GET /api/profile`, which checks the Supabase access token first.

**Account recovery**
- Forgot password page sends a Supabase reset email
- Reset password page accepts the recovery link, validates the new password, updates it, and signs the user out

**Backend API**
- `GET /api/health`
- `GET /api/profile` (requires `Authorization: Bearer <access_token>`)

**Database**
- `public.profiles` table with `id`, `full_name`, `email`, `created_at`
- Trigger that creates a profile row automatically on signup
- Row Level Security: users can only read, insert, and update their own row
- Passwords are stored and hashed by Supabase Auth. The app never stores passwords.

---

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript (ES modules), Vite, `@supabase/supabase-js` |
| Backend | Node.js, Express.js, `cors`, `dotenv`, `@supabase/supabase-js` |
| Database & Auth | Supabase (PostgreSQL, Supabase Auth, Row Level Security) |

---

## Project structure

```text
auth-app/
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── lib/
│   │   │   ├── supabase.js        # Supabase client, "remember me" storage, API URL
│   │   │   ├── ui.js              # alerts, field errors, button loading, strength meter
│   │   │   └── validation.js      # form validators and password strength rules
│   │   ├── pages/
│   │   │   ├── index.js           # redirects to login or dashboard
│   │   │   ├── login.js
│   │   │   ├── signup.js
│   │   │   ├── forgot-password.js
│   │   │   ├── reset-password.js
│   │   │   └── dashboard.js
│   │   └── styles/
│   │       └── main.css
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── forgot-password.html
│   ├── reset-password.html
│   ├── dashboard.html
│   ├── vite.config.js
│   └── package.json
│
├── backend/
│   ├── lib/
│   │   └── supabase.js            # Supabase clients for auth checks and user queries
│   ├── middleware/
│   │   └── auth.js                # verifies the Bearer access token
│   ├── routes/
│   │   ├── health.js              # GET /api/health
│   │   └── profile.js             # GET /api/profile
│   ├── server.js
│   └── package.json
│
├── supabase/
│   ├── schema.sql                 # full schema, RLS policies, trigger
│   └── migrations/
│       └── 20261221000000_create_profiles.sql
│
├── .env.example
├── .gitignore
└── README.md
```

> The repository root is the `auth-app/` folder itself.

---

## 1. Supabase setup (database, RLS, auth)

1. Go to <https://supabase.com/dashboard> and create a project (or open an existing one).
2. Open **SQL Editor**, create a new query, paste the full contents of `supabase/schema.sql`, and click **Run**. The script is safe to run more than once.
   - You can also apply it with the Supabase CLI:
     ```bash
     supabase link --project-ref <your-project-ref>
     supabase db push
     ```
3. Check the result in **Table Editor**: you should see a `profiles` table with columns `id`, `full_name`, `email`, `created_at`.
4. Check **Authentication → Policies** (or **Table Editor → profiles → RLS**): three policies exist on `profiles` for the `authenticated` role:
   - `Users can view own profile` (SELECT)
   - `Users can update own profile` (UPDATE)
   - `Users can insert own profile` (INSERT)
   - Anonymous users have no access.
5. Check **Database → Functions**: `handle_new_user` exists. It runs as `security definer` and inserts a profile row for every new `auth.users` row.
6. Open **Authentication → Providers → Email** and make sure **Enable Email provider** is on. **Confirm email** is on by default, which means users must verify their email before their first login.
7. Open **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` for local development (change it to your deployed frontend URL for production).
   - **Redirect URLs**: add every URL the app redirects back to:
     ```text
     http://localhost:3000/login.html?verified=1
     http://localhost:3000/reset-password.html
     https://your-frontend-domain/login.html?verified=1
     https://your-frontend-domain/reset-password.html
     ```
     You can also use wildcards such as `http://localhost:3000/**` and `https://your-frontend-domain/**`.
8. Open **Project Settings → API** (or **API Keys**) and copy:
   - **Project URL** → `SUPABASE_URL` and `VITE_SUPABASE_URL`
   - **anon public** key (older projects) or **publishable** key (newer projects, starts with `sb_publishable_`) → `SUPABASE_ANON_KEY` and `VITE_SUPABASE_ANON_KEY`
   - **service_role** key (older projects) or **secret** key (newer projects, starts with `sb_secret_`) → `SUPABASE_SERVICE_ROLE_KEY` (server-side only, optional for this app)
   - If your project uses the newer key format and rejects the legacy `service_role` key, use the `sb_secret_...` key for `SUPABASE_SERVICE_ROLE_KEY`.

> **Email notes:** The default Supabase email service is fine for testing but is limited to 2 emails per hour. Signup and password reset emails can fail with "Too many signup attempts" or "Too many requests" when that quota is used up. For production, set up a custom SMTP provider in **Authentication → Emails**. To test without real emails, turn off **Confirm email** in **Authentication → Providers → Email**; the app then redirects straight to the dashboard after signup.

---

## 2. Environment variables

Copy `.env.example` to `.env` in the project root and fill in the values:

```bash
cp .env.example .env
```

| Variable | Required | Used by | Exposed to browser? | Purpose |
| --- | --- | --- | --- | --- |
| `SUPABASE_URL` | Yes | Backend | No | Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Backend | No | Public anon / publishable key, used to verify access tokens |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Backend only | **Never** | service_role / secret key for server-side admin scripts. This app does not use it for normal requests. |
| `SUPABASE_DB_PASSWORD` | Optional | Local tools only | **Never** | Direct PostgreSQL connection / Supabase CLI |
| `PORT` | No (default `5000`) | Backend | No | Port for the Express server |
| `FRONTEND_URL` | Production | Backend | No | Comma-separated list of frontend origins allowed by CORS |
| `VITE_SUPABASE_URL` | Yes | Frontend | Yes | Same value as `SUPABASE_URL` |
| `VITE_SUPABASE_ANON_KEY` | Yes | Frontend | Yes | Same value as `SUPABASE_ANON_KEY` |
| `VITE_API_URL` | Production | Frontend | Yes | Backend base URL. Leave empty for local development (Vite proxies `/api`) and for single-service deployment. |

**Security rules**
- `.env` is listed in `.gitignore`. Never commit it.
- Only `VITE_` variables are placed in the browser bundle. Put **only** the public anon key in a `VITE_` variable.
- Never put `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_DB_PASSWORD` in a `VITE_` variable and never paste them into frontend code.
- The anon key is safe to ship to browsers because Row Level Security controls what it can read.

---

## 3. Run locally

Requirements: Node.js 18 or newer (Node 20+ recommended) and npm.

**Terminal 1 — backend (port 5000)**

```bash
cd backend
npm install
npm run dev        # or: npm start
```

Check it: open <http://localhost:5000/api/health>. You should see:

```json
{ "status": "ok", "service": "auth-app-backend", "timestamp": "..." }
```

**Terminal 2 — frontend (port 3000)**

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>. The Vite dev server forwards `/api` calls to the backend on port 5000, so no CORS setup is needed for local development.

**What to test**

1. Open `/signup.html`, create an account, and confirm the loading button, strength meter, and show/hide toggles work.
2. If email confirmation is on, open the verification link from your inbox. It redirects to `/login.html?verified=1` and signs you in to the dashboard.
3. On the dashboard, check the welcome message, full name, email, and creation date.
4. Click **Log out**, then log in again with **Remember me** on and off.
5. Try to open `/dashboard.html` after logout. You are sent back to the login page.
6. Open **Forgot password**, enter your email, open the reset link, set a new password, then log in with the new password.
7. Try wrong passwords, mismatched passwords, and short passwords to see the validation messages.

---

## 4. API reference

### `GET /api/health`

Public. Checks that the API is running.

```bash
curl http://localhost:5000/api/health
```

```json
{ "status": "ok", "service": "auth-app-backend", "timestamp": "2026-12-21T15:00:00.000Z" }
```

### `GET /api/profile`

Requires a valid Supabase access token from a signed-in user.

```bash
curl http://localhost:5000/api/profile \
  -H "Authorization: Bearer <access_token>"
```

Success (`200`):

```json
{
  "profile": {
    "id": "00000000-0000-0000-0000-000000000000",
    "full_name": "Jane Doe",
    "email": "jane@example.com",
    "created_at": "2026-12-21T15:00:00.000Z"
  }
}
```

Missing or expired token (`401`):

```json
{ "error": "Your session is invalid or has expired. Please log in again." }
```

The backend never trusts a user id sent by the client. It asks Supabase Auth who owns the token (`supabase.auth.getUser(token)`), then queries `profiles` as that user so Row Level Security applies.

---

## 5. Push the project to GitHub

Only source files belong in git. `.env`, `node_modules/`, and `dist/` are ignored by `.gitignore`.

```bash
# From the project root (the folder that contains this README)
git init
git add .
git status                 # confirm .env is NOT listed
git commit -m "Build login and signup app with Express and Supabase"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If the remote repository already has files, use `git pull --rebase origin main` before pushing, or push to a new branch and open a pull request.

### What goes to GitHub

- `frontend/` (source, `package.json`, `package-lock.json`, `vite.config.js`, HTML files)
- `backend/` (source and `package.json`, `package-lock.json`)
- `supabase/schema.sql` and `supabase/migrations/`
- `.env.example`, `.gitignore`, `README.md`

### What must stay private

- `.env` (real keys)
- `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_PASSWORD` in any form
- Any `frontend/.env*` file that contains real values

You can confirm nothing secret is tracked with:

```bash
git ls-files | grep -i env      # should only show .env.example
```

---

## 6. Deployment

You can deploy the frontend and backend separately (recommended) or as one service.

### 6.1 Deploy the backend (Render, Railway, or any Node host)

Using **Render** as an example:

1. Push the project to GitHub.
2. In Render, choose **New → Web Service** and select the repository.
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Environment variables (Render sets `PORT` automatically, but you can set it too):
   ```text
   SUPABASE_URL=https://<your-project-ref>.supabase.co
   SUPABASE_ANON_KEY=<your anon key>
   SUPABASE_SERVICE_ROLE_KEY=<your service role key>
   FRONTEND_URL=https://<your-frontend-domain>
   ```
   `FRONTEND_URL` can list several origins separated by commas. Leave it empty only while testing.
5. Deploy and open `https://<your-backend>.onrender.com/api/health`. It must return `{"status":"ok",...}`.

Railway, Fly.io, Azure App Service, and a VPS work the same way: run `npm install`, then `npm start`, with the same environment variables.

Using **Vercel** (serverless) for the backend is also supported. The `backend/api/index.js` entry point exports the Express app, and `backend/vercel.json` sends every request to it:

1. In Vercel, choose **Add New → Project** and import the repository.
2. Settings:
   - **Root Directory**: `backend`
   - **Framework Preset**: Other
   - Leave the build command empty and the output directory empty.
3. Add the same environment variables as above (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `FRONTEND_URL`).
4. Deploy and open `https://<your-backend>.vercel.app/api/health`. It must return `{"status":"ok",...}`.

### 6.2 Deploy the frontend (Vercel or Netlify)

Using **Vercel** as an example:

1. In Vercel, choose **Add New → Project** and import the repository.
2. Settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Environment variables:
   ```text
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your anon key>
   VITE_API_URL=https://<your-backend>.onrender.com
   ```
4. Deploy. Vercel serves `index.html`, `login.html`, `signup.html`, `forgot-password.html`, `reset-password.html`, and `dashboard.html` from `dist`.

Using **Netlify**:

- **Base directory**: `frontend`
- **Build command**: `npm run build`
- **Publish directory**: `frontend/dist`
- Add the same three `VITE_` environment variables under **Site configuration → Environment variables**.
- No redirect rules are needed because every page is a real HTML file.

### 6.3 Finish the Supabase configuration for production

In **Authentication → URL Configuration**:

- Set **Site URL** to `https://<your-frontend-domain>`.
- Add to **Redirect URLs**:
  ```text
  https://<your-frontend-domain>/login.html?verified=1
  https://<your-frontend-domain>/reset-password.html
  ```

If a verification or reset email link sends you to the wrong page, the redirect URL is usually missing from this list.

### 6.4 Optional: deploy everything as one service

The Express server serves `frontend/dist` automatically when that folder exists. To use this, set the frontend env vars before building and leave `VITE_API_URL` empty:

- **Root Directory**: `backend`
- **Build Command**: `npm install && npm --prefix ../frontend install && npm --prefix ../frontend run build`
- **Start Command**: `npm start`
- Environment variables: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PORT` (set by host), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Then the app is available at `https://<your-backend-domain>/`. Add `https://<your-backend-domain>/login.html?verified=1` and `https://<your-backend-domain>/reset-password.html` to the Supabase Redirect URLs.

---

## 7. Security notes

- **Passwords:** signup and login go through Supabase Auth. Passwords are hashed by Supabase (bcrypt) and never reach the Express server or the `profiles` table.
- **Sessions:** Supabase access and refresh tokens are managed by `@supabase/supabase-js`. Tokens refresh automatically. "Remember me" off stores the session in `sessionStorage`; on stores it in `localStorage`.
- **Protected route:** `GET /api/profile` rejects missing, invalid, and expired tokens with `401`. The dashboard calls this endpoint and redirects to login when the session is gone.
- **Row Level Security:** enabled on `public.profiles`. SELECT, INSERT, and UPDATE policies compare `auth.uid()` with `id`. Anonymous users have no table access.
- **Service role key:** never sent to the browser. It stays in server-side environment variables only.
- **Email enumeration:** the forgot-password page shows the same message whether or not the email belongs to an account.
- **Validation:** forms validate on the client for quick feedback. Supabase Auth and the database enforce the real limits on the server.
- **CORS:** set `FRONTEND_URL` in production so only your frontend origin can call the API from a browser.

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Page says "Supabase is not configured" | `VITE_` variables missing | Fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in root `.env`, then restart `npm run dev` |
| Signup works but login says "Please verify your email address first" | Email confirmation is on | Open the link in the verification email, or turn off **Confirm email** in Supabase during development |
| Verification or reset email never arrives | Default SMTP limits, or wrong redirect URL | Check spam, wait a minute, or configure custom SMTP; confirm the redirect URLs in Supabase |
| Email link opens `localhost:3000` in production | Site URL is still the default | Set **Site URL** to your production frontend URL |
| Dashboard shows "Could not reach the backend API" | Backend not running, wrong `VITE_API_URL`, or CORS blocked | Start the backend, check `VITE_API_URL`, and add the frontend origin to `FRONTEND_URL` |
| Dashboard redirects to login right after login | Session storage blocked or project URL/key mismatch | Make sure the frontend and backend use the same Supabase project; check browser storage settings |
| `GET /api/profile` returns `401` | Missing or expired token | Log in again. The dashboard refreshes the session once before redirecting |
| "Too many requests" or "Too many signup attempts" | Supabase email rate limit (default service allows 2 emails per hour) | Wait for the quota, set up custom SMTP, or turn off **Confirm email** during testing |
| "Blocked request. This host is not allowed." | Vite dev server opened through a preview or tunnel hostname | Start the dev server with `VITE_EXTRA_ALLOWED_HOSTS=<hostname>` and restart it |

---

## 9. Files to keep out of public repos

```text
.env                    # real keys (ignored by git)
frontend/.env.local     # if you create one (ignored by git)
node_modules/           # reinstall with npm install (ignored by git)
frontend/dist/          # build output (ignored by git)
```

Everything else in this project is safe to publish.
