-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "contato" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "contratouEm" TIMESTAMP(3),
ADD COLUMN     "documento" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "emailNota" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "razao" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "testeDias" INTEGER,
ADD COLUMN     "testeEm" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Plano" ADD COLUMN     "reservadoId" TEXT;

-- CreateTable
CREATE TABLE "Assinatura" (
    "academiaId" TEXT NOT NULL,
    "mpId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "situacao" TEXT NOT NULL,
    "centavos" INTEGER NOT NULL,
    "falhou" BOOLEAN NOT NULL DEFAULT false,
    "url" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Assinatura_pkey" PRIMARY KEY ("academiaId")
);

-- CreateTable
CREATE TABLE "Nota" (
    "mensalidadeId" TEXT NOT NULL,
    "situacao" TEXT NOT NULL,
    "teste" BOOLEAN NOT NULL,
    "numero" TEXT NOT NULL DEFAULT '',
    "url" TEXT NOT NULL DEFAULT '',
    "erro" TEXT NOT NULL DEFAULT '',
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Nota_pkey" PRIMARY KEY ("mensalidadeId")
);

-- CreateTable
CREATE TABLE "ConfigDeNota" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "chave" TEXT NOT NULL,
    "producao" BOOLEAN NOT NULL DEFAULT false,
    "automatica" BOOLEAN NOT NULL DEFAULT false,
    "desde" TIMESTAMP(3),
    "dados" JSONB NOT NULL,

    CONSTRAINT "ConfigDeNota_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaginaDeVenda" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "noAr" BOOLEAN NOT NULL DEFAULT false,
    "whatsapp" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "PaginaDeVenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoDeTeste" (
    "id" TEXT NOT NULL,
    "academia" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondidoEm" TIMESTAMP(3),

    CONSTRAINT "PedidoDeTeste_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Assinatura_mpId_key" ON "Assinatura"("mpId");

-- CreateIndex
CREATE INDEX "Nota_situacao_idx" ON "Nota"("situacao");

-- CreateIndex
CREATE INDEX "PedidoDeTeste_criadoEm_idx" ON "PedidoDeTeste"("criadoEm");

-- AddForeignKey
ALTER TABLE "Assinatura" ADD CONSTRAINT "Assinatura_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Nota" ADD CONSTRAINT "Nota_mensalidadeId_fkey" FOREIGN KEY ("mensalidadeId") REFERENCES "Mensalidade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Quem já estava em teste entra na conta do painel.
UPDATE "Academia" SET "testeEm" = "criadaEm" WHERE "testeAte" IS NOT NULL;
