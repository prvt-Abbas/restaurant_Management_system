-- ============================================================
-- Restaurant Management System - MySQL Schema
-- Database: restaurant_db
-- Run:  mysql -u root -p < database/schema.sql
--       (or import this file in phpMyAdmin / MySQL Workbench)
-- ============================================================

CREATE DATABASE IF NOT EXISTS restaurant_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE restaurant_db;

-- ---------------- Users & Roles ----------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','manager','waiter','chef','cashier') NOT NULL DEFAULT 'waiter',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------- Menu Categories ----------------
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  icon VARCHAR(50) DEFAULT '🍽️'
);

-- ---------------- Menu Items ----------------
CREATE TABLE IF NOT EXISTS menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(150) NOT NULL UNIQUE,
  description VARCHAR(500) DEFAULT '',
  price DECIMAL(10,2) NOT NULL,
  image_url VARCHAR(500) DEFAULT '',
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  prep_time_minutes INT DEFAULT 15,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- ---------------- Restaurant Tables ----------------
CREATE TABLE IF NOT EXISTS restaurant_tables (
  id INT AUTO_INCREMENT PRIMARY KEY,
  table_number INT NOT NULL UNIQUE,
  seats INT NOT NULL DEFAULT 4,
  status ENUM('available','occupied','reserved') NOT NULL DEFAULT 'available',
  location VARCHAR(100) DEFAULT 'Main Hall'
);

-- ---------------- Orders ----------------
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  table_id INT NULL,
  order_type ENUM('dine-in','takeaway','delivery') NOT NULL DEFAULT 'dine-in',
  status ENUM('pending','preparing','ready','served','completed','cancelled')
    NOT NULL DEFAULT 'pending',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  customer_name VARCHAR(100) DEFAULT 'Walk-in',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (table_id) REFERENCES restaurant_tables(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ---------------- Order Items ----------------
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_item_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
);

-- ---------------- Payments ----------------
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  method ENUM('cash','card','wallet') NOT NULL DEFAULT 'cash',
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('paid','refunded') NOT NULL DEFAULT 'paid',
  paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- ---------------- Simple Inventory ----------------
CREATE TABLE IF NOT EXISTS inventory_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  unit VARCHAR(50) NOT NULL DEFAULT 'kg',
  quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
  low_stock_threshold DECIMAL(10,2) NOT NULL DEFAULT 5
);

-- ============================================================
-- SEED DATA (safe to re-run: inserts use ON DUPLICATE KEY UPDATE)
-- ============================================================

INSERT INTO users (name, email, password_hash, role) VALUES
('Admin', 'admin@restaurant.com', '$2b$10$2RA2NkWDTtL51/D/FdQWFeRY.Er6yedoQNDkWNhm3MSkD6v0HFmby', 'admin')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO categories (id, name, icon) VALUES
(1, 'Starters', '🥗'), (2, 'Main Course', '🍛'), (3, 'Burgers & Fast Food', '🍔'),
(4, 'Desserts', '🍰'), (5, 'Drinks', '🥤')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO menu_items (category_id, name, description, price, prep_time_minutes) VALUES
(1, 'Chicken Wings', 'Crispy wings tossed in spicy sauce', 650.00, 15),
(1, 'French Fries', 'Golden fries with house seasoning', 350.00, 10),
(1, 'Chicken Soup', 'Hot and sour chicken soup', 450.00, 12),
(2, 'Chicken Karahi', 'Traditional desi karahi, half', 1450.00, 30),
(2, 'Chicken Biryani', 'Fragrant basmati biryani with raita', 550.00, 20),
(2, 'Beef Steak', 'Grilled steak with mashed potatoes', 1850.00, 25),
(3, 'Zinger Burger', 'Crispy zinger with fries', 750.00, 15),
(3, 'Beef Burger', 'Flame-grilled beef patty, cheese', 850.00, 15),
(4, 'Chocolate Lava Cake', 'Warm cake with molten chocolate', 500.00, 10),
(4, 'Kulfi Falooda', 'Traditional kulfi with falooda', 400.00, 8),
(5, 'Mint Margarita', 'Fresh mint, lemon and soda', 300.00, 5),
(5, 'Cold Coffee', 'Iced coffee with cream', 450.00, 7)
ON DUPLICATE KEY UPDATE description = VALUES(description), price = VALUES(price), prep_time_minutes = VALUES(prep_time_minutes);

INSERT INTO restaurant_tables (table_number, seats, status, location) VALUES
(1, 4, 'available', 'Main Hall'), (2, 4, 'available', 'Main Hall'),
(3, 6, 'available', 'Main Hall'), (4, 2, 'available', 'Window Side'),
(5, 4, 'available', 'Window Side'), (6, 8, 'available', 'Family Hall'),
(7, 4, 'available', 'Family Hall'), (8, 2, 'available', 'Outdoor')
ON DUPLICATE KEY UPDATE seats = VALUES(seats), status = VALUES(status), location = VALUES(location);

INSERT INTO inventory_items (name, unit, quantity, low_stock_threshold) VALUES
('Chicken', 'kg', 25, 5), ('Rice', 'kg', 40, 10),
('Potatoes', 'kg', 30, 5), ('Cheese', 'kg', 8, 2),
('Soft Drinks', 'bottles', 60, 12)
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), low_stock_threshold = VALUES(low_stock_threshold);
