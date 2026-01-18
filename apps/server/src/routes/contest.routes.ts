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

router.get(
    "/:id",
    authMiddleware,
    roleMiddleware(["ORGANIZER"]),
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
    "/chapters/:uuid/participant-status",
    authMiddleware,
    roleMiddleware(["PARTICIPANT"]),
    contestController.getParticipantStatus
)

router.get("/list", authMiddleware, contestController.getContestList);

router.get(
    "/chapters/:uuid/test-file",
    authMiddleware,
    contestController.getChapterTestFile
)

export default router;