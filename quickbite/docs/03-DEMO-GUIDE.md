# Demo Presentation Guide

Created by Munir Abbas

Use this when presenting QuickBite to a student, interviewer, or class.

---

## 1. Project requirement (simple English)

**Goal:** Build a backend API for a food delivery platform called QuickBite.

**Must use:**

- Node.js
- Express
- PostgreSQL
- Knex.js
- Run everything with Docker

**Must support:**

- User register and login (JWT)
- Restaurants and menu items
- Customers place orders
- Owners manage restaurants / order status
- Seed data so demo works immediately

**Session note (from assessment):** Docker must work (`docker run hello-world`). The challenge is meant to run in Docker.

---

## 2. How the requirement was done

| Requirement | How it is done here |
|-------------|---------------------|
| Node + Express API | `server.js` with Express routes |
| PostgreSQL | `db` service in `docker-compose.yml` |
| Knex | Knex client in `server.js` for schema + queries |
| Auth | bcrypt password hash + JWT |
| Docker only | `Dockerfile` + `docker-compose.yml` |
| Demo data | auto-seed on first start |
| Keep project small | single `server.js` instead of many folders |

Business flow is the same as a larger layered app — only the file layout is smaller so it can be written in ~30 minutes by hand.

---

## 3. Tools in the demo

- **Docker Compose** — start API + database together
- **Postman or curl** — act as the client
- **JWT** — prove the user is logged in
- **Postgres** — real database (not fake in-memory list)

---

## 4. Story to tell (5–7 minutes)

### Minute 1 — Problem

“People order food from restaurants. We need an API that handles accounts, menus, and orders.”

### Minute 2 — Architecture

Show the diagram idea:

Client → Express API → PostgreSQL  
Both API and DB run in Docker.

### Minute 3 — Start the app

```bash
docker compose up --build
curl http://localhost:3000/health
```

### Minute 4 — Auth

Login as Sara (customer):

```bash
POST /api/auth/login
{ "email": "sara@example.com", "password": "password123" }
```

Copy the token.

### Minute 5 — Browse + order

```bash
GET /api/restaurants
GET /api/restaurants/1
POST /api/orders   (with Bearer token)
```

Explain validation: closed restaurant rejected, wrong menu item rejected, totals in cents.

### Minute 6 — Owner side

Login as Munir (owner), update order status:

```bash
PATCH /api/orders/1/status
{ "status": "confirmed" }
```

### Minute 7 — Code walk

Open `server.js` top to bottom:

1. config + knex  
2. auth middleware  
3. setupDb (tables + seed)  
4. routes  
5. error handler  
6. start()

---

## 5. Sample demo script (copy/paste)

### Login (customer)

```bash
curl -s -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"sara@example.com\",\"password\":\"password123\"}"
```

Save `token` from response.

### Place order

```bash
curl -s -X POST http://localhost:3000/api/orders ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE" ^
  -d "{\"restaurant_id\":1,\"delivery_address\":\"Apt 4B Sea View\",\"notes\":\"Extra raita\",\"items\":[{\"menu_item_id\":1,\"quantity\":2},{\"menu_item_id\":3,\"quantity\":1}]}"
```

### Owner login + status update

```bash
curl -s -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"munir@quickbite.local\",\"password\":\"password123\"}"
```

```bash
curl -s -X PATCH http://localhost:3000/api/orders/1/status ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer OWNER_TOKEN" ^
  -d "{\"status\":\"preparing\"}"
```

---

## 6. What to say about “why not many folders?”

For a teaching / timed demo, one clear file is better:

- faster to write by hand  
- easier for a student to follow  
- same endpoints and rules  
- Docker still required, so it matches the assessment environment  

If the project grew (payments, drivers, admin panel), then split into routes/services later.

---

## 7. Success checklist for the presenter

- [ ] `docker run hello-world` works  
- [ ] `docker compose up --build` starts cleanly  
- [ ] `/health` returns ok  
- [ ] Login returns token  
- [ ] Restaurants list shows seed data  
- [ ] Customer can place order  
- [ ] Owner can change status  
- [ ] Closed restaurant (`Green Bowl`) rejects orders  

---

## 8. One-sentence summary

**QuickBite is a Dockerized Express + Postgres API where customers order food with JWT auth and owners manage menus and order status — implemented in a small single-file backend for a fast, clear demo.**
