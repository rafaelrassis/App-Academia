-- CreateTable
CREATE TABLE "EnderecoDeTV" (
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "publico" TEXT NOT NULL,

    CONSTRAINT "EnderecoDeTV_pkey" PRIMARY KEY ("academiaId","nome")
);

-- CreateIndex
CREATE UNIQUE INDEX "EnderecoDeTV_publico_key" ON "EnderecoDeTV"("publico");

-- AddForeignKey
ALTER TABLE "EnderecoDeTV" ADD CONSTRAINT "EnderecoDeTV_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

