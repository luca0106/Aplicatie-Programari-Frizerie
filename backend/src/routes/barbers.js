import { Router } from "express";
import { pool } from "../db.js";

const router = Router();
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns anonymized busy time intervals for a given date (and optional barber_id).
 * Exposes ONLY { id, barber_id, date, time, duration } — zero client names or user IDs.
 */
export async function getBusySlotsForDate(dateStr, barberId = null) {
  if (!ISO_DATE_REGEX.test(dateStr || "")) {
    return [];
  }

  if (barberId !== null && barberId !== undefined) {
    const [rows] = await pool.query(
      `SELECT id, barber_id, appointment_date AS date, appointment_time AS time, duration
       FROM appointments
       WHERE appointment_date = ? AND barber_id = ? AND done = FALSE`,
      [dateStr, barberId]
    );
    return rows;
  }

  const [rows] = await pool.query(
    `SELECT id, barber_id, appointment_date AS date, appointment_time AS time, duration
     FROM appointments
     WHERE appointment_date = ? AND done = FALSE`,
    [dateStr]
  );
  return rows;
}

// GET /barbers (shared list of studio specialists, used by the booking form select)
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT id, name FROM barbers ORDER BY name");
  res.json(rows);
});

// GET /barbers/busy?date=YYYY-MM-DD&barber_id=2 (privacy-preserving availability)
router.get("/busy", async (req, res) => {
  const dateStr = String(req.query.date ?? "");
  if (!ISO_DATE_REGEX.test(dateStr)) {
    return res.status(400).json({ error: "Valid date (YYYY-MM-DD) is required" });
  }

  const rawBarber = req.query.barber_id;
  const barberId =
    rawBarber !== undefined && rawBarber !== "" ? Number(rawBarber) : null;

  if (barberId !== null && (!Number.isInteger(barberId) || barberId <= 0)) {
    return res.status(400).json({ error: "Invalid barber_id" });
  }

  const slots = await getBusySlotsForDate(dateStr, barberId);
  // Strip internal appointment IDs before returning to public clients
  res.json(
    slots.map(({ barber_id, date, time, duration }) => ({
      barber_id,
      date,
      time,
      duration
    }))
  );
});

export default router;
