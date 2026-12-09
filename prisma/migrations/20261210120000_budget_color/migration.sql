-- Barva rozpočtu (přání uživatelky 9. 12. 2026): hex z palety, dosavadní
-- rozpočty dostanou výchozí fialovou (dosavadní barvu lišty čerpání).

-- AlterTable
ALTER TABLE "Budget" ADD COLUMN     "color" TEXT NOT NULL DEFAULT '#6965A8';

