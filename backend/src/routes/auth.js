import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const BCRYPT_COST = 10;

function createToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
  );
}

// Password hash is never sent to clients
function publicUser(user) {
  const displayName = user.nume ?? user.name ?? "";
  return {
    id: user.id,
    name: displayName,
    nume: displayName,
    email: user.email
  };
}

// POST /auth/register
// Accepts { nume, email, parola } (required by course spec) and { name, email, password } aliases
router.post("/register", async (req, res) => {
  const nume = String(req.body?.nume ?? req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const parola = String(req.body?.parola ?? req.body?.password ?? "");

  if (!nume) {
    return res.status(400).json({ error: "Full name is required" });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: "Invalid email address" });
  }
  if (parola.length < PASSWORD_MIN) {
    return res
      .status(400)
      .json({ error: `Password must be at least ${PASSWORD_MIN} characters` });
  }

  const parolaHash = await bcrypt.hash(parola, BCRYPT_COST);

  try {
    const [result] = await pool.query(
      "INSERT INTO users (nume, email, parola_hash) VALUES (?, ?, ?)",
      [nume, email, parolaHash]
    );
    const user = { id: result.insertId, nume, email };
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ error: "An account with this email already exists" });
    }
    throw err;
  }
});

// POST /auth/login
router.post("/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const parola = String(req.body?.parola ?? req.body?.password ?? "");

  const [rows] = await pool.query(
    "SELECT id, nume, email, parola_hash FROM users WHERE email = ?",
    [email]
  );
  const user = rows[0];

  // Identical error message for non-existent email and wrong password (prevents user enumeration)
  const ok = user ? await bcrypt.compare(parola, user.parola_hash) : false;
  if (!ok) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  res.json({ token: createToken(user), user: publicUser(user) });
});

// GET /auth/me (verifies token and returns the current authenticated user)
router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, nume, email FROM users WHERE id = ?",
    [req.user.id]
  );
  if (rows.length === 0) {
    return res.status(401).json({ error: "User account no longer exists" });
  }
  res.json(publicUser(rows[0]));
});

export default router;
