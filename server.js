import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import "dotenv/config";
import authRoutes from "./routes/auth.js";
import apartmentRoutes from "./routes/apartments.js";
import uploadRoutes from "./routes/upload.js";

const app = express();

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/apartments", apartmentRoutes);
app.use("/api/upload", uploadRoutes);

export default app;

app.listen(3000, () => {
    console.log("API is running on http://localhost:3000");
});
