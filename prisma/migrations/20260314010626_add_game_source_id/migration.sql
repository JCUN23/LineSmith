/*
  Warnings:

  - A unique constraint covering the columns `[source,source_id]` on the table `games` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `source` to the `games` table without a default value. This is not possible if the table is not empty.
  - Added the required column `source_id` to the `games` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "games_external_ids_idx";

-- AlterTable
ALTER TABLE "games" ADD COLUMN     "source" "data_source" NOT NULL,
ADD COLUMN     "source_id" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "games_source_source_id_key" ON "games"("source", "source_id");
