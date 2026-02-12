import { contestController } from "@/controller/contest.controller";
import { authMiddleware } from "@/middleware/auth.middleware";
import { roleMiddleware } from "@/middleware/role.middleware";
import { handleDocumentUpload } from "@/middleware/upload.middleware";
import { Router } from "express";

const router: Router = Router();

router.post(
    "/create",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    handleDocumentUpload,
    contestController.createContest
);

router.get("/list",
    authMiddleware,
    roleMiddleware(["ORGANIZER","PARTICIPANT"]),
    contestController.getContestList
);

router.get(
    "/organizer/dashboard-stats",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.getOrganizerDashboardStats
);

router.get(
    "/:id",
    authMiddleware,
    roleMiddleware(["ORGANIZER", "PARTICIPANT"]),
    contestController.getContest
);

router.put(
    "/:id",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.updateContest
);

router.post(
    "/:id/publish",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.publishContest
);

router.get(
    "/:id/publish-status",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.getPublishStatus
);

router.get(
    "/:id/creation-status",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.getCreationStatus
);

router.post(
    "/:id/retry-publish",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.retryPublish
);


router.post(
    "/:id/join",
    authMiddleware,
    roleMiddleware(["PARTICIPANT"]),
    contestController.joinContest
)

router.post(
    "/chapters/:uuid/submit",
    authMiddleware,
    roleMiddleware(["PARTICIPANT"]),
    contestController.submitChapterResults
);

router.get(
    "/:id/participant-status",
    authMiddleware,
    roleMiddleware(["PARTICIPANT"]),
    contestController.getParticipantStatus
)

router.get(
    "/:id/chapters/:uuid",
    authMiddleware,
    roleMiddleware(["PARTICIPANT"]),
    contestController.getChapter
)

router.get(
    "/chapters/:uuid/test-file",
    authMiddleware,
    contestController.getChapterTestFile
);

router.post(
    "/chapters/:uuid/unlock-test/:testId",
    authMiddleware,
    roleMiddleware(["PARTICIPANT"]),
    contestController.unlockTest
);

router.get("/:id/leaderboard",
    authMiddleware,
    contestController.getLeaderboard
);

router.get(
    "/:id/live-stats",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.getLiveContestStats
);

router.post(
    "/:id/sync-leaderboard",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.syncLeaderboard
);

router.get("/chapters/:uuid/history",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.submissionHistory
);
router.delete("/:id",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
    contestController.deleteContest
);

export default router;