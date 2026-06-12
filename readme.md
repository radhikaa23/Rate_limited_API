# RateShield: Rate-Limited API Dashboard

RateShield is a full-stack API protection platform built with React, Express, JWT authentication, rate limiting, queue handling, and dashboard analytics. It is designed as a polished portfolio-ready project that demonstrates how modern APIs can protect endpoints, track traffic, and give users a clean operational dashboard.

## Highlights

- JWT-based signup, login, and protected user sessions
- Protected API endpoint with per-second and per-minute rate limits
- Queue and retry flow for requests that exceed the limit
- Dashboard with total, successful, blocked, and queued request metrics
- Traffic charts, usage breakdowns, top endpoints, and blocked-user insights
- In-browser API playground for testing authenticated requests
- Swagger/OpenAPI documentation and health/metrics endpoints
- Memory mode for quick local demos
- Optional Redis and MongoDB modes for infrastructure-backed behavior

## Tech Stack

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, Framer Motion |
| Charts | Recharts, Chart.js, react-chartjs-2 |
| Backend | Node.js, Express, JWT, bcrypt |
| Rate Limiting | Memory mode by default, optional Redis mode |
| Persistence | Memory mode by default, optional MongoDB mode |
| Testing | Node test runner, custom lint script |

## Screens

- Landing page with product overview, features, pricing, and about section
- Authentication pages for signup and login
- Protected dashboard with compact metrics and analytics
- API playground for sending authenticated test requests
- Requests, analytics, API keys, and settings views

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create a local `.env` file from the example:

```bash
cp .env.example .env
```

For the easiest local run, keep memory mode enabled:

```env
REDIS_MODE=memory
DATABASE_MODE=memory
JWT_SECRET=dev-secret-change-me
```

### 3. Run in development

Start the backend:

```bash
npm run dev:server
```

Start the frontend in another terminal:

```bash
npm run dev
```

Open the app:

```text
http://127.0.0.1:5173
```

The Vite dev server proxies `/api` requests to the Express backend on `http://127.0.0.1:5000`.

## Production-Style Run

Build the React client and start the Express server:

```bash
npm start
```

The app will be served from:

```text
http://127.0.0.1:5000
```

## Vercel Deployment

This project includes `vercel.json` and `api/index.js` so Vercel can serve both the React app and the Express API.

For Vercel, set these project settings:

| Setting | Value |
| --- | --- |
| Build Command | `npm run build` |
| Output Directory | `client/dist` |
| Install Command | `npm install` |

Add these environment variables in the Vercel dashboard:

```env
JWT_SECRET=your-secure-production-secret
DATABASE_MODE=mongodb
MONGO_URI=your-mongodb-atlas-uri
REDIS_MODE=memory
```

`DATABASE_MODE=mongodb` is recommended for deployment because Vercel serverless functions do not keep in-memory users reliably between requests.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite frontend dev server |
| `npm run dev:server` | Start the Express backend in watch mode |
| `npm run build` | Build the React app into `client/dist` |
| `npm start` | Build the frontend and start the backend |
| `npm test` | Run API tests |
| `npm run test:integration` | Run Redis integration tests |
| `npm run test:all` | Run all tests |
| `npm run lint` | Run the project lint script |
| `npm run audit` | Run npm security audit |

## API Overview

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create a new user account |
| `POST` | `/api/auth/login` | Authenticate an existing user |
| `GET` | `/api/auth/me` | Return the current authenticated user |

### Protected API

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/v1/task` | Submit a protected task through the rate limiter |
| `GET` | `/api/v1/tokens` | Inspect current token availability |
| `GET` | `/api/v1/dead-letter/:userId` | View failed queued tasks for a user |

### Dashboard

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/dashboard/overview` | Return dashboard metrics, charts, and recent API usage |

### Observability

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Human-readable health page |
| `GET` | `/health.json` | JSON health check |
| `GET` | `/ready` | Human-readable readiness page |
| `GET` | `/ready.json` | JSON readiness check |
| `GET` | `/metrics` | Human-readable metrics page |
| `GET` | `/metrics.json` | JSON metrics snapshot |

### Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/docs` | Swagger UI documentation |
| `GET` | `/docs/openapi.yaml` | OpenAPI specification |

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express server port |
| `REDIS_MODE` | `memory` | Use `memory` or `redis` for rate-limit state |
| `DATABASE_MODE` | `memory` | Use `memory` or `mongodb` for persistence |
| `REDIS_HOST` | `127.0.0.1` | Redis host when Redis mode is enabled |
| `REDIS_PORT` | `6379` | Redis port when Redis mode is enabled |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/rate_limited_api` | MongoDB connection string |
| `JWT_SECRET` | `dev-secret-change-me` | Secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration window |
| `RATE_LIMIT_PER_SECOND` | `1` | Per-user second limit |
| `RATE_LIMIT_PER_MINUTE` | `20` | Per-user minute limit |

## Local Demo Flow

1. Start the backend and frontend dev servers.
2. Open `http://127.0.0.1:5173`.
3. Create an account from the signup page.
4. Go to the dashboard and review the initial metrics.
5. Open the API playground and send multiple protected requests.
6. Watch the dashboard update with successful, blocked, and queued request activity.

## Project Structure

```text
.
├── app.js                 # Express app setup
├── index.js               # Server entrypoint
├── src/                   # React frontend
├── routes/                # API, auth, dashboard, docs, and observability routes
├── middleware/            # Auth, security, errors, request context
├── services/              # Database and token services
├── utils/                 # Rate limit, queue, Redis, metrics, logging helpers
├── docs/openapi.yaml      # OpenAPI specification
├── test/                  # API and integration tests
└── client/dist/           # Production frontend build output
```

## Why This Project Is Useful

RateShield is more than a UI demo. It shows how a real API product can combine authentication, traffic control, monitoring, documentation, and operational dashboards in one cohesive application. The memory-first setup keeps it easy to run locally, while Redis and MongoDB support make the architecture ready for a more realistic deployment path.
