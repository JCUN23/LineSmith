-- CreateEnum
CREATE TYPE "game_status" AS ENUM ('scheduled', 'in_progress', 'final', 'cancelled', 'postponed');

-- CreateEnum
CREATE TYPE "odds_market" AS ENUM ('h2h', 'spread', 'total');

-- CreateEnum
CREATE TYPE "data_source" AS ENUM ('odds_api', 'espn', 'api_sports');

-- CreateEnum
CREATE TYPE "parlay_status" AS ENUM ('draft', 'analyzed', 'archived');

-- CreateTable
CREATE TABLE "sports" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" TEXT NOT NULL,
    "sport_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "abbreviation" TEXT NOT NULL,
    "logo_url" TEXT,
    "external_ids" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "games" (
    "id" TEXT NOT NULL,
    "sport_id" TEXT NOT NULL,
    "home_team_id" TEXT NOT NULL,
    "away_team_id" TEXT NOT NULL,
    "commence_time" TIMESTAMP(3) NOT NULL,
    "status" "game_status" NOT NULL DEFAULT 'scheduled',
    "home_score" INTEGER,
    "away_score" INTEGER,
    "season" TEXT NOT NULL,
    "week" INTEGER,
    "external_ids" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "odds_snapshots" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "bookmaker" TEXT NOT NULL,
    "market" "odds_market" NOT NULL,
    "outcome_name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "point" DECIMAL(5,1),
    "snapshot_at" TIMESTAMP(3) NOT NULL,
    "source" "data_source" NOT NULL,

    CONSTRAINT "odds_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "avatar_url" TEXT,
    "provider" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "preferences" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parlays" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT,
    "status" "parlay_status" NOT NULL DEFAULT 'draft',
    "total_implied_odds" DECIMAL(10,4),
    "grade" TEXT,
    "ev_score" DECIMAL(8,4),
    "correlation_risk" DECIMAL(5,4),
    "analysis_summary" JSONB,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analyzed_at" TIMESTAMP(3),

    CONSTRAINT "parlays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parlay_legs" (
    "id" TEXT NOT NULL,
    "parlay_id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "market" "odds_market" NOT NULL,
    "selection" TEXT NOT NULL,
    "point" DECIMAL(5,1),
    "odds_at_creation" INTEGER NOT NULL,
    "implied_probability" DECIMAL(5,4) NOT NULL,
    "historical_hit_rate" DECIMAL(5,4),
    "sample_size" INTEGER,
    "leg_grade" TEXT,
    "leg_ev" DECIMAL(8,4),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parlay_legs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_cache" (
    "id" TEXT NOT NULL,
    "sport_id" TEXT NOT NULL,
    "market" "odds_market" NOT NULL,
    "selection_type" TEXT NOT NULL,
    "odds_range_low" INTEGER NOT NULL,
    "odds_range_high" INTEGER NOT NULL,
    "hit_rate" DECIMAL(5,4) NOT NULL,
    "sample_size" INTEGER NOT NULL,
    "avg_closing_odds" DECIMAL(8,2) NOT NULL,
    "computed_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analysis_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingestion_logs" (
    "id" TEXT NOT NULL,
    "source" "data_source" NOT NULL,
    "sport_key" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "record_count" INTEGER,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "started_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "ingestion_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sports_key_key" ON "sports"("key");

-- CreateIndex
CREATE INDEX "teams_sport_id_idx" ON "teams"("sport_id");

-- CreateIndex
CREATE UNIQUE INDEX "teams_sport_id_abbreviation_key" ON "teams"("sport_id", "abbreviation");

-- CreateIndex
CREATE INDEX "games_sport_id_commence_time_idx" ON "games"("sport_id", "commence_time" DESC);

-- CreateIndex
CREATE INDEX "games_home_team_id_idx" ON "games"("home_team_id");

-- CreateIndex
CREATE INDEX "games_away_team_id_idx" ON "games"("away_team_id");

-- CreateIndex
CREATE INDEX "games_status_idx" ON "games"("status");

-- CreateIndex
CREATE INDEX "games_external_ids_idx" ON "games" USING GIN ("external_ids");

-- CreateIndex
CREATE INDEX "odds_snapshots_game_id_market_bookmaker_idx" ON "odds_snapshots"("game_id", "market", "bookmaker");

-- CreateIndex
CREATE INDEX "odds_snapshots_game_id_market_snapshot_at_idx" ON "odds_snapshots"("game_id", "market", "snapshot_at" DESC);

-- CreateIndex
CREATE INDEX "odds_snapshots_snapshot_at_idx" ON "odds_snapshots"("snapshot_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_provider_provider_id_key" ON "users"("provider", "provider_id");

-- CreateIndex
CREATE INDEX "parlays_user_id_created_at_idx" ON "parlays"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "parlays_is_public_idx" ON "parlays"("is_public");

-- CreateIndex
CREATE INDEX "parlay_legs_game_id_market_selection_idx" ON "parlay_legs"("game_id", "market", "selection");

-- CreateIndex
CREATE INDEX "parlay_legs_parlay_id_idx" ON "parlay_legs"("parlay_id");

-- CreateIndex
CREATE INDEX "analysis_cache_sport_id_market_selection_type_odds_range_lo_idx" ON "analysis_cache"("sport_id", "market", "selection_type", "odds_range_low", "odds_range_high");

-- CreateIndex
CREATE INDEX "ingestion_logs_source_sport_key_started_at_idx" ON "ingestion_logs"("source", "sport_key", "started_at" DESC);

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_home_team_id_fkey" FOREIGN KEY ("home_team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_away_team_id_fkey" FOREIGN KEY ("away_team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "odds_snapshots" ADD CONSTRAINT "odds_snapshots_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parlays" ADD CONSTRAINT "parlays_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parlay_legs" ADD CONSTRAINT "parlay_legs_parlay_id_fkey" FOREIGN KEY ("parlay_id") REFERENCES "parlays"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parlay_legs" ADD CONSTRAINT "parlay_legs_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_cache" ADD CONSTRAINT "analysis_cache_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
