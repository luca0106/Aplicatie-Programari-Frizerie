-- BarberFlow Schema, Stage 10
-- Runs automatically on first boot of the MariaDB container
-- (mounted into /docker-entrypoint-initdb.d via docker-compose.yml)

-- Ensures UTF-8 (including diacritics) is stored properly from initial seed data
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS barberflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE barberflow;

DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS barbers;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE barbers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE appointments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  barber_id INT UNSIGNED NULL,
  clientName VARCHAR(100) NOT NULL,
  done BOOLEAN NOT NULL DEFAULT FALSE,
  tag ENUM('Combo', 'Haircut', 'Beard') NOT NULL DEFAULT 'Combo',
  serviceName VARCHAR(100) NOT NULL DEFAULT 'Haircut & Beard Trim',
  duration INT UNSIGNED NOT NULL DEFAULT 60,
  price VARCHAR(40) NOT NULL DEFAULT '85 RON',
  description VARCHAR(200) NOT NULL DEFAULT 'Includes wash and styling',
  appointment_date VARCHAR(10) NULL,
  appointment_time VARCHAR(5) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_appointments_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_appointments_barber
    FOREIGN KEY (barber_id) REFERENCES barbers (id) ON DELETE SET NULL,
  INDEX idx_appointments_user (user_id)
);

-- Seed specialists (barbers)
INSERT INTO barbers (name) VALUES
  ('Nicholas Andrei'),
  ('Madalin Plesa'),
  ('Alexandru Ionescu');

-- Stage 10: fixed demo user; full JWT authentication arrives in Stage 11
INSERT INTO users (id, name, email, password_hash)
VALUES (1, 'Demo Studio Manager', 'demo@barberflow.local', 'not-set-until-s11');

-- Seed appointments (includes one with barber_id = NULL to demonstrate LEFT JOIN)
INSERT INTO appointments (
  user_id, barber_id, clientName, done, tag, serviceName, duration, price, description, appointment_date, appointment_time
) VALUES
  (1, 1, 'Alexander Pierce', FALSE, 'Combo', 'Haircut & Beard Trim', 60, '85 RON', 'Includes wash and styling', '2026-12-08', '10:00'),
  (1, 1, 'Marcus Vance', TRUE, 'Haircut', 'Classic Haircut', 40, '60 RON', 'Includes wash and styling', '2026-12-08', '11:10'),
  (1, 2, 'Julian Mercer', FALSE, 'Beard', 'Beard Trim with Razor', 30, '30 RON', 'Straight razor contouring & hot towel', '2026-12-09', '14:00'),
  (1, NULL, 'Daniel Sterling', FALSE, 'Haircut', 'Medium Haircut (Fade)', 60, '75 RON', 'Scissors and fade, includes wash and styling', '2026-12-12', '10:00');
