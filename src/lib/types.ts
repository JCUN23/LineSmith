// =============================================================================
// LineSmith - Shared Type Definitions
// =============================================================================

// ---------------------------------------------------------------------------
// Sport-specific game metadata (stored in games.metadata JSONB column)
// ---------------------------------------------------------------------------

export interface NbaGameMeta {
  quarters: [number, number, number, number];
  overtime: boolean;
  overtimePeriods?: number;
}

export interface NflGameMeta {
  quarterScores: [number, number, number, number];
  overtime: boolean;
  possession?: string; // team abbreviation
}

export interface SoccerGameMeta {
  halfScores: [number, number];
  extraTime: boolean;
  penalties: { home: number; away: number } | null;
  league: "epl" | "la_liga";
}

export type GameMetadata = NbaGameMeta | NflGameMeta | SoccerGameMeta;

// ---------------------------------------------------------------------------
// External ID mappings (stored in teams.external_ids / games.external_ids)
// ---------------------------------------------------------------------------

export interface TeamExternalIds {
  espn?: string;
  odds_api?: string;
  api_sports?: string;
}

export interface GameExternalIds {
  espn?: string;
  odds_api?: string;
  api_sports?: string;
}

// ---------------------------------------------------------------------------
// User preferences (stored in users.preferences JSONB column)
// ---------------------------------------------------------------------------

export interface UserPreferences {
  favoriteTeams?: string[]; // team abbreviations
  sportsbooks?: string[]; // bookmaker keys
  defaultSport?: string; // sport key
}

// ---------------------------------------------------------------------------
// Analysis types
// ---------------------------------------------------------------------------

export interface LegAnalysis {
  legId: string;
  gameId: string;
  market: "h2h" | "spread" | "total";
  selection: string;
  oddsAtCreation: number;
  impliedProbability: number;
  historicalHitRate: number;
  sampleSize: number;
  expectedValue: number;
  grade: string;
  confidence: "high" | "medium" | "low"; // based on sample size
}

export interface CorrelationWarning {
  legIds: [string, string];
  type: "same_game" | "same_team" | "conference_rival";
  description: string;
  penaltyFactor: number; // multiplier applied to combined probability
}

export interface ParlayAnalysis {
  parlayId: string;
  legs: LegAnalysis[];
  correlations: CorrelationWarning[];
  totalImpliedOdds: number;
  adjustedProbability: number; // after correlation penalties
  expectedValue: number;
  grade: string;
  summary: string; // plain-English explanation
  analyzedAt: string; // ISO timestamp
}

// ---------------------------------------------------------------------------
// Odds helpers
// ---------------------------------------------------------------------------

/**
 * Convert American odds to implied probability.
 * -150 → 0.6000 (60%)
 * +200 → 0.3333 (33.33%)
 */
export function americanToImplied(odds: number): number {
  if (odds < 0) {
    return Math.abs(odds) / (Math.abs(odds) + 100);
  }
  return 100 / (odds + 100);
}

/**
 * Convert implied probability to American odds.
 * 0.6 → -150
 * 0.3333 → +200
 */
export function impliedToAmerican(probability: number): number {
  if (probability >= 0.5) {
    return Math.round((-probability * 100) / (1 - probability));
  }
  return Math.round((100 * (1 - probability)) / probability);
}

/**
 * Calculate the combined implied probability of independent parlay legs.
 * Multiplies individual probabilities together.
 */
export function parlayImpliedProbability(legProbabilities: number[]): number {
  return legProbabilities.reduce((acc, p) => acc * p, 1);
}
