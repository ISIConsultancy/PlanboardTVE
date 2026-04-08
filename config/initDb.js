const db = require("./database");

// USERS TABLE
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'worker'))
  )
`);

// ORDERS TABLE
db.run(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER UNIQUE NOT NULL,
    order_number TEXT,
    customer_name TEXT,
    customer_number INTEGER,
    order_date TEXT,
    order_description TEXT
  )
`);

// PLANNING LINES TABLE
db.run(`
  CREATE TABLE IF NOT EXISTS planninglines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    planning_id INTEGER UNIQUE,
    plan_date TEXT,
    plan_time TEXT,
    actual_time TEXT,
    device TEXT,
    employee_id INTEGER,
    notes TEXT,
    b_color TEXT,
    start_time TEXT,
    end_time TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    FOREIGN KEY (employee_id) REFERENCES users(id)
  )
`);

console.log("✅ Database tables ensured");
