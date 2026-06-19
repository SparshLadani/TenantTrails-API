import { Router } from "express";
import multer from "multer";
import cloudinary from "../cloudinary.js";
import { auth } from "./middleware.js";

const router = Router();

// memoryStorage keeps the file in RAM as a Buffer instead of saving to disk
const upload = multer({ storage: multer.memoryStorage() });

// POST /api/upload  — protected, accepts a single file field named "image"
router.post("/", auth, upload.single("image"), async (req, res) => {
    const result = await new Promise((ok, no) =>
        cloudinary.uploader.upload_stream(
            { folder: "tenanttrails" },
            (e, r) => e ? no(e) : ok(r)
        ).end(req.file.buffer)
    );

    // Return the CDN URL — save this on whatever record the image belongs to
    res.json({ url: result.secure_url });
});

export default router;
