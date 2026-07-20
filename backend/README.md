# VoyageFlow Backend

The frontend is now served directly by the local Express server, and the main experience works without a live MongoDB instance.

## What changed

- Added a local JSON-backed auth and search backend.
- Exposed the landing pages and the static site from the same server.
- Connected search, planner generation, sign-in, and AI assistant flows to the backend.
- Added a demo account for quick local testing.

## Demo credentials

- Email: demo@voyageflow.com
- Password: demo1234

## Start locally

From the project root:

```bash
npm start
```

Then open:

- http://127.0.0.1:5000/

## Main API routes

- GET /api/health
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- GET /api/search
- POST /api/planner/generate
- POST /api/assistant/chat
