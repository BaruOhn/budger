-- Smazaný cíl spoření se jen skryje, jeho vklady a výběry zůstanou v historii (SAV-3).
ALTER TABLE "SavingsGoal" ADD COLUMN "deletedAt" TIMESTAMP(3);
