import jwt from "jsonwebtoken";

export function auth(req, res, next) {
    const header = req.headers.authorization; // "Bearer <token>"
    const token = header && header.split(" ")[1];
    if (!token) return res.status(401).json({ error: "No token" });

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next(); // token is valid
    } catch {
        res.status(401).json({ error: "Invalid token" });
    }
}
