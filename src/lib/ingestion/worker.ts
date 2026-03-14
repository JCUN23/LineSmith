import { prisma } from "@/lib/db";
import { fetchEspnScoreboard, parseEspnGames, upsertGames } from "./espn";

type BackfillJobData = {
    sportKey: string;    // "nba", "nfl", "epl"
    sportPath: string;   // "basketball/nba", "football/nfl", "soccer/eng.1"
    date: string;        // "20260313" format
    season: string;      // "2025-26"
    stopDate: string;  // "20231001" — don't go further back than this
};

type BackfillResult = {
    success: boolean;
    gamesUpserted: number;
    nextDate: string | null;  // null means "stop backfilling"
};

export async function processBackfillJob(data: BackfillJobData): Promise<BackfillResult> {
    // Steps:
    // 1. Look up the sport ID from sportKey
    const sport = await prisma.sport.findUnique({ where: { key: data.sportKey } });
    if (!sport) {
        console.error(`Sport with key ${data.sportKey} not found`);
        return { success: false, gamesUpserted: 0, nextDate: null };
    }
    const sportId = sport.id;
    // 2. Load all teams for that sport, build the abbreviation → id    map
    const teams = await prisma.team.findMany({ where: { sportId } });
    const teamMap = new Map<string, string>(
        teams.map((t: { abbreviation: string; id: string }) => [t.abbreviation, t.id])
    );
    const espnData = await fetchEspnScoreboard(data.sportPath, data.date);
    // 4. Handle the case where fetch returns null (API error)
    if (!espnData) {
        console.error(`Failed to fetch ESPN scoreboard for ${data.sportPath} on ${data.date}`);
        return { success: false, gamesUpserted: 0, nextDate: null };
    }
    // 5. Parse the games
    const games = parseEspnGames(espnData);
    // 6. Upsert them (you'll need to pass season through somehow)
    const gamesUpserted = await upsertGames(games, sportId, teamMap, data.season);
    // 7. Log to ingestion_logs
    await prisma.ingestionLog.create({
        data: {
            source: "espn",
            sportKey: data.sportKey,
            operation: "backfill_games",
            status: "completed",
            recordCount: gamesUpserted,
            metadata: { date: data.date },
            startedAt: new Date(),
            completedAt: new Date(),
        }
    });
    // 8. Calculate the next date (one day earlier)
    const currentDate = new Date(data.date.slice(0, 4) + "-" + data.date.slice(4, 6) + "-" + data.date.slice(6, 8));
    const nextDateObj = new Date(currentDate.getTime() - 24 * 60 * 60 * 1000);
    const nextDate = nextDateObj.toISOString().slice(0, 10).replace(/-/g, "");
    const shouldStop = nextDate <= data.stopDate;

    // 9. Return the result
    return {
        success: true,
        gamesUpserted,
        nextDate: shouldStop ? null : nextDate,
    };
}