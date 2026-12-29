-- CreateTable
CREATE TABLE "FotoExercicio" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "dados" BYTEA NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FotoExercicio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FotoExercicio_academiaId_chave_key" ON "FotoExercicio"("academiaId", "chave");

-- AddForeignKey
ALTER TABLE "FotoExercicio" ADD CONSTRAINT "FotoExercicio_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

