import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from '@prisma/adapter-pg'; // Example for PostgreSQL

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!, // Use connectionString here
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🏈 Seeding LineSmith database...\n");

  // ---------------------------------------------------------------------------
  // Sports
  // ---------------------------------------------------------------------------
  const sports = await Promise.all(
    [
      { key: "nba", displayName: "NBA" },
      { key: "nfl", displayName: "NFL" },
      { key: "epl", displayName: "English Premier League" },
      { key: "la_liga", displayName: "La Liga" },
    ].map((sport) =>
      prisma.sport.upsert({
        where: { key: sport.key },
        update: {},
        create: sport,
      })
    )
  );

  const sportMap = Object.fromEntries(sports.map((s) => [s.key, s.id]));
  console.log(`✅ Seeded ${sports.length} sports`);

  // ---------------------------------------------------------------------------
  // NBA Teams
  // ---------------------------------------------------------------------------
  const nbaTeams = [
    { name: "Atlanta Hawks", abbreviation: "ATL", externalIds: { espn: "1", odds_api: "atlanta_hawks" } },
    { name: "Boston Celtics", abbreviation: "BOS", externalIds: { espn: "2", odds_api: "boston_celtics" } },
    { name: "Brooklyn Nets", abbreviation: "BKN", externalIds: { espn: "17", odds_api: "brooklyn_nets" } },
    { name: "Charlotte Hornets", abbreviation: "CHA", externalIds: { espn: "30", odds_api: "charlotte_hornets" } },
    { name: "Chicago Bulls", abbreviation: "CHI", externalIds: { espn: "4", odds_api: "chicago_bulls" } },
    { name: "Cleveland Cavaliers", abbreviation: "CLE", externalIds: { espn: "5", odds_api: "cleveland_cavaliers" } },
    { name: "Dallas Mavericks", abbreviation: "DAL", externalIds: { espn: "6", odds_api: "dallas_mavericks" } },
    { name: "Denver Nuggets", abbreviation: "DEN", externalIds: { espn: "7", odds_api: "denver_nuggets" } },
    { name: "Detroit Pistons", abbreviation: "DET", externalIds: { espn: "8", odds_api: "detroit_pistons" } },
    { name: "Golden State Warriors", abbreviation: "GSW", externalIds: { espn: "9", odds_api: "golden_state_warriors" } },
    { name: "Houston Rockets", abbreviation: "HOU", externalIds: { espn: "10", odds_api: "houston_rockets" } },
    { name: "Indiana Pacers", abbreviation: "IND", externalIds: { espn: "11", odds_api: "indiana_pacers" } },
    { name: "LA Clippers", abbreviation: "LAC", externalIds: { espn: "12", odds_api: "la_clippers" } },
    { name: "Los Angeles Lakers", abbreviation: "LAL", externalIds: { espn: "13", odds_api: "los_angeles_lakers" } },
    { name: "Memphis Grizzlies", abbreviation: "MEM", externalIds: { espn: "29", odds_api: "memphis_grizzlies" } },
    { name: "Miami Heat", abbreviation: "MIA", externalIds: { espn: "14", odds_api: "miami_heat" } },
    { name: "Milwaukee Bucks", abbreviation: "MIL", externalIds: { espn: "15", odds_api: "milwaukee_bucks" } },
    { name: "Minnesota Timberwolves", abbreviation: "MIN", externalIds: { espn: "16", odds_api: "minnesota_timberwolves" } },
    { name: "New Orleans Pelicans", abbreviation: "NOP", externalIds: { espn: "3", odds_api: "new_orleans_pelicans" } },
    { name: "New York Knicks", abbreviation: "NYK", externalIds: { espn: "18", odds_api: "new_york_knicks" } },
    { name: "Oklahoma City Thunder", abbreviation: "OKC", externalIds: { espn: "25", odds_api: "oklahoma_city_thunder" } },
    { name: "Orlando Magic", abbreviation: "ORL", externalIds: { espn: "19", odds_api: "orlando_magic" } },
    { name: "Philadelphia 76ers", abbreviation: "PHI", externalIds: { espn: "20", odds_api: "philadelphia_76ers" } },
    { name: "Phoenix Suns", abbreviation: "PHX", externalIds: { espn: "21", odds_api: "phoenix_suns" } },
    { name: "Portland Trail Blazers", abbreviation: "POR", externalIds: { espn: "22", odds_api: "portland_trail_blazers" } },
    { name: "Sacramento Kings", abbreviation: "SAC", externalIds: { espn: "23", odds_api: "sacramento_kings" } },
    { name: "San Antonio Spurs", abbreviation: "SAS", externalIds: { espn: "24", odds_api: "san_antonio_spurs" } },
    { name: "Toronto Raptors", abbreviation: "TOR", externalIds: { espn: "28", odds_api: "toronto_raptors" } },
    { name: "Utah Jazz", abbreviation: "UTA", externalIds: { espn: "26", odds_api: "utah_jazz" } },
    { name: "Washington Wizards", abbreviation: "WAS", externalIds: { espn: "27", odds_api: "washington_wizards" } },
  ];

  for (const team of nbaTeams) {
    await prisma.team.upsert({
      where: { sportId_abbreviation: { sportId: sportMap.nba, abbreviation: team.abbreviation } },
      update: {},
      create: { ...team, sportId: sportMap.nba },
    });
  }
  console.log(`✅ Seeded ${nbaTeams.length} NBA teams`);

  // ---------------------------------------------------------------------------
  // NFL Teams
  // ---------------------------------------------------------------------------
  const nflTeams = [
    { name: "Arizona Cardinals", abbreviation: "ARI", externalIds: { espn: "22", odds_api: "arizona_cardinals" } },
    { name: "Atlanta Falcons", abbreviation: "ATL", externalIds: { espn: "1", odds_api: "atlanta_falcons" } },
    { name: "Baltimore Ravens", abbreviation: "BAL", externalIds: { espn: "33", odds_api: "baltimore_ravens" } },
    { name: "Buffalo Bills", abbreviation: "BUF", externalIds: { espn: "2", odds_api: "buffalo_bills" } },
    { name: "Carolina Panthers", abbreviation: "CAR", externalIds: { espn: "29", odds_api: "carolina_panthers" } },
    { name: "Chicago Bears", abbreviation: "CHI", externalIds: { espn: "3", odds_api: "chicago_bears" } },
    { name: "Cincinnati Bengals", abbreviation: "CIN", externalIds: { espn: "4", odds_api: "cincinnati_bengals" } },
    { name: "Cleveland Browns", abbreviation: "CLE", externalIds: { espn: "5", odds_api: "cleveland_browns" } },
    { name: "Dallas Cowboys", abbreviation: "DAL", externalIds: { espn: "6", odds_api: "dallas_cowboys" } },
    { name: "Denver Broncos", abbreviation: "DEN", externalIds: { espn: "7", odds_api: "denver_broncos" } },
    { name: "Detroit Lions", abbreviation: "DET", externalIds: { espn: "8", odds_api: "detroit_lions" } },
    { name: "Green Bay Packers", abbreviation: "GB", externalIds: { espn: "9", odds_api: "green_bay_packers" } },
    { name: "Houston Texans", abbreviation: "HOU", externalIds: { espn: "34", odds_api: "houston_texans" } },
    { name: "Indianapolis Colts", abbreviation: "IND", externalIds: { espn: "11", odds_api: "indianapolis_colts" } },
    { name: "Jacksonville Jaguars", abbreviation: "JAX", externalIds: { espn: "30", odds_api: "jacksonville_jaguars" } },
    { name: "Kansas City Chiefs", abbreviation: "KC", externalIds: { espn: "12", odds_api: "kansas_city_chiefs" } },
    { name: "Las Vegas Raiders", abbreviation: "LV", externalIds: { espn: "13", odds_api: "las_vegas_raiders" } },
    { name: "Los Angeles Chargers", abbreviation: "LAC", externalIds: { espn: "24", odds_api: "los_angeles_chargers" } },
    { name: "Los Angeles Rams", abbreviation: "LAR", externalIds: { espn: "14", odds_api: "los_angeles_rams" } },
    { name: "Miami Dolphins", abbreviation: "MIA", externalIds: { espn: "15", odds_api: "miami_dolphins" } },
    { name: "Minnesota Vikings", abbreviation: "MIN", externalIds: { espn: "16", odds_api: "minnesota_vikings" } },
    { name: "New England Patriots", abbreviation: "NE", externalIds: { espn: "17", odds_api: "new_england_patriots" } },
    { name: "New Orleans Saints", abbreviation: "NO", externalIds: { espn: "18", odds_api: "new_orleans_saints" } },
    { name: "New York Giants", abbreviation: "NYG", externalIds: { espn: "19", odds_api: "new_york_giants" } },
    { name: "New York Jets", abbreviation: "NYJ", externalIds: { espn: "20", odds_api: "new_york_jets" } },
    { name: "Philadelphia Eagles", abbreviation: "PHI", externalIds: { espn: "21", odds_api: "philadelphia_eagles" } },
    { name: "Pittsburgh Steelers", abbreviation: "PIT", externalIds: { espn: "23", odds_api: "pittsburgh_steelers" } },
    { name: "San Francisco 49ers", abbreviation: "SF", externalIds: { espn: "25", odds_api: "san_francisco_49ers" } },
    { name: "Seattle Seahawks", abbreviation: "SEA", externalIds: { espn: "26", odds_api: "seattle_seahawks" } },
    { name: "Tampa Bay Buccaneers", abbreviation: "TB", externalIds: { espn: "27", odds_api: "tampa_bay_buccaneers" } },
    { name: "Tennessee Titans", abbreviation: "TEN", externalIds: { espn: "10", odds_api: "tennessee_titans" } },
    { name: "Washington Commanders", abbreviation: "WAS", externalIds: { espn: "28", odds_api: "washington_commanders" } },
  ];

  for (const team of nflTeams) {
    await prisma.team.upsert({
      where: { sportId_abbreviation: { sportId: sportMap.nfl, abbreviation: team.abbreviation } },
      update: {},
      create: { ...team, sportId: sportMap.nfl },
    });
  }
  console.log(`✅ Seeded ${nflTeams.length} NFL teams`);

  // ---------------------------------------------------------------------------
  // EPL Teams (2025-26 season)
  // ---------------------------------------------------------------------------
  const eplTeams = [
    { name: "Arsenal", abbreviation: "ARS", externalIds: { espn: "359", odds_api: "arsenal" } },
    { name: "Aston Villa", abbreviation: "AVL", externalIds: { espn: "362", odds_api: "aston_villa" } },
    { name: "Bournemouth", abbreviation: "BOU", externalIds: { espn: "349", odds_api: "bournemouth" } },
    { name: "Brentford", abbreviation: "BRE", externalIds: { espn: "337", odds_api: "brentford" } },
    { name: "Brighton", abbreviation: "BHA", externalIds: { espn: "331", odds_api: "brighton" } },
    { name: "Chelsea", abbreviation: "CHE", externalIds: { espn: "363", odds_api: "chelsea" } },
    { name: "Crystal Palace", abbreviation: "CRY", externalIds: { espn: "384", odds_api: "crystal_palace" } },
    { name: "Everton", abbreviation: "EVE", externalIds: { espn: "368", odds_api: "everton" } },
    { name: "Fulham", abbreviation: "FUL", externalIds: { espn: "370", odds_api: "fulham" } },
    { name: "Ipswich Town", abbreviation: "IPS", externalIds: { espn: "373", odds_api: "ipswich" } },
    { name: "Leicester City", abbreviation: "LEI", externalIds: { espn: "375", odds_api: "leicester" } },
    { name: "Liverpool", abbreviation: "LIV", externalIds: { espn: "364", odds_api: "liverpool" } },
    { name: "Manchester City", abbreviation: "MCI", externalIds: { espn: "382", odds_api: "manchester_city" } },
    { name: "Manchester United", abbreviation: "MUN", externalIds: { espn: "360", odds_api: "manchester_united" } },
    { name: "Newcastle United", abbreviation: "NEW", externalIds: { espn: "361", odds_api: "newcastle" } },
    { name: "Nottingham Forest", abbreviation: "NFO", externalIds: { espn: "393", odds_api: "nottingham_forest" } },
    { name: "Southampton", abbreviation: "SOU", externalIds: { espn: "376", odds_api: "southampton" } },
    { name: "Tottenham Hotspur", abbreviation: "TOT", externalIds: { espn: "367", odds_api: "tottenham" } },
    { name: "West Ham United", abbreviation: "WHU", externalIds: { espn: "371", odds_api: "west_ham" } },
    { name: "Wolverhampton", abbreviation: "WOL", externalIds: { espn: "380", odds_api: "wolverhampton" } },
  ];

  for (const team of eplTeams) {
    await prisma.team.upsert({
      where: { sportId_abbreviation: { sportId: sportMap.epl, abbreviation: team.abbreviation } },
      update: {},
      create: { ...team, sportId: sportMap.epl },
    });
  }
  console.log(`✅ Seeded ${eplTeams.length} EPL teams`);

  // ---------------------------------------------------------------------------
  // La Liga Teams (2025-26 season)
  // ---------------------------------------------------------------------------
  const laLigaTeams = [
    { name: "Athletic Bilbao", abbreviation: "ATH", externalIds: { odds_api: "athletic_bilbao" } },
    { name: "Atletico Madrid", abbreviation: "ATM", externalIds: { odds_api: "atletico_madrid" } },
    { name: "FC Barcelona", abbreviation: "FCB", externalIds: { odds_api: "barcelona" } },
    { name: "Real Betis", abbreviation: "BET", externalIds: { odds_api: "real_betis" } },
    { name: "Celta Vigo", abbreviation: "CEL", externalIds: { odds_api: "celta_vigo" } },
    { name: "Deportivo Alaves", abbreviation: "ALA", externalIds: { odds_api: "alaves" } },
    { name: "Espanyol", abbreviation: "ESP", externalIds: { odds_api: "espanyol" } },
    { name: "Getafe", abbreviation: "GET", externalIds: { odds_api: "getafe" } },
    { name: "Girona", abbreviation: "GIR", externalIds: { odds_api: "girona" } },
    { name: "Las Palmas", abbreviation: "LPA", externalIds: { odds_api: "las_palmas" } },
    { name: "CD Leganes", abbreviation: "LEG", externalIds: { odds_api: "leganes" } },
    { name: "RCD Mallorca", abbreviation: "MLL", externalIds: { odds_api: "mallorca" } },
    { name: "CA Osasuna", abbreviation: "OSA", externalIds: { odds_api: "osasuna" } },
    { name: "Rayo Vallecano", abbreviation: "RAY", externalIds: { odds_api: "rayo_vallecano" } },
    { name: "Real Madrid", abbreviation: "RMA", externalIds: { odds_api: "real_madrid" } },
    { name: "Real Sociedad", abbreviation: "RSO", externalIds: { odds_api: "real_sociedad" } },
    { name: "Real Valladolid", abbreviation: "VLL", externalIds: { odds_api: "valladolid" } },
    { name: "Sevilla", abbreviation: "SEV", externalIds: { odds_api: "sevilla" } },
    { name: "Valencia", abbreviation: "VAL", externalIds: { odds_api: "valencia" } },
    { name: "Villarreal", abbreviation: "VIL", externalIds: { odds_api: "villarreal" } },
  ];

  for (const team of laLigaTeams) {
    await prisma.team.upsert({
      where: { sportId_abbreviation: { sportId: sportMap.la_liga, abbreviation: team.abbreviation } },
      update: {},
      create: { ...team, sportId: sportMap.la_liga },
    });
  }
  console.log(`✅ Seeded ${laLigaTeams.length} La Liga teams`);

  console.log("\n🎯 Seed complete!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
