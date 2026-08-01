# Setup, Install, Build & Run

Created by Munir Abbas

This file is the step-by-step guide to get QuickBite running.

---

## 1. Before you start

Make sure:

- Docker Desktop is installed and **running**
- You can open a terminal in the project folder
- (Assessment requirement) Docker works:

```bash
docker run hello-world
```

If that prints a hello message, Docker is fine.

---

## 2. Get the project

Open the project path:

```text
D:\ai\my\test\quickbite
```

You should see at least:

- `server.js`
- `package.json`
- `Dockerfile`
- `docker-compose.yml`

---

## 3. Installation (Docker way)

You do **not** need to run `npm install` on your machine for the normal demo.

Docker installs Node packages **inside the container** when the image builds.

Command:

```bash
docker compose up --build
```

First time may take a few minutes (download Node + Postgres images).

---

## 4. What build does

`docker compose up --build` does this:

1. **Build API image** from `Dockerfile`
   - copies `package.json`
   - runs `npm install`
   - copies `server.js`
2. **Start Postgres** (`db` service)
3. **Start API** (`api` service)
4. API connects to DB, creates tables if missing, seeds demo users/menu if empty
5. API listens on port **3000**

---

## 5. Docker build step only

If you only want to build the image:

```bash
docker build -t quickbite-api .
```

To run the full system you still need Postgres, so prefer:

```bash
docker compose up --build
```

---

## 6. Verify it works

### Health

```bash
curl http://localhost:3000/health
```

Expected something like:

```json
{ "status": "ok", "service": "quickbite-api", ... }
```

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"sara@example.com\",\"password\":\"password123\"}"
```

(On Mac/Linux use `\` instead of `^`.)

You should get a `token`.

### List restaurants

```bash
curl http://localhost:3000/api/restaurants
```

---

## 7. Stop / clean

Stop containers:

```bash
docker compose down
```

Stop and delete database volume (full reset):

```bash
docker compose down -v
```

---

## 8. Optional: local Node + Docker DB only

```bash
docker compose up db -d
cp .env.example .env
npm install
npm start
```

Use this only if you are editing code on the host and want faster restarts.

---

## 9. Common problems

| Problem | Fix |
|---------|-----|
| `docker run hello-world` fails | Start Docker Desktop |
| Port 3000 already used | Stop other app or change ports in compose |
| API keeps waiting for DB | Wait for healthcheck; check `docker compose logs db` |
| Old bad data | `docker compose down -v` then up again |

---

## 10. Useful logs

```bash
docker compose logs -f api
docker compose logs -f db
docker compose ps
```
