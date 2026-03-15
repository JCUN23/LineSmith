import { Queue, Worker } from "bullmq";
import { processBackfillJob } from "./worker";

// Use a Redis connection string (BullMQ will create the IORedis instance internally)
const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const parsed = new URL(redisUrl);

const connection = {
    host: parsed.hostname || "localhost",
    port: parsed.port ? parseInt(parsed.port) : 6379,
    password: parsed.password || undefined,
};

// Create a BullMQ Queue for backfill jobs
// A BullMQ Queue instance named something like "espn-backfill"
export const backfillQueue = new Queue("espn-backfill", { connection });
// A BullMQ Worker that processes jobs by calling processBackfillJob
export const backfillWorker = new Worker(
    "espn-backfill",
    async (job) => {
        const result = await processBackfillJob(job.data);
        // If result.nextDate is not null, enqueue the next job with the new date
        if (result.success && result.nextDate) {
            await backfillQueue.add("backfill", {
                ...job.data,
                date: result.nextDate,
            });
        }
        return result;
    },
    { connection, limiter: { max: 1, duration: 2000 } }
);

backfillWorker.on("completed", (job, result) => {
    console.log(`✅ [${job.data.sportKey}] ${job.data.date} — ${result.gamesUpserted} games`);
});

backfillWorker.on("failed", (job, err) => {
    console.error(`❌ [${job?.data.sportKey}] ${job?.data.date} — ${err.message}`);
});

// A helper function to kick off a backfill (adds the first job to the queue)
export async function startBackfill(sportKey: string, sportPath: string, startDate: string, season: string, stopDate: string) {
    await backfillQueue.add("backfill", {
        sportKey,
        sportPath,
        date: startDate,
        season,
        stopDate,
    });
}