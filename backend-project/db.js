const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'sms_database.sqlite');
let db = null;

async function getDatabase() {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON');
  initializeSchema();
  return db;
}

function initializeSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Users (
      userId        INTEGER PRIMARY KEY AUTOINCREMENT,
      fullName      TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password      TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('admin', 'staff')),
      createdAt     TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS Product (
      productCode     TEXT PRIMARY KEY,
      productName     TEXT NOT NULL,
      category        TEXT,
      quantityInStock INTEGER DEFAULT 0,
      unitPrice       REAL,
      supplierName    TEXT,
      dateReceived    TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS Warehouse (
      warehouseCode     TEXT PRIMARY KEY,
      warehouseName     TEXT NOT NULL,
      warehouseLocation TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS StockTransaction (
      transactionId   INTEGER PRIMARY KEY AUTOINCREMENT,
      transactionDate TEXT NOT NULL,
      quantityMoved   INTEGER NOT NULL,
      transactionType TEXT NOT NULL CHECK(transactionType IN ('IN', 'OUT')),
      productCode     TEXT,
      warehouseCode   TEXT,
      FOREIGN KEY (productCode) REFERENCES Product(productCode) ON DELETE SET NULL,
      FOREIGN KEY (warehouseCode) REFERENCES Warehouse(warehouseCode) ON DELETE SET NULL
    )
  `);

  const userCount = get('SELECT COUNT(*) as count FROM Users').count;
  if (userCount === 0) {
    const bcrypt = require('bcryptjs');
    const hash = bcrypt.hashSync('admin123', 10);
    run(
      'INSERT INTO Users (fullName, email, password, role) VALUES (?, ?, ?, ?)',
      'Mawombe Chakila', 'admin@stockhub.rw', hash, 'admin'
    );
    run(
      'INSERT INTO Users (fullName, email, password, role) VALUES (?, ?, ?, ?)',
      'Staff User', 'staff@stockhub.rw', bcrypt.hashSync('staff123', 10), 'staff'
    );
  }

  const productCount = get('SELECT COUNT(*) as count FROM Product').count;
  if (productCount === 0) {
    run("INSERT INTO Product VALUES ('PRD001', 'Laptop Dell XPS 15', 'Electronics', 25, 1200000, 'Dell Rwanda', '2026-01-15')");
    run("INSERT INTO Product VALUES ('PRD002', 'Office Chair', 'Furniture', 50, 85000, 'Furniture Ltd', '2026-02-01')");
    run("INSERT INTO Product VALUES ('PRD003', 'Wireless Mouse', 'Electronics', 100, 15000, 'Tech Supply Co', '2026-01-20')");
    run("INSERT INTO Product VALUES ('PRD004', 'Desk Lamp', 'Furniture', 30, 25000, 'Furniture Ltd', '2026-02-10')");
    run("INSERT INTO Product VALUES ('PRD005', 'Printer Paper (Box)', 'Office Supplies', 200, 12000, 'Paper House', '2026-03-01')");
    run("INSERT INTO Product VALUES ('PRD006', 'USB-C Hub', 'Electronics', 75, 35000, 'Tech Supply Co', '2026-03-05')");
    run("INSERT INTO Product VALUES ('PRD007', 'Standing Desk', 'Furniture', 10, 350000, 'ErgoWorks', '2026-02-20')");
  }

  const warehouseCount = get('SELECT COUNT(*) as count FROM Warehouse').count;
  if (warehouseCount === 0) {
    run("INSERT INTO Warehouse VALUES ('WH001', 'Main Warehouse', 'Kigali City')");
    run("INSERT INTO Warehouse VALUES ('WH002', 'East Branch', 'Rwamagana')");
    run("INSERT INTO Warehouse VALUES ('WH003', 'West Branch', 'Rubavu')");
  }

  const txnCount = get('SELECT COUNT(*) as count FROM StockTransaction').count;
  if (txnCount === 0) {
    run("INSERT INTO StockTransaction (transactionDate, quantityMoved, transactionType, productCode, warehouseCode) VALUES ('2026-01-20', 25, 'IN', 'PRD001', 'WH001')");
    run("INSERT INTO StockTransaction (transactionDate, quantityMoved, transactionType, productCode, warehouseCode) VALUES ('2026-02-05', 50, 'IN', 'PRD002', 'WH001')");
    run("INSERT INTO StockTransaction (transactionDate, quantityMoved, transactionType, productCode, warehouseCode) VALUES ('2026-02-15', 10, 'OUT', 'PRD001', 'WH002')");
    run("INSERT INTO StockTransaction (transactionDate, quantityMoved, transactionType, productCode, warehouseCode) VALUES ('2026-03-01', 100, 'IN', 'PRD003', 'WH001')");
    run("INSERT INTO StockTransaction (transactionDate, quantityMoved, transactionType, productCode, warehouseCode) VALUES ('2026-03-10', 5, 'OUT', 'PRD007', 'WH003')");
  }

  saveDatabase();
}

function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

function prepare(stmt, params) {
  const hasParams = params && params.length > 0;
  try {
    const compiled = db.prepare(stmt);
    if (hasParams) {
      compiled.bind(params);
    }
    return compiled;
  } catch (err) {
    throw err;
  }
}

function all(stmt, ...params) {
  const compiled = prepare(stmt, params);
  const results = [];
  while (compiled.step()) {
    results.push(compiled.getAsObject());
  }
  compiled.free();
  return results;
}

function get(stmt, ...params) {
  const compiled = prepare(stmt, params);
  let result = null;
  if (compiled.step()) {
    result = compiled.getAsObject();
  }
  compiled.free();
  return result;
}

function run(stmt, ...params) {
  const compiled = prepare(stmt, params);
  compiled.step();
  compiled.free();
  saveDatabase();
}

function exec(stmt) {
  db.run(stmt);
  saveDatabase();
}

function getLastInsertId() {
  const result = get('SELECT last_insert_rowid() as id');
  return result ? result.id : null;
}

module.exports = { getDatabase, all, get, run, exec, saveDatabase, getLastInsertId };
