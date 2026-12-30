-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "abreEm" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Anuncio" ADD COLUMN     "anunciante" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "juntos" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "VideoAnuncio" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "anuncioId" TEXT,
    "tipo" TEXT,
    "bytes" INTEGER NOT NULL,
    "partes" INTEGER NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VideoAnuncio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedacoDeVideo" (
    "videoId" TEXT NOT NULL,
    "n" INTEGER NOT NULL,
    "dados" BYTEA NOT NULL,

    CONSTRAINT "PedacoDeVideo_pkey" PRIMARY KEY ("videoId","n")
);

-- CreateIndex
CREATE UNIQUE INDEX "VideoAnuncio_anuncioId_key" ON "VideoAnuncio"("anuncioId");

-- CreateIndex
CREATE INDEX "VideoAnuncio_academiaId_idx" ON "VideoAnuncio"("academiaId");

-- AddForeignKey
ALTER TABLE "VideoAnuncio" ADD CONSTRAINT "VideoAnuncio_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoAnuncio" ADD CONSTRAINT "VideoAnuncio_anuncioId_fkey" FOREIGN KEY ("anuncioId") REFERENCES "Anuncio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedacoDeVideo" ADD CONSTRAINT "PedacoDeVideo_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "VideoAnuncio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

