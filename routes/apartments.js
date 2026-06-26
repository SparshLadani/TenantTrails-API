import { Router } from "express";
import { pool } from "../db.js";
import { auth } from "./middleware.js";

const router = Router();

// GET /api/apartments — dashboard card list
router.get("/", async (req, res) => {
    const [rows] = await pool.query(`
        SELECT a.*,
               ROUND(AVG(r.rating), 1) AS rating,
               COUNT(r.id) AS reviewCount
        FROM apartments a
        LEFT JOIN reviews r ON r.apt_id = a.id
        GROUP BY a.id
    `);
    res.json(rows);
});

// GET /api/apartments/:id — one apartment
router.get("/:id", async (req, res) => {
    const { id } = req.params;

    const [[apt]] = await pool.query(`
        SELECT a.*, ROUND(AVG(r.rating), 1) AS rating, COUNT(r.id) AS reviewCount
        FROM apartments a
        LEFT JOIN reviews r ON r.apt_id = a.id
        WHERE a.id = ?
        GROUP BY a.id
    `, [id]);
    if (!apt) return res.status(404).json({ error: "Not found" });

    const [reviews] = await pool.query(`
        SELECT r.id, r.apt_id AS aptId, r.user_id AS userId,
               r.rating, r.body, r.created AS date, u.name AS author
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.apt_id = ?
        ORDER BY r.created DESC
    `, [id]);

    res.json({ ...apt, reviews });
});

// GET /api/apartments/:id/reviews — reviews for one apartment
router.get("/:id/reviews", async (req, res) => {
    const { id } = req.params;
    const [reviews] = await pool.query(`
        SELECT r.id, r.apt_id AS aptId, r.user_id AS userId,
               r.rating, r.body, r.created AS date, u.name AS author
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.apt_id = ?
        ORDER BY r.created DESC
    `, [id]);
    res.json(reviews);
});

// POST /api/apartments/:id/reviews — add a review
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

// PATCH /api/apartments/:id/image — save a Cloudinary URL to an apartment
router.patch("/:id/image", auth, async (req, res) => {
    const { image } = req.body;
    await pool.query("UPDATE apartments SET image = ? WHERE id = ?", [image, req.params.id]);
    res.json({ ok: true });
});

// PUT /api/apartments/reviews/:id — edit a review (owner only)
router.put("/reviews/:id", auth, async (req, res) => {
    const [[review]] = await pool.query(
        "SELECT user_id FROM reviews WHERE id = ?", [req.params.id]
    );
    if (!review) return res.status(404).json({ error: "Not found" });
    if (review.user_id !== req.user.id) return res.status(403).json({ error: "Not your review" });

    const { rating, body } = req.body;
    await pool.query(
        "UPDATE reviews SET rating = ?, body = ? WHERE id = ?",
        [rating, body, req.params.id]
    );
    res.json({ ok: true });
});

// DELETE /api/apartments/reviews/:id — delete a review (owner only)
router.delete("/reviews/:id", auth, async (req, res) => {
    const [[review]] = await pool.query(
        "SELECT user_id FROM reviews WHERE id = ?", [req.params.id]
    );
    if (!review) return res.status(404).json({ error: "Not found" });
    if (review.user_id !== req.user.id) return res.status(403).json({ error: "Not your review" });

    await pool.query("DELETE FROM reviews WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
});

// POST /api/apartments/reviews/:id/comments — add a comment
router.post("/reviews/:id/comments", auth, async (req, res) => {
    const { id } = req.params;
    const { body } = req.body;
    const user_id = req.user.id;

    const [result] = await pool.query(
        "INSERT INTO comments (review_id, user_id, body, created) VALUES (?, ?, ?, CURDATE())",
        [id, user_id, body]
    );

    res.status(201).json({ id: result.insertId });
});

export default router;
