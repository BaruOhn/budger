-- Ikona a barva cíle spoření (rozhodnutí 23, krok S1b).
-- Existující cíle dostanou ikonu spoření a zelenou z palety
-- (#A7D977, blízká dosavadní zelené spoření).

-- AlterTable
ALTER TABLE "SavingsGoal" ADD COLUMN     "icon" TEXT NOT NULL DEFAULT 'savings',
ADD COLUMN     "color" TEXT NOT NULL DEFAULT '#A7D977';

-- Výchozí barva sloužila jen k vyplnění existujících cílů; nové cíle
-- barvu dostávají z formuláře (schéma ji jako výchozí nemá).
ALTER TABLE "SavingsGoal" ALTER COLUMN "color" DROP DEFAULT;
