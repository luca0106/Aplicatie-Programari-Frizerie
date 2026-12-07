import "dotenv/config"; // Loads backend/.env into process.env before other modules read it
import app from "./app.js";
import { pool } from "./db.js";

const PORT = Number(process.env.PORT) || 3001;

// Fail-fast check: verify database connectivity before accepting HTTP traffic
try {
  await pool.query("SELECT 1");
  console.log("Connected to MariaDB");
} catch (err) {
  console.error("Failed to connect to MariaDB:", err.message);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`BarberFlow API running at http://localhost:${PORT}`);
});
