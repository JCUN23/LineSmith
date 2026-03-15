import { prisma } from "../db";

async function fetchEspnScoreboard(sport_path: string, date: string): Promise<EspnScoreboardData | null> {
    const [sport, league] = sport_path.split("/");
    const url = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/scoreboard?dates=${date}`;
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`ESPN API returned ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error("Error fetching ESPN scoreboard:", error);
        return null;
    }
}

type EspnCompetitor = {
    team: { displayName: string; abbreviation: string };
    score: string;
    homeAway: string;
};

type EspnCompetition = {
    competitors: EspnCompetitor[];
};

type EspnEvent = {
    id: string;
    date: string;
    status: { type: { name: string } };
    competitions: EspnCompetition[];
};

type EspnScoreboardData = {
    events: EspnEvent[];
};

function mapEspnStatus(espnStatus: string): "scheduled" | "in_progress" | "final" {
    // ESPN uses: STATUS_FINAL, STATUS_SCHEDULED, STATUS_IN_PROGRESS
    // Your DB uses: final, scheduled, in_progress
    switch (espnStatus) {
        case "STATUS_FINAL":
            return "final";
        case "STATUS_SCHEDULED":
            return "scheduled";
        case "STATUS_IN_PROGRESS":
            return "in_progress";
        default:
            return "scheduled"; // default to scheduled if unknown
    }
}

type ParsedGame = {
    espnId: string;
    commenceTime: string;
    status: "scheduled" | "in_progress" | "final";
    homeTeamAbbr: string;
    awayTeamAbbr: string;
    homeScore: number | null;
    awayScore: number | null;
};

const ESPN_TEAM_ALIASES: Record<string, string> = {
    "NY": "NYK",
    "GS": "GSW",
    "SA": "SAS",
    "NO": "NOP",
    "UTAH": "UTA",
    "WSH": "WAS",
};

function resolveAbbreviation(abbr: string): string {
    return ESPN_TEAM_ALIASES[abbr] || abbr;
}

function parseEspnGames(data: EspnScoreboardData): ParsedGame[] {
    const games = data.events.map((event) => {
        const homeComp = event.competitions[0].competitors.find(c => c.homeAway === "home");
        const awayComp = event.competitions[0].competitors.find(c => c.homeAway === "away");
        const game = {
            espnId: event.id,
            commenceTime: event.date,
            status: mapEspnStatus(event.status.type.name),
            homeTeamAbbr: resolveAbbreviation(homeComp?.team.abbreviation || ""),
            awayTeamAbbr: resolveAbbreviation(awayComp?.team.abbreviation || ""),
            homeScore: event.status.type.name === "STATUS_SCHEDULED" ? null : parseInt(homeComp?.score || "0"),
            awayScore: event.status.type.name === "STATUS_SCHEDULED" ? null : parseInt(awayComp?.score || "0")
        };
        return game;
    });
    return games;
}

async function upsertGames(
    games: ParsedGame[],
    sportId: string,
    teamMap: Map<string, string>,
    season: string
): Promise<number> {

    let upsertedCount = 0;
    for (const game of games) {
        const homeTeamId = teamMap.get(game.homeTeamAbbr);
        const awayTeamId = teamMap.get(game.awayTeamAbbr);
        if (!homeTeamId || !awayTeamId) {
            console.warn(
                `Skipping game ${game.espnId} — missing team: home="${game.homeTeamAbbr}" away="${game.awayTeamAbbr}"`
            );
            continue;
        }
        await prisma.game.upsert({
            where: {
                source_sourceId: {
                    source: "espn",
                    sourceId: game.espnId,
                }
            },
            update: {
                commenceTime: new Date(game.commenceTime),
                status: game.status,
                homeTeamId,
                awayTeamId,
                homeScore: game.homeScore,
                awayScore: game.awayScore
            },
            create: {
                source: "espn",
                sourceId: game.espnId,
                sportId,
                commenceTime: new Date(game.commenceTime),
                status: game.status,
                homeTeamId,
                awayTeamId,
                homeScore: game.homeScore,
                awayScore: game.awayScore,
                season,
            }
        });
        upsertedCount++;
    }
    return upsertedCount;
}

export { fetchEspnScoreboard, parseEspnGames, upsertGames };