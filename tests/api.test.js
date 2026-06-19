import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../server.js";

describe("apartments API", () => {
    it("lists apartments", async () => {
        const res = await request(app).get("/api/apartments");
        assert.equal(res.status, 200);
    });

    it("blocks an unauthenticated review", async () => {
        const res = await request(app)
            .post("/api/apartments/1/reviews")
            .send({ rating: 5, body: "Nice" });
        assert.equal(res.status, 401);
    });
});
