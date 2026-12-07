-- BarberFlow Schema, Stage 11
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
  nume VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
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

-- Stage 11: Two demo accounts, password for both: parola123 (bcrypt cost 10, distinct salts)
INSERT INTO users (id, nume, email, parola_hash) VALUES
  (1, 'Alex Morgan', 'alex@barberflow.local', '$2b$10$VzsbbvSvX1xeCZ3joG3L7e0jIL8.A0Y8qCLnBtZ/F7RUq/Eh.dvp2'),
  (2, 'Marcus Reed', 'marcus@barberflow.local', '$2b$10$HFA5AEE1YiIQ3gqqta6b9.yxY9arLAxWj9EVfMuje3PeDMuipcoEC');

-- Separate appointments per user to demonstrate strict multi-tenant data isolation
INSERT INTO appointments (
  user_id, barber_id, clientName, done, tag, serviceName, duration, price, description, appointment_date, appointment_time
) VALUES
  (1, 1, 'Alexander Pierce', FALSE, 'Combo', 'Haircut & Beard Trim', 60, '85 RON', 'Includes wash and styling', '2026-12-08', '10:00'),
  (1, 1, 'Marcus Vance', TRUE, 'Haircut', 'Classic Haircut', 40, '60 RON', 'Includes wash and styling', '2026-12-08', '11:10'),
  (1, 2, 'Julian Mercer', FALSE, 'Beard', 'Beard Trim with Razor', 30, '30 RON', 'Straight razor contouring & hot towel', '2026-12-09', '14:00'),
  (2, 3, 'Daniel Sterling', FALSE, 'Haircut', 'Medium Haircut (Fade)', 60, '75 RON', 'Scissors and fade, includes wash and styling', '2026-12-10', '15:00'),
  (2, NULL, 'Sebastian Cole', FALSE, 'Combo', 'Double Haircut (x2)', 90, '120 RON', 'Two haircuts, includes wash and styling', '2026-12-12', '10:00');
