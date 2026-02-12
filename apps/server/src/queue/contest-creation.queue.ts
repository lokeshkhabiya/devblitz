import { Queue } from "bullmq";
import { env } from "@devblitz-v1/env/server";
import { redis } from "./test-generation.queue";

const connection = redis;
const queueName = "devblitz-contest-creation";
const prefix = env.BULLMQ_PREFIX ?? "bull";

export type ContestCreationJobPayload = {
  creationJobId: string;
  contestId: string;
  prdText: string;
  name: string;
  description: string;
};

export const contestCreationQueue = new Queue<ContestCreationJobPayload>(queueName, {
  connection,
  prefix,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "exponential", delay: 3000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
