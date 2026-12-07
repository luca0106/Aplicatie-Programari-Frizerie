import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /barbers (shared list of studio specialists, used by the booking form select)
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT id, name FROM barbers ORDER BY name");
  res.json(rows);
});

export default router;
