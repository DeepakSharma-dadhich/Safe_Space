# Safe Space

An anonymous mental-health & well-being community platform featuring peer expression, moderated communities, credit-based skill exchange, 1-on-1 consent-based chat, an empathetic AI companion (Groq), a persistent Fake Call escape tool, and privacy-preserving moderation.

## Structure
- `client/` — React 19 + Vite + Zustand + Socket.IO client
- `server/` — Express + MongoDB (Mongoose) + Socket.IO + Groq SDK + Web Push

## Local Setup

1. Copy environment templates and fill in your values:
   - `server/.env.example` -> `server/.env`
   - `client/.env.example` -> `client/.env`

2. Install dependencies:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

3. Run backend and frontend in separate terminals (with MongoDB running locally):
   ```bash
   npm --prefix server run dev
   npm --prefix client run dev
   ```

## Demo & Admin Access
- Any `@gmail.com` address can log in directly on `/login` for local demo testing.
- `admin@gmail.com` (or `ADMIN_EMAIL` in `server/.env`) unlocks the `/admin` moderation queue without exposing private user emails.

## Checks
```bash
npm --prefix client run lint
npm --prefix client run build
npm --prefix server test
```
