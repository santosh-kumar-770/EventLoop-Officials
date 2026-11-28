# UniVoice (EventLoop Officials)

UniVoice is a general event-networking web app: people connect before and
at an event, discover other attendees, join events, and message each other.

The visible brand in the app is **UniVoice**. The repository folder is
named `EventLoop-Officials`; that name is only a folder name and does not
need to match the brand shown to users.

## Features

- Email/password sign-in and sign-up, plus Sign in / Sign up with Google.
- JWT authentication (access token + refresh token, automatic refresh).
- Discover and search people, view profiles, and send connection requests.
- Connections: requests, pending requests, mutual connections, suggestions.
- Events: browse events, create an event with a multi-step form, view event
  details and the event lobby with attendees, register / cancel registration.
- Dashboard overview: upcoming events and recent network activity.
- Messaging: inbox and one-to-one conversations.
- Profile and settings pages, including profile picture cropping.
- Dark / light theme toggle.
- Email verification is currently bypassed: a new account can log in
  straight after signing up. The verification endpoint and token code are
  kept in the backend so verification can be added back later.

## Tech stack

| Part | Stack |
| --- | --- |
| Backend | Django 6.0.3, Django REST Framework 3.14.0, Simple JWT 5.5.1, django-cors-headers, SQLite (development) |
| Frontend | React 19, Vite 7, React Router 7, Axios, `@react-oauth/google` |
| Auth | Email/password + Google ID-token sign-in, verified on the backend |
| Database | SQLite (`db.sqlite3`, created locally, never shipped) |

## Project structure

```text
.
├── README.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── config/            # Django settings, root URLs, WSGI/ASGI
│   └── apps/
│       ├── authentication/  # register, login, refresh, Google login, verify-email
│       ├── users/           # profiles, search, profile update, register endpoint
│       ├── events/          # events, event attendees
│       ├── registrations/   # event registration / cancellation
│       ├── connections/     # connection requests and network
│       ├── dashboard/       # dashboard overview data
│       ├── messaging/       # inbox and conversations
│       └── notifications/   # models/serializers/views only in this snapshot
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx         # GoogleOAuthProvider, app entry point
│       ├── App.jsx
│       ├── index.css
│       ├── api/             # Axios client with token refresh
│       ├── components/      # Button, Input, Spinner, StatCard, Navbar,
│       │                    # ThemeToggle, NavButton, PopoutButton,
│       │                    # RegisterButton, GoogleAuthButton, event steps
│       ├── layout/
│       ├── pages/           # Login, Register, Dashboard, Discover, Events,
│       │                    # EventDetails, EventLobby, Network, Chat,
│       │                    # Messages, Profile, Requests, Settings,
│       │                    # CreateEvent, VerifyEmail
│       ├── router/
│       └── utils/
└── .gitignore
```

## Requirements

- Python 3.12+ and `pip`
- Node.js 20+ and `npm`
- A Google Cloud project with an OAuth 2.0 Client ID (see
  [Google sign-in setup](#google-sign-in-setup) below). The buyer must
  create their own — do not reuse the seller's client ID or keys.

## Quick start

Run the backend and the frontend in two separate terminals.

### 1. Backend (Django)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
copy .env.example .env
# Open .env and fill in your own values (see Environment variables).
python manage.py migrate
python manage.py runserver
```

macOS / Linux:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
# Open .env and fill in your own values (see Environment variables).
python manage.py migrate
python manage.py runserver
```

The API runs at `http://127.0.0.1:8000/api/` and Django Admin at
`http://127.0.0.1:8000/admin/`.

To create an admin user (optional):

```bash
python manage.py createsuperuser
```

> Use `python -m pip`, not plain `pip`. If the project folder is renamed
> after the virtual environment is created, the `pip` launcher inside the
> venv can still point at the old path and fail.

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
copy .env.example .env
# Open .env and fill in your own Google Client ID (see below).
npm run dev
```

macOS / Linux: use `cp .env.example .env` instead of `copy`.

The app runs at `http://localhost:5173`.

Other frontend commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Environment variables

No secret values are included with this code. Copy the `.example` files
and fill in your own values. Never commit a real `.env` file, and never
share your `.env` with anyone.

### `backend/.env.example`

```env
SECRET_KEY=replace-with-your-own-secret-key
GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

Generate a fresh Django secret key (run this in the backend terminal
after installing the requirements):

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Paste the printed value as `SECRET_KEY`. If a secret key was ever shared
or published, generate a new one and replace it — do not keep using the
old one.

### `frontend/.env.example`

```env
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

The client ID in the frontend and the backend must be the **same**
Google OAuth Client ID. The client ID is a public identifier, not a
secret, but each buyer should still create their own OAuth client so
their app uses their own Google Cloud project and consent screen.

> Vite reads `.env` only when it starts. After creating or editing
> `frontend/.env`, stop the dev server and run `npm run dev` again.

## Google sign-in setup

1. In Google Cloud Console, create an OAuth 2.0 Client ID of type
   **Web application**.
2. Under **Authorised JavaScript origins**, add:
   `http://localhost:5173`
   (add `http://localhost:5174` too if you ever run the frontend on
   that port, and update the CORS list in
   `backend/config/settings.py` to match).
3. No redirect URIs are needed for the sign-in flow used here: the
   frontend sends the Google ID token to the backend, and the backend
   verifies it against the client ID. No Google client secret is used
   anywhere in this codebase.
4. Put the client ID in both `backend/.env` (`GOOGLE_CLIENT_ID`) and
   `frontend/.env` (`VITE_GOOGLE_CLIENT_ID`), then restart both servers.
5. If Google sign-in returns "Google sign-in is not configured" or
   "Missing required parameter: client_id", the backend or frontend
   `.env` file is missing or empty, or the frontend was not restarted
   after the `.env` file was created.

## API endpoints

All API routes are under `/api/`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register/` | Register (via `users` app flow) |
| POST | `/api/auth/login/` | Email/password login, returns JWT pair |
| POST | `/api/auth/refresh/` | Refresh the access token |
| POST | `/api/auth/google/` | Google sign-in with an ID token |
| POST | `/api/auth/verify-email/` | Email verification (kept for later use) |
| GET/POST | `/api/users/search/?q=` | Search users |
| GET | `/api/users/<id>/` | User profile |
| POST | `/api/users/profile/update/` | Update profile |
| GET/POST | `/api/events/` | List / create events |
| GET | `/api/events/<id>/attendees/` | Event details + attendees (lobby data) |
| GET/POST | `/api/registrations/` | My registrations, register / cancel |
| GET/POST | `/api/connections/` | Connections, requests, suggestions |
| GET | `/api/dashboard/` | Dashboard overview data |
| GET/POST | `/api/messaging/` | Inbox, conversations, send message |

Requests other than the auth endpoints need the header
`Authorization: Bearer <access_token>`. The frontend Axios client
attaches it automatically and refreshes the token on a 401.

## Configuration notes

- `backend/config/settings.py`: `DEBUG = True`, `ALLOWED_HOSTS = []`,
  and CORS allows only `http://localhost:5173`. These are development
  settings. Before production, set `DEBUG = False`, set `ALLOWED_HOSTS`
  to your real domain, and update `CORS_ALLOWED_ORIGINS` to your real
  frontend origin.
- Database: SQLite, `TIME_ZONE = "Asia/Kolkata"`, JWT access tokens
  last 1 day and refresh tokens last 7 days.
- Uploaded profile pictures and other media are stored under
  `backend/media/` and are never shipped with the code.

## Before selling / sharing this code

Checklist for the seller, before sending a copy to anyone:

- [ ] No `.env` file is in the copy (search for `.env`, `.env.bak`,
      `db.sqlite3`, and any file holding a key before zipping).
- [ ] No `venv/`, `node_modules/`, `dist/`, `db.sqlite3`, or `media/`
      folder is in the copy — the buyer creates those by installing
      and running the app.
- [ ] The `.env.example` files contain placeholders only, no real values.
- [ ] Any secret key or OAuth client that was ever shared in a chat,
      screenshot, or earlier zip has been rotated / deleted and
      replaced in your own copy.
- [ ] The buyer has been told to create their own Google OAuth client.

## Licence / sale terms

Add your licence or sale terms here before selling. This README does
not by itself grant any licence to use, resell, or redistribute
the code.