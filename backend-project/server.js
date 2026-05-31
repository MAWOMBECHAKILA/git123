require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'stockhub_jwt_secret_2026';

app.use(cors());
app.use(express.json());

// Initialize database before handling requests
let ready = false;
app.use(async (req, res, next) => {
  if (!ready) {
    await db.getDatabase();
    ready = true;
  }
  next();
});

// ==================== AUTH MIDDLEWARE ====================
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ==================== AUTH ROUTES ====================

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = db.get('SELECT * FROM Users WHERE email = ?', email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = jwt.sign(
      { userId: user.userId, email: user.email, fullName: user.fullName, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({
      token,
      user: { userId: user.userId, fullName: user.fullName, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { fullName, email, password, role } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'fullName, email, and password are required' });
    }
    const existing = db.get('SELECT email FROM Users WHERE email = ?', email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const hash = bcrypt.hashSync(password, 10);
    db.run(
      'INSERT INTO Users (fullName, email, password, role) VALUES (?, ?, ?, ?)',
      fullName, email, hash, role || 'staff'
    );
    const userId = db.getLastInsertId();
    const token = jwt.sign(
      { userId, email, fullName, role: role || 'staff' },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.status(201).json({
      token,
      user: { userId, fullName, email, role: role || 'staff' }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json(req.user);
});

// ==================== PRODUCT ROUTES ====================

app.get('/api/products', authenticate, (req, res) => {
  try {
    const products = db.all('SELECT * FROM Product ORDER BY productName');
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/:code', authenticate, (req, res) => {
  try {
    const product = db.get('SELECT * FROM Product WHERE productCode = ?', req.params.code);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', authenticate, (req, res) => {
  try {
    const { productCode, productName, category, quantityInStock, unitPrice, supplierName, dateReceived } = req.body;
    if (!productCode || !productName) {
      return res.status(400).json({ error: 'productCode and productName are required' });
    }
    const existing = db.get('SELECT productCode FROM Product WHERE productCode = ?', productCode);
    if (existing) {
      return res.status(409).json({ error: 'Product with this code already exists' });
    }
    db.run(
      'INSERT INTO Product (productCode, productName, category, quantityInStock, unitPrice, supplierName, dateReceived) VALUES (?, ?, ?, ?, ?, ?, ?)',
      productCode, productName, category || null, quantityInStock || 0, unitPrice || null, supplierName || null, dateReceived || null
    );
    const product = db.get('SELECT * FROM Product WHERE productCode = ?', productCode);
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:code', authenticate, (req, res) => {
  try {
    const { productName, category, quantityInStock, unitPrice, supplierName, dateReceived } = req.body;
    const existing = db.get('SELECT * FROM Product WHERE productCode = ?', req.params.code);
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    db.run(
      'UPDATE Product SET productName = ?, category = ?, quantityInStock = ?, unitPrice = ?, supplierName = ?, dateReceived = ? WHERE productCode = ?',
      productName ?? existing.productName,
      category ?? existing.category,
      quantityInStock ?? existing.quantityInStock,
      unitPrice ?? existing.unitPrice,
      supplierName ?? existing.supplierName,
      dateReceived ?? existing.dateReceived,
      req.params.code
    );
    const updated = db.get('SELECT * FROM Product WHERE productCode = ?', req.params.code);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/products/:code', authenticate, (req, res) => {
  try {
    const existing = db.get('SELECT * FROM Product WHERE productCode = ?', req.params.code);
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    db.run('DELETE FROM Product WHERE productCode = ?', req.params.code);
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== WAREHOUSE ROUTES ====================

app.get('/api/warehouses', authenticate, (req, res) => {
  try {
    const warehouses = db.all('SELECT * FROM Warehouse ORDER BY warehouseName');
    res.json(warehouses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/warehouses/:code', authenticate, (req, res) => {
  try {
    const wh = db.get('SELECT * FROM Warehouse WHERE warehouseCode = ?', req.params.code);
    if (!wh) return res.status(404).json({ error: 'Warehouse not found' });
    res.json(wh);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/warehouses', authenticate, (req, res) => {
  try {
    const { warehouseCode, warehouseName, warehouseLocation } = req.body;
    if (!warehouseCode || !warehouseName) {
      return res.status(400).json({ error: 'warehouseCode and warehouseName are required' });
    }
    const existing = db.get('SELECT warehouseCode FROM Warehouse WHERE warehouseCode = ?', warehouseCode);
    if (existing) {
      return res.status(409).json({ error: 'Warehouse with this code already exists' });
    }
    db.run(
      'INSERT INTO Warehouse (warehouseCode, warehouseName, warehouseLocation) VALUES (?, ?, ?)',
      warehouseCode, warehouseName, warehouseLocation || null
    );
    const wh = db.get('SELECT * FROM Warehouse WHERE warehouseCode = ?', warehouseCode);
    res.status(201).json(wh);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/warehouses/:code', authenticate, (req, res) => {
  try {
    const { warehouseName, warehouseLocation } = req.body;
    const existing = db.get('SELECT * FROM Warehouse WHERE warehouseCode = ?', req.params.code);
    if (!existing) return res.status(404).json({ error: 'Warehouse not found' });

    db.run(
      'UPDATE Warehouse SET warehouseName = ?, warehouseLocation = ? WHERE warehouseCode = ?',
      warehouseName ?? existing.warehouseName,
      warehouseLocation ?? existing.warehouseLocation,
      req.params.code
    );
    const updated = db.get('SELECT * FROM Warehouse WHERE warehouseCode = ?', req.params.code);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/warehouses/:code', authenticate, (req, res) => {
  try {
    const existing = db.get('SELECT * FROM Warehouse WHERE warehouseCode = ?', req.params.code);
    if (!existing) return res.status(404).json({ error: 'Warehouse not found' });
    db.run('DELETE FROM Warehouse WHERE warehouseCode = ?', req.params.code);
    res.json({ message: 'Warehouse deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== TRANSACTION ROUTES ====================

app.get('/api/transactions', authenticate, (req, res) => {
  try {
    const transactions = db.all(`
      SELECT st.*, p.productName, w.warehouseName
      FROM StockTransaction st
      LEFT JOIN Product p ON st.productCode = p.productCode
      LEFT JOIN Warehouse w ON st.warehouseCode = w.warehouseCode
      ORDER BY st.transactionDate DESC, st.transactionId DESC
    `);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/transactions/:id', authenticate, (req, res) => {
  try {
    const txn = db.get(`
      SELECT st.*, p.productName, w.warehouseName
      FROM StockTransaction st
      LEFT JOIN Product p ON st.productCode = p.productCode
      LEFT JOIN Warehouse w ON st.warehouseCode = w.warehouseCode
      WHERE st.transactionId = ?
    `, req.params.id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found' });
    res.json(txn);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/transactions', authenticate, (req, res) => {
  try {
    const { transactionDate, quantityMoved, transactionType, productCode, warehouseCode } = req.body;
    if (!transactionDate || !quantityMoved || !transactionType || !productCode || !warehouseCode) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (!['IN', 'OUT'].includes(transactionType)) {
      return res.status(400).json({ error: 'transactionType must be IN or OUT' });
    }

    const product = db.get('SELECT * FROM Product WHERE productCode = ?', productCode);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const wh = db.get('SELECT * FROM Warehouse WHERE warehouseCode = ?', warehouseCode);
    if (!wh) return res.status(404).json({ error: 'Warehouse not found' });

    if (transactionType === 'OUT' && product.quantityInStock < quantityMoved) {
      return res.status(400).json({ error: 'Insufficient stock quantity' });
    }

    db.run(
      'INSERT INTO StockTransaction (transactionDate, quantityMoved, transactionType, productCode, warehouseCode) VALUES (?, ?, ?, ?, ?)',
      transactionDate, quantityMoved, transactionType, productCode, warehouseCode
    );

    const delta = transactionType === 'IN' ? quantityMoved : -quantityMoved;
    db.run('UPDATE Product SET quantityInStock = quantityInStock + ? WHERE productCode = ?', delta, productCode);

    const txnId = db.getLastInsertId();
    const txn = db.get(`
      SELECT st.*, p.productName, w.warehouseName
      FROM StockTransaction st
      LEFT JOIN Product p ON st.productCode = p.productCode
      LEFT JOIN Warehouse w ON st.warehouseCode = w.warehouseCode
      WHERE st.transactionId = ?
    `, txnId);

    res.status(201).json(txn);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/transactions/:id', authenticate, (req, res) => {
  try {
    const txn = db.get('SELECT * FROM StockTransaction WHERE transactionId = ?', req.params.id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found' });

    const { transactionDate, quantityMoved, transactionType, productCode, warehouseCode } = req.body;
    if (!transactionDate || !quantityMoved || !transactionType || !productCode || !warehouseCode) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (!['IN', 'OUT'].includes(transactionType)) {
      return res.status(400).json({ error: 'transactionType must be IN or OUT' });
    }

    const product = db.get('SELECT * FROM Product WHERE productCode = ?', productCode);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const wh = db.get('SELECT * FROM Warehouse WHERE warehouseCode = ?', warehouseCode);
    if (!wh) return res.status(404).json({ error: 'Warehouse not found' });

    const oldDelta = txn.transactionType === 'IN' ? txn.quantityMoved : -txn.quantityMoved;
    db.run('UPDATE Product SET quantityInStock = quantityInStock - ? WHERE productCode = ?', oldDelta, txn.productCode);

    const newDelta = transactionType === 'IN' ? quantityMoved : -quantityMoved;
    if (transactionType === 'OUT') {
      const currentProduct = db.get('SELECT * FROM Product WHERE productCode = ?', productCode);
      if (currentProduct.quantityInStock < quantityMoved) {
        db.run('UPDATE Product SET quantityInStock = quantityInStock + ? WHERE productCode = ?', oldDelta, txn.productCode);
        return res.status(400).json({ error: 'Insufficient stock quantity' });
      }
    }
    db.run('UPDATE Product SET quantityInStock = quantityInStock + ? WHERE productCode = ?', newDelta, productCode);

    db.run(
      'UPDATE StockTransaction SET transactionDate = ?, quantityMoved = ?, transactionType = ?, productCode = ?, warehouseCode = ? WHERE transactionId = ?',
      transactionDate, quantityMoved, transactionType, productCode, warehouseCode, req.params.id
    );

    const updated = db.get(`
      SELECT st.*, p.productName, w.warehouseName
      FROM StockTransaction st
      LEFT JOIN Product p ON st.productCode = p.productCode
      LEFT JOIN Warehouse w ON st.warehouseCode = w.warehouseCode
      WHERE st.transactionId = ?
    `, req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/transactions/:id', authenticate, (req, res) => {
  try {
    const txn = db.get('SELECT * FROM StockTransaction WHERE transactionId = ?', req.params.id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found' });

    const delta = txn.transactionType === 'IN' ? -txn.quantityMoved : txn.quantityMoved;
    db.run('UPDATE Product SET quantityInStock = quantityInStock + ? WHERE productCode = ?', delta, txn.productCode);
    db.run('DELETE FROM StockTransaction WHERE transactionId = ?', req.params.id);

    res.json({ message: 'Transaction deleted and stock adjusted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== REPORT ROUTES ====================

app.get('/api/reports/stock-levels', authenticate, (req, res) => {
  try {
    const products = db.all(`
      SELECT 
        p.productCode,
        p.productName,
        p.category,
        p.quantityInStock,
        p.unitPrice,
        (p.quantityInStock * p.unitPrice) as totalValue,
        p.supplierName
      FROM Product p
      ORDER BY p.productName
    `);
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reports/stock-movements', authenticate, (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let query = `
      SELECT 
        st.transactionId,
        st.transactionDate,
        st.quantityMoved,
        st.transactionType,
        p.productName,
        p.productCode,
        w.warehouseName,
        w.warehouseCode
      FROM StockTransaction st
      LEFT JOIN Product p ON st.productCode = p.productCode
      LEFT JOIN Warehouse w ON st.warehouseCode = w.warehouseCode
      WHERE 1=1
    `;
    const params = [];
    if (startDate) {
      query += ' AND st.transactionDate >= ?';
      params.push(startDate);
    }
    if (endDate) {
      query += ' AND st.transactionDate <= ?';
      params.push(endDate);
    }
    query += ' ORDER BY st.transactionDate DESC, st.transactionId DESC';
    const movements = db.all(query, ...params);
    res.json(movements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reports/summary', authenticate, (req, res) => {
  try {
    const totalProducts = db.get('SELECT COUNT(*) as count FROM Product').count;
    const totalWarehouses = db.get('SELECT COUNT(*) as count FROM Warehouse').count;
    const totalTransactions = db.get('SELECT COUNT(*) as count FROM StockTransaction').count;
    const totalStockValue = db.get('SELECT COALESCE(SUM(quantityInStock * unitPrice), 0) as value FROM Product').value;
    const lowStockItems = db.get("SELECT COUNT(*) as count FROM Product WHERE quantityInStock <= 10").count;
    const totalStockIn = db.get("SELECT COALESCE(SUM(quantityMoved), 0) as total FROM StockTransaction WHERE transactionType = 'IN'").total;
    const totalStockOut = db.get("SELECT COALESCE(SUM(quantityMoved), 0) as total FROM StockTransaction WHERE transactionType = 'OUT'").total;

    res.json({
      totalProducts,
      totalWarehouses,
      totalTransactions,
      totalStockValue,
      lowStockItems,
      totalStockIn,
      totalStockOut
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== USER MANAGEMENT (admin only) ====================

app.get('/api/users', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const users = db.all('SELECT userId, fullName, email, role, createdAt FROM Users ORDER BY fullName');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:id', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const { fullName, email, role, password } = req.body;
    const existing = db.get('SELECT * FROM Users WHERE userId = ?', req.params.id);
    if (!existing) return res.status(404).json({ error: 'User not found' });
    if (password) {
      const hash = bcrypt.hashSync(password, 10);
      db.run('UPDATE Users SET fullName = ?, email = ?, role = ?, password = ? WHERE userId = ?',
        fullName ?? existing.fullName, email ?? existing.email, role ?? existing.role, hash, req.params.id);
    } else {
      db.run('UPDATE Users SET fullName = ?, email = ?, role = ? WHERE userId = ?',
        fullName ?? existing.fullName, email ?? existing.email, role ?? existing.role, req.params.id);
    }
    const user = db.get('SELECT userId, fullName, email, role, createdAt FROM Users WHERE userId = ?', req.params.id);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/users/:id', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const existing = db.get('SELECT * FROM Users WHERE userId = ?', req.params.id);
    if (!existing) return res.status(404).json({ error: 'User not found' });
    if (existing.role === 'admin' && db.get('SELECT COUNT(*) as count FROM Users WHERE role = ?', 'admin').count <= 1) {
      return res.status(400).json({ error: 'Cannot delete the last admin user' });
    }
    db.run('DELETE FROM Users WHERE userId = ?', req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`SMS Backend API running on http://localhost:${PORT}`);
});
