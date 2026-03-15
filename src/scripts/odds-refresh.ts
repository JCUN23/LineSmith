import "dotenv/config";
import { startOddsRefresh } from "../lib/ingestion/queue";

startOddsRefresh().then(() => {
    console.log("📊 Odds refresh scheduled! Waiting for jobs...");
});

// Keep the process alive so the worker can process jobs
process.on("SIGINT", () => {
    console.log("Shutting down...");
    process.exit(0);
});