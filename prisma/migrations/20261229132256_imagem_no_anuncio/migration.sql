-- CreateTable
CREATE TABLE "ImagemAnuncio" (
    "id" TEXT NOT NULL,
    "anuncioId" TEXT NOT NULL,
    "dados" BYTEA NOT NULL,

    CONSTRAINT "ImagemAnuncio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ImagemAnuncio_anuncioId_key" ON "ImagemAnuncio"("anuncioId");

-- AddForeignKey
ALTER TABLE "ImagemAnuncio" ADD CONSTRAINT "ImagemAnuncio_anuncioId_fkey" FOREIGN KEY ("anuncioId") REFERENCES "Anuncio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

