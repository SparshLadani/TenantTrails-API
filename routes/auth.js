import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { auth } from "./middleware.js";

const router = Router();

function signToken(id) {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function setCookie(res, token) {
    res.cookie("token", token, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
}

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
    const { name, email, password } = req.body;
    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
        "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
        [name, email, hash]
    );

    const token = signToken(result.insertId);
    setCookie(res, token);
    res.status(201).json({ user: { id: result.insertId, name, email } });
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    const [[user]] = await pool.query(
        "SELECT * FROM users WHERE email = ?", [email]
    );

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(user.id);
    setCookie(res, token);
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
});

// POST /api/auth/logout
router.post("/logout", (req, res) => {
    res.clearCookie("token");
    res.json({ ok: true });
});

// GET /api/auth/me
router.get("/me", auth, async (req, res) => {
    const [[user]] = await pool.query(
        "SELECT id, name, email FROM users WHERE id = ?", [req.user.id]
    );
    if (!user) return res.sendStatus(401);

    const [reviews] = await pool.query(`
        SELECT r.id, r.apt_id AS aptId, r.rating, r.body, r.created AS date,
               a.name AS aptName
        FROM reviews r
        JOIN apartments a ON r.apt_id = a.id
        WHERE r.user_id = ?
        ORDER BY r.created DESC
    `, [req.user.id]);

    res.json({ user, reviews });
});

export default router;
