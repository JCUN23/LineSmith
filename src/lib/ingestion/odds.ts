import "dotenv/config";
import { prisma } from "../db";
import IORedis from "ioredis";

// =============================================================================
// Redis Client
// =============================================================================

const redis = new IORedis(process.env.REDIS_URL || "redis://localhost:6379");

const gameIdCache = new Map<string, string | null>();

// =============================================================================
// Odds API Types (matching their actual response shape)
// =============================================================================

type OddsApiOutcome = {
    name: string;    // Team name like "Detroit Pistons" or "Over"/"Under"
    price: number;   // American odds like -150, +200
    point?: number;  // Spread/total number, only present for spreads and totals
};

type OddsApiMarket = {
    key: string;     // "h2h", "spreads", "totals"
    outcomes: OddsApiOutcome[];
};

type OddsApiBookmaker = {
    key: string;     // "draftkings", "fanduel", etc.
    title: string;   // "DraftKings", "FanDuel", etc.
    markets: OddsApiMarket[];
};

type OddsApiResponse = {
    id: string;              // Odds API's game ID
    sport_key: string;       // "basketball_nba"
    commence_time: string;   // ISO timestamp
    home_team: string;       // "Detroit Pistons"
    away_team: string;       // "Boston Celtics"
    bookmakers: OddsApiBookmaker[];
};

const ODDS_API_TEAM_ALIASES: Record<string, string> = {
    // EPL
    "Wolverhampton Wanderers": "Wolverhampton",
    "Brighton and Hove Albion": "Brighton",
    // La Liga
    "Alavés": "Deportivo Alaves",
    "Atlético Madrid": "Atletico Madrid",
};

// =============================================================================
// Our parsed type (matches odds_snapshots schema)
// =============================================================================

type ParsedOddsSnapshot = {
    oddsApiGameId: string;
    commenceTime: string;    // Need this for game matching
    homeTeam: string;        // Need this for game matching
    awayTeam: string;        // Need this for game matching
    bookmaker: string;
    market: "h2h" | "spread" | "total";
    outcomeName: string;
    price: number;
    point: number | null;
};

// =============================================================================
// Sport key mapping (Odds API keys → our sport keys)
// =============================================================================

const ODDS_API_SPORT_MAP: Record<string, string> = {
    basketball_nba: "nba",
    americanfootball_nfl: "nfl",
    soccer_epl: "epl",
    soccer_spain_la_liga: "la_liga",
};

// =============================================================================
// Fetch
// =============================================================================

async function fetchOdds(sportKey: string): Promise<OddsApiResponse[] | null> {
    const apiKey = process.env.ODDS_API_KEY;
    if (!apiKey) {
        console.error("ODDS_API_KEY not set in environment");
        return null;
    }

    const url = `https://api.the-odds-api.com/v4/sports/${sportKey}/odds/?apiKey=${apiKey}&regions=us&markets=h2h,spreads,totals&oddsFormat=american`;

    try {
        const response = await fetch(url);

        // Log remaining credits from response headers — important for budgeting
        const remaining = response.headers.get("x-requests-remaining");
        const used = response.headers.get("x-requests-used");
        console.log(`📊 Odds API credits — used: ${used}, remaining: ${remaining}`);

        if (!response.ok) {
            throw new Error(`Odds API error: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error("Error fetching odds:", error);
        return null;
    }
}

// Write a function called findOrCreateGame that:
// Takes the Odds API game data (home team name, away team name, commence time, odds API game ID)
// Takes a teamNameMap (Map of team name → team ID)
// Takes the sportId
// Checks if the game already exists in your DB (match on source + sourceId where source is odds_api)
// If it exists, return the game ID
// If it doesn't, create it and return the new game ID
// If either team name can't be resolved, return null
async function findOrCreateGame(
    snapshot: ParsedOddsSnapshot,
    teamNameMap: Map<string, string>,
    sportId: string
): Promise<string | null> {
    const homeName = ODDS_API_TEAM_ALIASES[snapshot.homeTeam] || snapshot.homeTeam;
    const awayName = ODDS_API_TEAM_ALIASES[snapshot.awayTeam] || snapshot.awayTeam;
    const homeTeamId = teamNameMap.get(homeName);
    const awayTeamId = teamNameMap.get(awayName);
    if (!homeTeamId || !awayTeamId) {
        console.warn(
            `Cannot find or create game for snapshot with unknown team: home="${snapshot.homeTeam}" away="${snapshot.awayTeam}"`
        );
        return null;
    }
    // Checks if the game already exists in your DB (match on source + sourceId where source is odds_api)
    // If it exists, return the game ID
    try {
        const game = await prisma.game.findUnique({
            where: {
                source_sourceId: {
                    source: "odds_api",
                    sourceId: snapshot.oddsApiGameId,
                },
            },
        });
        if (game) {
            return game.id;
        } else {
            // Calculate season based on commence time (e.g., for a game in 2024, season is "2023-2024")
            const year = new Date(snapshot.commenceTime).getFullYear();
            const month = new Date(snapshot.commenceTime).getMonth(); // 0-11
            // NBA/EPL/La Liga seasons span two years (start ~Aug/Sep)
            // If month is Aug or later, season is "currentYear-nextYear"
            // If month is before Aug, season is "lastYear-currentYear"
            const season = month >= 7
                ? `${year}-${String(year + 1).slice(2)}`   // "2025-26"
                : `${year - 1}-${String(year).slice(2)}`;  // "2025-26"
            // If it doesn't, create it and return the new game ID
            const newGame = await prisma.game.create({
                data: {
                    sportId,
                    homeTeamId,
                    awayTeamId,
                    commenceTime: new Date(snapshot.commenceTime),
                    source: "odds_api",
                    sourceId: snapshot.oddsApiGameId,
                    season,
                },
            });
            return newGame.id;
        }
    } catch (error) {
        console.error("Error in findOrCreateGame:", error);
        return null;
    }
}

// =============================================================================
// Parse
// Each outcome from each bookmaker from each market = one snapshot row
// =============================================================================

function parseOddsResponse(data: OddsApiResponse[]): ParsedOddsSnapshot[] {
    const snapshots: ParsedOddsSnapshot[] = [];

    for (const game of data) {
        for (const bookmaker of game.bookmakers) {
            for (const market of bookmaker.markets) {
                for (const outcome of market.outcomes) {
                    snapshots.push({
                        oddsApiGameId: game.id,
                        commenceTime: game.commence_time,
                        homeTeam: game.home_team,
                        awayTeam: game.away_team,
                        bookmaker: bookmaker.key,  // Use key ("draftkings") not title ("DraftKings") for consistency
                        market:
                            market.key === "spreads" ? "spread" :
                                market.key === "totals" ? "total" :
                                    "h2h",
                        outcomeName: outcome.name,
                        price: outcome.price,
                        point: outcome.point ?? null,
                    });
                }
            }
        }
    }

    return snapshots;
}

// =============================================================================
// Save to Postgres + Redis
// =============================================================================

async function saveOddsSnapshots(
    snapshots: ParsedOddsSnapshot[],
    teamNameMap: Map<string, string>,
    sportId: string,
    sportKey: string,
    rawResponse: OddsApiResponse[]
): Promise<{ saved: number; skipped: number; created: number }> {
    const now = new Date();
    let saved = 0;
    let skipped = 0;
    let created = 0;

    for (const snapshot of snapshots) {
        // Check cache first, then findOrCreate
        let gameId: string | null;
        if (gameIdCache.has(snapshot.oddsApiGameId)) {
            gameId = gameIdCache.get(snapshot.oddsApiGameId) ?? null;
        } else {
            gameId = await findOrCreateGame(snapshot, teamNameMap, sportId);
            gameIdCache.set(snapshot.oddsApiGameId, gameId);
            if (gameId) created++;
        }

        if (!gameId) {
            skipped++;
            continue;
        }

        await prisma.oddsSnapshot.create({
            data: {
                gameId,
                bookmaker: snapshot.bookmaker,
                market: snapshot.market,
                outcomeName: snapshot.outcomeName,
                price: snapshot.price,
                point: snapshot.point,
                snapshotAt: now,
                source: "odds_api",
            },
        });
        saved++;
    }

    await redis.set(
        `odds:${sportKey}:latest`,
        JSON.stringify(rawResponse),
        "EX",
        900
    );

    return { saved, skipped, created };
}

// =============================================================================
// Orchestrator — called by the BullMQ scheduled worker
// =============================================================================

export async function processOddsRefresh(oddsApiSportKey: string): Promise<{
    success: boolean;
    snapshotsSaved: number;
    snapshotsSkipped: number;
}> {
    const ourSportKey = ODDS_API_SPORT_MAP[oddsApiSportKey];
    if (!ourSportKey) {
        console.error(`Unknown Odds API sport key: ${oddsApiSportKey}`);
        return { success: false, snapshotsSaved: 0, snapshotsSkipped: 0 };
    }

    // 1. Get sport ID
    const sport = await prisma.sport.findUnique({ where: { key: ourSportKey } });
    if (!sport) {
        console.error(`Sport not found: ${ourSportKey}`);
        return { success: false, snapshotsSaved: 0, snapshotsSkipped: 0 };
    }

    // 2. Build team name → ID map
    const teams = await prisma.team.findMany({ where: { sportId: sport.id } });
    const teamNameMap = new Map<string, string>(
        teams.map((t: { name: string; id: string }) => [t.name, t.id])
    );

    // 3. Fetch from Odds API
    const rawResponse = await fetchOdds(oddsApiSportKey);
    if (!rawResponse) {
        return { success: false, snapshotsSaved: 0, snapshotsSkipped: 0 };
    }

    // 4. Parse into our snapshot shape
    const snapshots = parseOddsResponse(rawResponse);

    // 5. Save to Postgres + Redis
    const { saved, skipped, created } = await saveOddsSnapshots(
        snapshots,
        teamNameMap,
        sport.id,
        oddsApiSportKey,
        rawResponse
    );

    // 6. Log the ingestion
    await prisma.ingestionLog.create({
        data: {
            source: "odds_api",
            sportKey: ourSportKey,
            operation: "refresh_odds",
            status: "completed",
            recordCount: saved,
            metadata: {
                totalParsed: snapshots.length,
                saved,
                skipped,
                gamesCreated: created,
            },
            startedAt: new Date(),
            completedAt: new Date(),
        },
    });

    console.log(
        `✅ [${ourSportKey}] Odds refresh — ${saved} saved, ${skipped} skipped, ${created} games created`
    );

    return { success: true, snapshotsSaved: saved, snapshotsSkipped: skipped };
}

export { fetchOdds, parseOddsResponse };