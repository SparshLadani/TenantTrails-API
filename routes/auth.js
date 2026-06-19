import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";

const router = Router();

function signToken(id) {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
    const { name, email, password } = req.body;
    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
        "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
        [name, email, hash]
    );

    res.status(201).json({ token: signToken(result.insertId) });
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

    res.json({ token: signToken(user.id) });
});

export default router;
