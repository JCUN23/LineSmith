import IORedis from "ioredis";

async function main() {
    const redis = new IORedis("redis://localhost:6379");
    const backfillKeys = await redis.keys("bull:espn-backfill:*");
    const oddsKeys = await redis.keys("bull:odds-refresh:*");
    const allKeys = [...backfillKeys, ...oddsKeys];
    if (allKeys.length) await redis.del(...allKeys);
    console.log(`Cleared ${allKeys.length} keys`);
    await redis.quit();
}

main();