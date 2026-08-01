# QuickBite API

Food delivery backend by **Munir Abbas**.

Stack: **Node.js · Express · PostgreSQL · Knex.js · JWT · Docker**

This is a small demo project on purpose — one main code file (`server.js`) so you can understand and re-type it quickly.

---

## What you need

1. Docker Desktop running  
2. Check Docker:

```bash
docker run hello-world
```

3. (Optional) Node.js only if you run outside Docker

---

## Install / run with Docker (recommended)

From project folder:

```bash
docker compose up --build
```

That will:

- build the API image  
- start Postgres  
- create tables + seed data on first boot  
- expose API at **http://localhost:3000**

Health check:

```bash
curl http://localhost:3000/health
```

Stop:

```bash
docker compose down
```

Reset database:

```bash
docker compose down -v
docker compose up --build
```

---

## Docker build only (optional)

```bash
docker build -t quickbite-api .
```

Usually you do not need this alone — `docker compose up --build` already builds.

---

## Run without full Docker (optional)

```bash
docker compose up db -d
cp .env.example .env
npm install
npm start
```

API still needs Postgres (from compose).

---

## Demo logins

| Email | Password | Role |
|-------|----------|------|
| munir@quickbite.local | password123 | owner |
| sara@example.com | password123 | customer |
| ali@example.com | password123 | customer |

---

## Project files (small on purpose)

```
quickbite/
├── server.js              # all app logic lives here
├── package.json
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── README.md
└── docs/
    ├── 01-SETUP.md
    ├── 02-HOW-IT-WORKS.md
    └── 03-DEMO-GUIDE.md
```

---

## Quick API map

| Method | Path | Auth |
|--------|------|------|
| GET | `/health` | no |
| POST | `/api/auth/register` | no |
| POST | `/api/auth/login` | no |
| GET | `/api/restaurants` | no |
| GET | `/api/restaurants/:id` | no |
| POST | `/api/restaurants` | owner |
| POST | `/api/restaurants/:id/menu-items` | owner |
| POST | `/api/orders` | yes |
| GET | `/api/orders` | yes |
| GET | `/api/orders/:id` | yes |
| PATCH | `/api/orders/:id/status` | owner |

More detail in `docs/`.

---

Munir Abbas — QuickBite demo
