import { Router } from "express";
import { pool } from "../db.js";
import {
  hasScheduleCollision,
  parseId,
  validateAppointment
} from "../validation.js";

const router = Router();

// Stage 10: fixed demo user. In Stage 11 this is replaced by req.user.id from JWT.
const DEMO_USER_ID = 1;

// Explicit allowlist mapping validated JS fields -> SQL column identifiers
const FIELD_TO_COLUMN = {
  clientName: "clientName",
  done: "done",
  tag: "tag",
  barber_id: "barber_id",
  serviceName: "serviceName",
  duration: "duration",
  price: "price",
  desc: "description",
  date: "appointment_date",
  time: "appointment_time"
};

// LEFT JOIN with barbers so every appointment includes barber_name (or null if unassigned)
const SELECT_APPOINTMENT = `
  SELECT
    a.id,
    a.clientName,
    a.done,
    a.tag,
    a.barber_id,
    b.name AS barber_name,
    a.serviceName,
    a.duration,
    a.price,
    a.description AS \`desc\`,
    a.appointment_date AS date,
    a.appointment_time AS time,
    a.created_at
  FROM appointments a
  LEFT JOIN barbers b ON b.id = a.barber_id
`;

// MariaDB stores BOOLEAN as 0 or 1; convert to real boolean for the frontend
function mapAppointment(row) {
  return {
    ...row,
    title: row.clientName,
    barber: row.barber_name,
    done: Boolean(row.done)
  };
}

async function getAppointment(id, userId) {
  const [rows] = await pool.query(
    `${SELECT_APPOINTMENT} WHERE a.id = ? AND a.user_id = ?`,
    [id, userId]
  );
  return rows.length ? mapAppointment(rows[0]) : null;
}

// Validates :id and loads the row from MariaDB, or sends 400 / 404
async function loadAppointment(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid ID" });
    return null;
  }

  const appointment = await getAppointment(id, DEMO_USER_ID);
  if (!appointment) {
    res.status(404).json({ error: "Appointment not found" });
    return null;
  }
  return appointment;
}

async function getActiveAppointmentsForDate(userId, dateStr) {
  const [rows] = await pool.query(
    `SELECT id, appointment_date AS date, appointment_time AS time, duration, done
     FROM appointments
     WHERE user_id = ? AND appointment_date = ? AND done = FALSE`,
    [userId, dateStr]
  );
  return rows.map((row) => ({ ...row, done: Boolean(row.done) }));
}

// GET /appointments
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_APPOINTMENT} WHERE a.user_id = ? ORDER BY a.done ASC, a.created_at DESC, a.id DESC`,
    [DEMO_USER_ID]
  );
  res.json(rows.map(mapAppointment));
});

// GET /appointments/:id
router.get("/:id", async (req, res) => {
  const appointment = await loadAppointment(req, res);
  if (appointment) res.json(appointment);
});

// POST /appointments
router.post("/", async (req, res) => {
  const { errors, data } = validateAppointment(req.body ?? {});
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }

  if (data.date && data.time && !data.done) {
    const sameDay = await getActiveAppointmentsForDate(DEMO_USER_ID, data.date);
    if (hasScheduleCollision(data, sameDay)) {
      return res.status(400).json({
        error:
          "Selected time slot conflicts with an existing appointment (including the 10-minute studio break)"
      });
    }
  }

  // Parameterized query (?): user data travels separately from SQL -> no SQL injection
  const [result] = await pool.query(
    `INSERT INTO appointments
      (user_id, barber_id, clientName, done, tag, serviceName, duration, price, description, appointment_date, appointment_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      DEMO_USER_ID,
      data.barber_id,
      data.clientName,
      data.done,
      data.tag,
      data.serviceName,
      data.duration,
      data.price,
      data.desc,
      data.date,
      data.time
    ]
  );

  res.status(201).json(await getAppointment(result.insertId, DEMO_USER_ID));
});

// PATCH /appointments/:id (partial update)
router.patch("/:id", async (req, res) => {
  const appointment = await loadAppointment(req, res);
  if (!appointment) return;

  const { errors, data } = validateAppointment(req.body ?? {}, {
    partial: true
  });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }

  const fields = Object.keys(data).filter((key) => FIELD_TO_COLUMN[key]);
  if (fields.length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }

  const merged = { ...appointment, ...data };
  if (merged.date && merged.time && !merged.done) {
    const sameDay = await getActiveAppointmentsForDate(DEMO_USER_ID, merged.date);
    if (hasScheduleCollision(merged, sameDay, appointment.id)) {
      return res.status(400).json({
        error:
          "Selected time slot conflicts with an existing appointment (including the 10-minute studio break)"
      });
    }
  }

  const setClause = fields.map((key) => `${FIELD_TO_COLUMN[key]} = ?`).join(", ");
  await pool.query(
    `UPDATE appointments SET ${setClause} WHERE id = ? AND user_id = ?`,
    [...fields.map((key) => data[key]), appointment.id, DEMO_USER_ID]
  );

  res.json(await getAppointment(appointment.id, DEMO_USER_ID));
});

// DELETE /appointments/:id
router.delete("/:id", async (req, res) => {
  const appointment = await loadAppointment(req, res);
  if (!appointment) return;

  await pool.query("DELETE FROM appointments WHERE id = ? AND user_id = ?", [
    appointment.id,
    DEMO_USER_ID
  ]);
  res.status(204).end();
});

export default router;
