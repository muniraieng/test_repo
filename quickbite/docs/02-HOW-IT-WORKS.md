# How QuickBite Works (Project Flow)

Created by Munir Abbas

Simple English explanation of the system for demos and teaching.

---

## 1. What is QuickBite?

QuickBite is a **food delivery backend API**.

It is not a full mobile app UI. It is the **server side**:

- users register / login
- restaurants and menus are listed
- customers place orders
- owners update order status

Client apps (Postman, curl, future mobile/web app) talk to this API over HTTP.

---

## 2. Tools used

| Tool | Why |
|------|-----|
| **Node.js** | JavaScript runtime for the server |
| **Express** | HTTP routes (`/api/...`) |
| **PostgreSQL** | Stores users, restaurants, menu, orders |
| **Knex.js** | Query builder / table creation |
| **bcryptjs** | Hash passwords |
| **jsonwebtoken (JWT)** | Login tokens |
| **Docker + Compose** | Run API + DB together with one command |

Almost all code is in **one file**: `server.js`.

That keeps the project small enough to rewrite by hand in about 30 minutes.

---

## 3. High-level system flow

```text
  Client (curl / Postman / app)
           |
           |  HTTP JSON
           v
   +------------------+
   |  QuickBite API   |   Express in server.js
   |  (Docker: api)   |
   +--------+---------+
            |
            |  SQL via Knex
            v
   +------------------+
   |   PostgreSQL     |   Docker: db
   +------------------+
```

1. Client sends request (login, list restaurants, place order…)
2. API checks body / token if needed
3. API reads or writes Postgres
4. API returns JSON

---

## 4. Client ↔ server flow

### A) Register / Login

1. Client `POST /api/auth/register` or `/api/auth/login`
2. Server checks email/password
3. Password is checked against **hashed** value in DB (never plain text)
4. Server returns **JWT token**
5. Client saves token and sends it later:

```http
Authorization: Bearer <token>
```

### B) Browse restaurants

1. Client `GET /api/restaurants` (no login needed)
2. Optional filters: `?open=true`, `?cuisine=Pakistani`
3. Client `GET /api/restaurants/1` to see menu items

### C) Place order (customer)

1. Client logs in → gets token
2. Client `POST /api/orders` with:
   - restaurant id
   - delivery address
   - list of menu item ids + quantities
3. Server checks:
   - restaurant exists and is open
   - menu items belong to that restaurant
   - items are available
4. Server calculates total in **cents**
5. Server saves order + order_items in one **transaction**
6. Returns order with status `pending`

### D) Owner updates status

1. Owner logs in (role = `owner`)
2. `PATCH /api/orders/:id/status` with new status
3. Allowed: pending → confirmed → preparing → out_for_delivery → delivered (or cancelled)

---

## 5. Data model (simple)

```text
users
  id, name, email, password_hash, role (customer|owner)

restaurants
  id, name, cuisine, address, owner_id, is_open

menu_items
  id, restaurant_id, name, price_cents, is_available

orders
  id, user_id, restaurant_id, status, total_cents, delivery_address

order_items
  id, order_id, menu_item_id, item_name, unit_price_cents, quantity
```

Prices use **integer cents** so we avoid float money bugs.

Order line stores `item_name` + price snapshot so later menu edits do not rewrite history.

---

## 6. Auth rules (short)

| Action | Who |
|--------|-----|
| Register / login | anyone |
| List restaurants / menu | anyone |
| Create restaurant / menu item | owner + JWT |
| Place / list own orders | logged-in user |
| View any order | owner, or the customer who owns it |
| Update order status | owner |

---

## 7. What happens on server start

Inside `server.js` → `start()`:

1. Wait until Postgres accepts connections
2. If tables missing → create them
3. If no users → insert demo users, restaurants, menu
4. Listen on port 3000

So first `docker compose up` is enough — no separate migrate command needed.

---

## 8. Why this shape is good for a demo

- Few files → easy to open and explain
- Real stack (Express + Postgres + Docker) matching the assessment
- Full business path: auth → menu → order → status
- One file of logic → student can follow top to bottom
