import { Router } from "express";
import { pool } from "../db.js";
import { auth } from "./middleware.js";

const router = Router();

// GET /api/apartments the dashboard card list that fisplays all the apartments
router.get("/", async (req, res) => {
    const [rows] = await pool.query(`
        SELECT a.*,
               ROUND(AVG(r.rating), 1) AS rating,
               COUNT(r.id)             AS reviews
        FROM apartments a
        LEFT JOIN reviews r ON r.apt_id = a.id
        GROUP BY a.id
    `);
    res.json(rows);
});

// GET /api/apartments/:id shows one apartment + its reviews with author information
router.get("/:id", async (req, res) => {
    const { id } = req.params;

    const [[apt]] = await pool.query(
        "SELECT * FROM apartments WHERE id = ?", [id]
    );
    if (!apt) return res.status(404).json({ error: "Not found" });

    const [reviews] = await pool.query(`
        SELECT r.*, u.name AS author, u.initials
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.apt_id = ?
        ORDER BY r.created DESC
    `, [id]);

    res.json({ ...apt, reviews });
});

// POST /api/apartments/:id/reviews : using this api endpoint
// a user can add a review (must be logged in ofc, which is checked by verifying the JWT!)
router.post("/:id/reviews", auth, async (req, res) => {
    const { id } = req.params;
    const { rating, body } = req.body;
    const user_id = req.user.id;

    const [result] = await pool.query(
        "INSERT INTO reviews (apt_id, user_id, rating, body, created) VALUES (?, ?, ?, ?, CURDATE())",
        [id, user_id, rating, body]
    );

    res.status(201).json({ id: result.insertId });
});

// POST /api/reviews/:id/comments : using this
// api ednpoint a user can add a comment to a review 
// (must be logged in ofc, which is checked by verifying the JWT!)
router.post("/reviews/:id/comments", auth, async (req, res) => {
    const { id } = req.params;  // review id
    const { body } = req.body;
    const user_id = req.user.id;

    const [result] = await pool.query(
        "INSERT INTO comments (review_id, user_id, body, created) VALUES (?, ?, ?, CURDATE())",
        [id, user_id, body]
    );

    res.status(201).json({ id: result.insertId });
});

export default router;
