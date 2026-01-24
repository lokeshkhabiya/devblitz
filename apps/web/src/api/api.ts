import { env } from "@devblitz-v1/env/web";

const BASE_URL = env.NEXT_PUBLIC_SERVER_URL;
// const BASE_URL = "https://devblitz.lokeshhh.com";

export const contestApis = {
    CREATE_CONTEST: `${BASE_URL}/api/contest/create`,
    GET_CONTESTS: `${BASE_URL}/api/contest/list`,
    GET_CONTEST: `${BASE_URL}/api/contest/:id`,
    UPDATE_CONTEST: `${BASE_URL}/api/contest/:id`,
    DELETE_CONTEST: `${BASE_URL}/api/contest/:id`,
    PUBLISH_CONTEST: `${BASE_URL}/api/contest/:id/publish`,
    GET_PUBLISH_STATUS: `${BASE_URL}/api/contest/:id/publish-status`,
    RETRY_PUBLISH: `${BASE_URL}/api/contest/:id/retry-publish`,
    JOIN_CONTEST: `${BASE_URL}/api/contest/:id/join`,
    GET_PARTICIPANT_STATUS: `${BASE_URL}/api/contest/:id/participant-status`,
    GET_CHAPTER: `${BASE_URL}/api/contest/:id/chapters/:uuid`,
    SUBMIT_CHAPTER_RESULTS: `${BASE_URL}/api/contest/chapters/:uuid/submit`,
    GET_CHAPTER_TEST_FILE: `${BASE_URL}/api/contest/chapters/:uuid/test-file`,
    UNLOCK_TEST: `${BASE_URL}/api/contest/chapters/:uuid/unlock-test/:testId`,
    GET_LEADERBOARD: `${BASE_URL}/api/contest/:id/leaderboard`,
    GET_CHAPTER_SUBMISSION_HISTORY: `${BASE_URL}/api/contest/chapters/:uuid/history`,
}