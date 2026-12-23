ALTER TABLE "PlantSpecies"
  ADD COLUMN "categories" "PlantCategory"[] NOT NULL DEFAULT ARRAY[]::"PlantCategory"[],
  -- Collation "C" : le nom est déjà sans accent, l'ordre ne dépend pas du serveur.
  ADD COLUMN "sortName" TEXT COLLATE "C" NOT NULL DEFAULT '',
  ADD COLUMN "searchText" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "exposure" TEXT,
  ADD COLUMN "waterNeed" TEXT,
  ADD COLUMN "details" JSONB,
  ALTER COLUMN "difficulty" DROP NOT NULL,
  ALTER COLUMN "difficulty" DROP DEFAULT,
  ALTER COLUMN "petSafe" SET DEFAULT false;

CREATE INDEX "PlantSpecies_sortName_idx" ON "PlantSpecies"("sortName");
CREATE INDEX "PlantSpecies_categories_idx" ON "PlantSpecies" USING GIN ("categories");

CREATE TABLE "CatalogueImport" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CatalogueImport_pkey" PRIMARY KEY ("id")
);
