import "dotenv/config";
import { processOddsRefresh } from "../lib/ingestion/odds";

async function main() {
    console.log("🏀 Running NBA odds refresh...");
    const result = await processOddsRefresh("basketball_nba");
    console.log(result);

    console.log("⚽ Running EPL odds refresh...");
    const eplResult = await processOddsRefresh("soccer_epl");
    console.log(eplResult);

    console.log("⚽ Running La Liga odds refresh...");
    const laLigaResult = await processOddsRefresh("soccer_spain_la_liga");
    console.log(laLigaResult);

    process.exit(0);
}

main().catch(console.error);