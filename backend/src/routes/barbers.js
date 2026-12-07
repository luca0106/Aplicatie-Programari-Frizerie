import { Router } from "express";
import { pool } from "../db.js";
import { hasScheduleCollision } from "../validation.js";

const router = Router();
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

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

/**
 * Checks whether the studio still has at least one free chair at (date, time, duration),
 * respecting total number of barbers and the 10-minute break buffer.
 */
export async function hasStudioCapacity(candidate, ignoreId = null) {
  const [barbers] = await pool.query("SELECT id FROM barbers");
  if (barbers.length === 0) return true;

  const sameDay = await getBusySlotsForDate(candidate.date);
  const overlapping = sameDay.filter(
    (slot) =>
      slot.id !== ignoreId &&
      hasScheduleCollision(candidate, [slot], ignoreId)
  );
  return overlapping.length < barbers.length;
}

/**
 * Least-Loaded Load Balancer:
 * Finds all barbers free at (date, time, duration) and picks the one with
 * the fewest active bookings on that date.
 */
export async function pickLeastLoadedBarber(
  dateStr,
  timeStr,
  duration = 40,
  ignoreId = null
) {
  const [barbers] = await pool.query("SELECT id, name FROM barbers ORDER BY id");
  if (barbers.length === 0) return null;

  const sameDay = await getBusySlotsForDate(dateStr);
  const candidate = { date: dateStr, time: timeStr, duration, done: false };

  const availableBarbers = barbers
    .map((barber) => {
      const barberSlots = sameDay.filter(
        (s) => s.barber_id === barber.id && s.id !== ignoreId
      );
      const isBusy = hasScheduleCollision(candidate, barberSlots, ignoreId);
      return {
        ...barber,
        isBusy,
        dailyBookings: barberSlots.length
      };
    })
    .filter((b) => !b.isBusy)
    .sort((a, b) => a.dailyBookings - b.dailyBookings || a.id - b.id);

  return availableBarbers[0] || null;
}

// GET /barbers (shared list of studio specialists, used by the booking form select)
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT id, name FROM barbers ORDER BY name");
  res.json(rows);
});

// GET /barbers/busy?date=YYYY-MM-DD[&barber_id=2] (privacy-preserving availability)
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
  res.json(
    slots.map(({ barber_id, date, time, duration }) => ({
      barber_id,
      date,
      time,
      duration
    }))
  );
});

// GET /barbers/recommend?date=YYYY-MM-DD&time=HH:MM&duration=40 (Least-Loaded assignment)
router.get("/recommend", async (req, res) => {
  const dateStr = String(req.query.date ?? "");
  const timeStr = String(req.query.time ?? "");
  const duration = Number(req.query.duration) || 40;

  if (!ISO_DATE_REGEX.test(dateStr) || !TIME_24H_REGEX.test(timeStr)) {
    return res
      .status(400)
      .json({ error: "Valid date (YYYY-MM-DD) and time (HH:MM) are required" });
  }

  const best = await pickLeastLoadedBarber(dateStr, timeStr, duration);
  if (!best) {
    return res
      .status(409)
      .json({ error: "All specialists are booked at this time slot" });
  }

  res.json({
    barber: { id: best.id, name: best.name },
    dailyBookings: best.dailyBookings
  });
});

export default router;
