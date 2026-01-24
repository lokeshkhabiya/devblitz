import { participantController } from "@/controller/participant.controller";
import { roleMiddleware } from "@/middleware/role.middleware";
import { authMiddleware } from "@/middleware/auth.middleware";
import { Router } from "express";

const router: Router = Router();

router.get("/stats", authMiddleware, roleMiddleware(["PARTICIPANT"]), participantController.getParticipantStats);
router.get("/recent-submissions", authMiddleware, roleMiddleware(["PARTICIPANT"]), participantController.getRecentSubmissions);
router.get("/leaderboard-preview", authMiddleware, roleMiddleware(["PARTICIPANT"]), participantController.getLeaderboardPreview);
router.get("/submissions", authMiddleware, roleMiddleware(["PARTICIPANT"]), participantController.getParticipantSubmissions);

export default router;