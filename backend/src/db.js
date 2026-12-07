import mysql from "mysql2/promise";

// Connection pool reuses open TCP connections to MariaDB instead of opening
// a slow new handshake on every HTTP request.
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "barberflow",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "barberflow",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10
});
