// QuickBite API - food delivery backend
// Created by Munir Abbas

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const knex = require('knex');

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'munir-quickbite-dev-secret';
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgres://quickbite:quickbite@localhost:5432/quickbite';

const db = knex({
  client: 'pg',
  connection: DATABASE_URL,
});

const app = express();
app.use(cors());
app.use(express.json());

// ---------- helpers ----------

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function signToken(user) {
  return jwt.sign(
    { email: user.email, role: user.role },
    JWT_SECRET,
    { subject: String(user.id), expiresIn: '24h' }
  );
}

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid token' });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    req.user = {
      id: Number(payload.sub),
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Token expired or invalid' });
  }
}

function requireOwner(req, res, next) {
  if (!req.user || req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Owner role required' });
  }
  next();
}

// ---------- setup db + seed ----------

async function setupDb() {
  const hasUsers = await db.schema.hasTable('users');
  if (!hasUsers) {
    await db.schema.createTable('users', (t) => {
      t.increments('id').primary();
      t.string('name', 120).notNullable();
      t.string('email', 180).notNullable().unique();
      t.string('password_hash', 255).notNullable();
      t.string('role', 20).notNullable().defaultTo('customer');
      t.timestamps(true, true);
    });

    await db.schema.createTable('restaurants', (t) => {
      t.increments('id').primary();
      t.string('name', 150).notNullable();
      t.string('cuisine', 80);
      t.string('address', 255);
      t.text('description');
      t.integer('owner_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
      t.boolean('is_open').notNullable().defaultTo(true);
      t.timestamps(true, true);
    });

    await db.schema.createTable('menu_items', (t) => {
      t.increments('id').primary();
      t.integer('restaurant_id').unsigned().notNullable()
        .references('id').inTable('restaurants').onDelete('CASCADE');
      t.string('name', 150).notNullable();
      t.text('description');
      t.integer('price_cents').notNullable(); // money as cents
      t.boolean('is_available').notNullable().defaultTo(true);
      t.timestamps(true, true);
    });

    await db.schema.createTable('orders', (t) => {
      t.increments('id').primary();
      t.integer('user_id').unsigned().notNullable()
        .references('id').inTable('users').onDelete('CASCADE');
      t.integer('restaurant_id').unsigned().notNullable()
        .references('id').inTable('restaurants').onDelete('CASCADE');
      t.string('status', 40).notNullable().defaultTo('pending');
      t.integer('total_cents').notNullable().defaultTo(0);
      t.string('delivery_address', 255).notNullable();
      t.text('notes');
      t.timestamps(true, true);
    });

    await db.schema.createTable('order_items', (t) => {
      t.increments('id').primary();
      t.integer('order_id').unsigned().notNullable()
        .references('id').inTable('orders').onDelete('CASCADE');
      t.integer('menu_item_id').unsigned().notNullable()
        .references('id').inTable('menu_items').onDelete('RESTRICT');
      t.string('item_name', 150).notNullable();
      t.integer('unit_price_cents').notNullable();
      t.integer('quantity').notNullable().defaultTo(1);
    });

    console.log('Tables created');
  }

  const count = await db('users').count('id as c').first();
  if (Number(count.c) === 0) {
    const hash = await bcrypt.hash('password123', 10);
    await db('users').insert([
      { id: 1, name: 'Munir Abbas', email: 'munir@quickbite.local', password_hash: hash, role: 'owner' },
      { id: 2, name: 'Sara Customer', email: 'sara@example.com', password_hash: hash, role: 'customer' },
      { id: 3, name: 'Ali Raza', email: 'ali@example.com', password_hash: hash, role: 'customer' },
    ]);
    await db.raw("SELECT setval(pg_get_serial_sequence('users','id'), (SELECT MAX(id) FROM users))");

    await db('restaurants').insert([
      {
        id: 1,
        name: 'Karachi Biryani House',
        cuisine: 'Pakistani',
        address: '12 Clifton Road, Karachi',
        description: 'Home-style biryani and BBQ',
        owner_id: 1,
        is_open: true,
      },
      {
        id: 2,
        name: 'Pizza Corner',
        cuisine: 'Italian',
        address: '88 Main Street',
        description: 'Thin crust pizza',
        owner_id: 1,
        is_open: true,
      },
      {
        id: 3,
        name: 'Green Bowl',
        cuisine: 'Healthy',
        address: '5 Park Avenue',
        description: 'Salads and bowls',
        owner_id: 1,
        is_open: false,
      },
    ]);
    await db.raw("SELECT setval(pg_get_serial_sequence('restaurants','id'), (SELECT MAX(id) FROM restaurants))");

    await db('menu_items').insert([
      { restaurant_id: 1, name: 'Chicken Biryani', description: 'Spicy basmati rice', price_cents: 65000, is_available: true },
      { restaurant_id: 1, name: 'Beef Seekh Kebab', description: '4 pieces with raita', price_cents: 48000, is_available: true },
      { restaurant_id: 1, name: 'Raita', description: 'Yogurt side', price_cents: 8000, is_available: true },
      { restaurant_id: 2, name: 'Margherita', description: 'Tomato, mozzarella', price_cents: 120000, is_available: true },
      { restaurant_id: 2, name: 'Pepperoni', description: 'Classic pepperoni', price_cents: 145000, is_available: true },
      { restaurant_id: 2, name: 'Garlic Bread', description: 'Side order', price_cents: 35000, is_available: false },
      { restaurant_id: 3, name: 'Quinoa Bowl', description: 'Quinoa, chickpeas, greens', price_cents: 95000, is_available: true },
    ]);

    console.log('Demo data seeded');
  }
}

// ---------- routes ----------

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'quickbite-api', time: new Date().toISOString() });
});

// Auth
app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) throw httpError(400, 'name, email and password are required');
    if (password.length < 6) throw httpError(400, 'password must be at least 6 characters');

    const existing = await db('users').where({ email: email.toLowerCase() }).first();
    if (existing) throw httpError(409, 'email already registered');

    const password_hash = await bcrypt.hash(password, 10);
    const [user] = await db('users')
      .insert({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password_hash,
        role: role === 'owner' ? 'owner' : 'customer',
      })
      .returning(['id', 'name', 'email', 'role', 'created_at']);

    res.status(201).json({ user, token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw httpError(400, 'email and password are required');

    const row = await db('users').where({ email: email.toLowerCase() }).first();
    if (!row) throw httpError(401, 'invalid email or password');

    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) throw httpError(401, 'invalid email or password');

    const user = { id: row.id, name: row.name, email: row.email, role: row.role };
    res.json({ user, token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

// Restaurants
app.get('/api/restaurants', async (req, res, next) => {
  try {
    let q = db('restaurants').select('*').orderBy('name');
    if (req.query.cuisine) q = q.whereILike('cuisine', req.query.cuisine);
    if (req.query.open === 'true') q = q.where({ is_open: true });
    res.json({ data: await q });
  } catch (err) {
    next(err);
  }
});

app.get('/api/restaurants/:id', async (req, res, next) => {
  try {
    const restaurant = await db('restaurants').where({ id: req.params.id }).first();
    if (!restaurant) throw httpError(404, 'restaurant not found');
    const menu = await db('menu_items').where({ restaurant_id: restaurant.id }).orderBy('name');
    res.json({ data: { ...restaurant, menu } });
  } catch (err) {
    next(err);
  }
});

app.post('/api/restaurants', auth, requireOwner, async (req, res, next) => {
  try {
    if (!req.body.name) throw httpError(400, 'name is required');
    const [row] = await db('restaurants')
      .insert({
        name: req.body.name.trim(),
        cuisine: req.body.cuisine || null,
        address: req.body.address || null,
        description: req.body.description || null,
        owner_id: req.user.id,
        is_open: req.body.is_open !== undefined ? Boolean(req.body.is_open) : true,
      })
      .returning('*');
    res.status(201).json({ data: row });
  } catch (err) {
    next(err);
  }
});

app.post('/api/restaurants/:id/menu-items', auth, requireOwner, async (req, res, next) => {
  try {
    const restaurant = await db('restaurants').where({ id: req.params.id }).first();
    if (!restaurant) throw httpError(404, 'restaurant not found');

    const { name, description, price_cents, is_available } = req.body;
    if (!name || price_cents == null) throw httpError(400, 'name and price_cents are required');

    const price = Number(price_cents);
    if (!Number.isInteger(price) || price < 0) {
      throw httpError(400, 'price_cents must be a non-negative integer');
    }

    const [item] = await db('menu_items')
      .insert({
        restaurant_id: restaurant.id,
        name: name.trim(),
        description: description || null,
        price_cents: price,
        is_available: is_available !== undefined ? Boolean(is_available) : true,
      })
      .returning('*');

    res.status(201).json({ data: item });
  } catch (err) {
    next(err);
  }
});

// Orders
const ALLOWED_STATUS = [
  'pending',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

app.post('/api/orders', auth, async (req, res, next) => {
  try {
    const { restaurant_id, items, delivery_address, notes } = req.body;
    if (!restaurant_id || !delivery_address) {
      throw httpError(400, 'restaurant_id and delivery_address are required');
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw httpError(400, 'items must be a non-empty array');
    }

    const restaurant = await db('restaurants').where({ id: restaurant_id }).first();
    if (!restaurant) throw httpError(404, 'restaurant not found');
    if (!restaurant.is_open) throw httpError(400, 'restaurant is currently closed');

    const menuIds = items.map((i) => i.menu_item_id);
    const menuRows = await db('menu_items')
      .whereIn('id', menuIds)
      .andWhere({ restaurant_id });

    if (menuRows.length !== new Set(menuIds).size) {
      throw httpError(400, 'one or more menu items are invalid for this restaurant');
    }

    const byId = Object.fromEntries(menuRows.map((m) => [m.id, m]));
    let total = 0;
    const lineItems = [];

    for (const line of items) {
      const menu = byId[line.menu_item_id];
      if (!menu) throw httpError(400, `menu item ${line.menu_item_id} not found`);
      if (!menu.is_available) throw httpError(400, `"${menu.name}" is not available right now`);

      const qty = Number(line.quantity) || 1;
      if (qty < 1) throw httpError(400, 'quantity must be at least 1');

      total += menu.price_cents * qty;
      lineItems.push({
        menu_item_id: menu.id,
        item_name: menu.name,
        unit_price_cents: menu.price_cents,
        quantity: qty,
      });
    }

    const order = await db.transaction(async (trx) => {
      const [created] = await trx('orders')
        .insert({
          user_id: req.user.id,
          restaurant_id,
          status: 'pending',
          total_cents: total,
          delivery_address: delivery_address.trim(),
          notes: notes || null,
        })
        .returning('*');

      await trx('order_items').insert(
        lineItems.map((li) => ({ ...li, order_id: created.id }))
      );

      const fullItems = await trx('order_items').where({ order_id: created.id });
      return { ...created, items: fullItems };
    });

    res.status(201).json({ data: order });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders', auth, async (req, res, next) => {
  try {
    const orders = await db('orders')
      .where({ user_id: req.user.id })
      .orderBy('created_at', 'desc');

    const result = [];
    for (const order of orders) {
      const items = await db('order_items').where({ order_id: order.id });
      result.push({ ...order, items });
    }
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders/:id', auth, async (req, res, next) => {
  try {
    const order = await db('orders').where({ id: req.params.id }).first();
    if (!order) throw httpError(404, 'order not found');
    if (req.user.role !== 'owner' && order.user_id !== req.user.id) {
      throw httpError(403, 'you cannot view this order');
    }
    const items = await db('order_items').where({ order_id: order.id });
    res.json({ data: { ...order, items } });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/orders/:id/status', auth, requireOwner, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!ALLOWED_STATUS.includes(status)) {
      throw httpError(400, `status must be one of: ${ALLOWED_STATUS.join(', ')}`);
    }
    const order = await db('orders').where({ id: req.params.id }).first();
    if (!order) throw httpError(404, 'order not found');

    const [updated] = await db('orders')
      .where({ id: order.id })
      .update({ status, updated_at: db.fn.now() })
      .returning('*');

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// ---------- errors ----------

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Resource already exists' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.message || 'Internal server error' });
});

// ---------- start ----------

async function start() {
  // wait a bit for postgres when running in docker
  for (let i = 0; i < 15; i++) {
    try {
      await db.raw('select 1');
      break;
    } catch (e) {
      console.log('Waiting for database...');
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  await setupDb();
  app.listen(PORT, () => {
    console.log(`QuickBite API on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
