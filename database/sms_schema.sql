-- ============================================================
-- Stock Management System (SMS) - Database Schema
-- StockHub Ltd, Kigali City, Rwanda
-- ============================================================
-- NOTE: This schema is designed for SQLite.
-- For MySQL, replace AUTOINCREMENT with AUTO_INCREMENT
-- and TEXT CHECK with ENUM('IN','OUT').
-- ============================================================

CREATE DATABASE IF NOT EXISTS SMS;
USE SMS;

-- ----------------------------------------
-- Table: Product
-- ----------------------------------------
CREATE TABLE IF NOT EXISTS Product (
    productCode     VARCHAR(50) PRIMARY KEY,
    productName     VARCHAR(100) NOT NULL,
    category        VARCHAR(100),
    quantityInStock INTEGER DEFAULT 0,
    unitPrice       DECIMAL(10, 2),
    supplierName    VARCHAR(200),
    dateReceived    DATE
);

-- ----------------------------------------
-- Table: Warehouse
-- ----------------------------------------
CREATE TABLE IF NOT EXISTS Warehouse (
    warehouseCode   VARCHAR(50) PRIMARY KEY,
    warehouseName   VARCHAR(100) NOT NULL,
    warehouseLocation VARCHAR(200)
);

-- ----------------------------------------
-- Table: StockTransaction
-- ----------------------------------------
CREATE TABLE IF NOT EXISTS StockTransaction (
    transactionId   INTEGER PRIMARY KEY AUTOINCREMENT,
    transactionDate DATE NOT NULL,
    quantityMoved   INTEGER NOT NULL,
    transactionType TEXT NOT NULL CHECK(transactionType IN ('IN', 'OUT')),
    productCode     VARCHAR(50),
    warehouseCode   VARCHAR(50),
    FOREIGN KEY (productCode) REFERENCES Product(productCode) ON DELETE SET NULL,
    FOREIGN KEY (warehouseCode) REFERENCES Warehouse(warehouseCode) ON DELETE SET NULL
);

-- ----------------------------------------
-- Indexes for performance
-- ----------------------------------------
CREATE INDEX IF NOT EXISTS idx_transaction_product ON StockTransaction(productCode);
CREATE INDEX IF NOT EXISTS idx_transaction_warehouse ON StockTransaction(warehouseCode);
CREATE INDEX IF NOT EXISTS idx_transaction_date ON StockTransaction(transactionDate);
