import { auth } from "@devblitz-v1/auth";
import { env } from "@devblitz-v1/env/server";
import prisma from "@devblitz-v1/db";
import { toNodeHandler } from "better-auth/node";
import contestRoutes from "./routes/contest.routes";
import participantRoutes from "./routes/participant.routes";
import { testGenerationQueue, redis } from "./queue/test-generation.queue";
import { startContestStatusScheduler } from "./scheduler/contest-status.scheduler";
import cors from "cors";
import express from "express";
// import rateLimit from "express-rate-limit";

const app = express();

app.use(
    cors({
        origin: env.CORS_ORIGIN,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,
    })
);

// Rate limiting
// const globalLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     limit: 100,
//     standardHeaders: "draft-7",
//     legacyHeaders: false,
//     message: { success: false, message: "Too many requests, please try again later" },
// });

// const authLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     limit: 10,
//     standardHeaders: "draft-7",
//     legacyHeaders: false,
//     message: { success: false, message: "Too many auth attempts, please try again later" },
// });

// const writeLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     limit: 30,
//     standardHeaders: "draft-7",
//     legacyHeaders: false,
//     message: { success: false, message: "Too many requests, please try again later" },
// });

// app.use(globalLimiter);
app.all("/api/auth{/*path}", toNodeHandler(auth));

app.use(express.json());

app.get("/", (_req, res) => {
    res.status(200).send("OK");
});

// Health check - DB + Redis + uptime
const startTime = Date.now();

app.get("/api/health", async (_req, res) => {
    const health: Record<string, unknown> = {
        status: "ok",
        uptime: Math.floor((Date.now() - startTime) / 1000),
    };

    try {
        await prisma.$queryRaw`SELECT 1`;
        health.database = "connected";
    } catch {
        health.database = "disconnected";
        health.status = "degraded";
    }

    try {
        await redis.ping();
        health.redis = "connected";
    } catch {
        health.redis = "disconnected";
        health.status = "degraded";
    }

    const statusCode = health.status === "ok" ? 200 : 503;
    res.status(statusCode).json({ success: health.status === "ok", ...health });
});

app.get("/api/health/queue", async (_req, res) => {
    try {
        await redis.ping();
        const counts = await testGenerationQueue.getJobCounts();
        res.status(200).json({ success: true, redis: "connected", counts });
    } catch (e) {
        res.status(500).json({ success: false, error: (e as Error).message });
    }
});

app.use("/api/contest", contestRoutes);
app.use("/api/participant", participantRoutes);

app.listen(8000, () => {
    console.log("Server is running on http://localhost:8000");
    startContestStatusScheduler();
});
