import "dotenv/config";
import { startBackfill } from "../lib/ingestion/queue";

// Kick off an NBA backfill from today going back to Oct 2024
startBackfill("nba", "basketball/nba", "20260313", "2025-26", "20241001")
    .then(() => {
        console.log("🏀 NBA backfill job enqueued!");
    });