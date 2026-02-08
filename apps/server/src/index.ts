import { auth } from "@devblitz-v1/auth";
import { env } from "@devblitz-v1/env/server";
import { toNodeHandler } from "better-auth/node";
import contestRoutes from "./routes/contest.routes";
import participantRoutes from "./routes/participant.routes";
import { testGenerationQueue } from "./queue/test-generation.queue";
import { startContestStatusScheduler } from "./scheduler/contest-status.scheduler";
import cors from "cors";
import express from "express";

const app = express();

app.use(
    cors({
        origin: env.CORS_ORIGIN,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,
    })
);

app.all("/api/auth{/*path}", toNodeHandler(auth));

app.use(express.json());

app.get("/", (_req, res) => {
    res.status(200).send("OK");
});

app.get("/api/health/queue", async (_req, res) => {
    try {
        const counts = await testGenerationQueue.getJobCounts();
        res.status(200).json({ success: true, counts });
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
