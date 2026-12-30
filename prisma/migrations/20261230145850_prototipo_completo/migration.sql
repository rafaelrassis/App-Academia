-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "cobraDesde" TEXT,
ADD COLUMN     "imagemId" TEXT,
ADD COLUMN     "partes" JSONB,
ADD COLUMN     "planoId" TEXT,
ADD COLUMN     "publico" TEXT NOT NULL DEFAULT substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 16),
ADD COLUMN     "venceDia" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "veu" INTEGER NOT NULL DEFAULT 70;

-- AlterTable
ALTER TABLE "Conta" ADD COLUMN     "ultimaId" TEXT;

-- AlterTable
ALTER TABLE "Convite" ADD COLUMN     "papel" "Papel" NOT NULL DEFAULT 'PROFESSOR';

-- AlterTable
ALTER TABLE "Sessao" ADD COLUMN     "academiaId" TEXT;

-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "cara" JSONB;

-- CreateTable
CREATE TABLE "Vinculo" (
    "contaId" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "papel" "Papel" NOT NULL DEFAULT 'PROFESSOR',
    "situacao" "Situacao" NOT NULL DEFAULT 'ATIVA',
    "soEdita" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vinculo_pkey" PRIMARY KEY ("contaId","academiaId")
);

-- CreateTable
CREATE TABLE "Fundo" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "dados" BYTEA NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Fundo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Layout" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "dados" JSONB NOT NULL,

    CONSTRAINT "Layout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aluno" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL DEFAULT '',
    "nota" TEXT NOT NULL DEFAULT '',
    "publico" TEXT NOT NULL,
    "arquivadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Aluno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TreinoDoAluno" (
    "alunoId" TEXT NOT NULL,
    "treinoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,

    CONSTRAINT "TreinoDoAluno_pkey" PRIMARY KEY ("alunoId","treinoId")
);

-- CreateTable
CREATE TABLE "Site" (
    "academiaId" TEXT NOT NULL,
    "endereco" TEXT NOT NULL,
    "noAr" BOOLEAN NOT NULL DEFAULT false,
    "frase" TEXT NOT NULL DEFAULT '',
    "sobre" TEXT NOT NULL DEFAULT '',
    "onde" TEXT NOT NULL DEFAULT '',
    "whatsapp" TEXT NOT NULL DEFAULT '',
    "instagram" TEXT NOT NULL DEFAULT '',
    "capaId" TEXT,
    "horario" BOOLEAN NOT NULL DEFAULT false,
    "treino" BOOLEAN NOT NULL DEFAULT false,
    "professores" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "Site_pkey" PRIMARY KEY ("academiaId")
);

-- CreateTable
CREATE TABLE "Plano" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "centavos" INTEGER NOT NULL,
    "tvs" INTEGER NOT NULL,
    "professores" INTEGER,
    "arquivadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Plano_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mensalidade" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "mes" TEXT NOT NULL,
    "venceEm" TEXT NOT NULL,
    "plano" TEXT NOT NULL,
    "centavos" INTEGER NOT NULL,
    "pagaEm" TIMESTAMP(3),

    CONSTRAINT "Mensalidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recebedor" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "chave" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,

    CONSTRAINT "Recebedor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Vinculo_academiaId_situacao_idx" ON "Vinculo"("academiaId", "situacao");

-- CreateIndex
CREATE INDEX "Fundo_academiaId_idx" ON "Fundo"("academiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Layout_academiaId_nome_key" ON "Layout"("academiaId", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_publico_key" ON "Aluno"("publico");

-- CreateIndex
CREATE INDEX "Aluno_academiaId_arquivadoEm_idx" ON "Aluno"("academiaId", "arquivadoEm");

-- CreateIndex
CREATE INDEX "TreinoDoAluno_treinoId_idx" ON "TreinoDoAluno"("treinoId");

-- CreateIndex
CREATE UNIQUE INDEX "Site_endereco_key" ON "Site"("endereco");

-- CreateIndex
CREATE INDEX "Mensalidade_pagaEm_venceEm_idx" ON "Mensalidade"("pagaEm", "venceEm");

-- CreateIndex
CREATE UNIQUE INDEX "Mensalidade_academiaId_mes_key" ON "Mensalidade"("academiaId", "mes");

-- CreateIndex
CREATE UNIQUE INDEX "Academia_publico_key" ON "Academia"("publico");

-- AddForeignKey
ALTER TABLE "Academia" ADD CONSTRAINT "Academia_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "Plano"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vinculo" ADD CONSTRAINT "Vinculo_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "Conta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vinculo" ADD CONSTRAINT "Vinculo_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fundo" ADD CONSTRAINT "Fundo_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Layout" ADD CONSTRAINT "Layout_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aluno" ADD CONSTRAINT "Aluno_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreinoDoAluno" ADD CONSTRAINT "TreinoDoAluno_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreinoDoAluno" ADD CONSTRAINT "TreinoDoAluno_treinoId_fkey" FOREIGN KEY ("treinoId") REFERENCES "Treino"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Site" ADD CONSTRAINT "Site_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mensalidade" ADD CONSTRAINT "Mensalidade_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

