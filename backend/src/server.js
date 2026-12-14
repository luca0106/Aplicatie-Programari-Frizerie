import "dotenv/config"; // Loads backend/.env in local dev; in Docker, env vars come from Compose
import app from "./app.js";
import { pool } from "./db.js";

const PORT = Number(process.env.PORT) || 3001;

// Fail-fast security guard: without a strong secret, JWTs could be forged
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET is missing or too short (minimum 32 characters).");
  process.exit(1);
}

// In Docker, MariaDB can need a few extra seconds on first boot: retry cleanly before exiting
async function waitForDb(attempts = 10, delayMs = 3000) {
  for (let i = 1; i <= attempts; i++) {
    try {
      await pool.query("SELECT 1");
      console.log("Connected to MariaDB");
      return;
    } catch (err) {
      console.log(`Database unavailable (${i}/${attempts}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  console.error("Could not connect to MariaDB after maximum retries.");
  process.exit(1);
}

await waitForDb();

app.listen(PORT, () => {
  console.log(`BarberFlow API running on port ${PORT}`);
});
