-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('PROFESSOR', 'GESTAO');

-- CreateEnum
CREATE TYPE "Situacao" AS ENUM ('AGUARDANDO', 'ATIVA', 'RECUSADA', 'DESATIVADA');

-- CreateTable
CREATE TABLE "Academia" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Academia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conta" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "papel" "Papel" NOT NULL DEFAULT 'PROFESSOR',
    "situacao" "Situacao" NOT NULL DEFAULT 'AGUARDANDO',
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Conta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessao" (
    "hash" TEXT NOT NULL,
    "contaId" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sessao_pkey" PRIMARY KEY ("hash")
);

-- CreateTable
CREATE TABLE "Cadastro" (
    "hash" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cadastro_pkey" PRIMARY KEY ("hash")
);

-- CreateTable
CREATE TABLE "NovaSenha" (
    "hash" TEXT NOT NULL,
    "contaId" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NovaSenha_pkey" PRIMARY KEY ("hash")
);

-- CreateTable
CREATE TABLE "TentativaLogin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TentativaLogin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Conta_email_key" ON "Conta"("email");

-- CreateIndex
CREATE INDEX "Conta_academiaId_situacao_idx" ON "Conta"("academiaId", "situacao");

-- CreateIndex
CREATE INDEX "Sessao_contaId_idx" ON "Sessao"("contaId");

-- CreateIndex
CREATE INDEX "Cadastro_email_criadoEm_idx" ON "Cadastro"("email", "criadoEm");

-- CreateIndex
CREATE INDEX "NovaSenha_contaId_idx" ON "NovaSenha"("contaId");

-- CreateIndex
CREATE INDEX "TentativaLogin_email_em_idx" ON "TentativaLogin"("email", "em");

-- AddForeignKey
ALTER TABLE "Conta" ADD CONSTRAINT "Conta_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "Conta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cadastro" ADD CONSTRAINT "Cadastro_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NovaSenha" ADD CONSTRAINT "NovaSenha_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "Conta"("id") ON DELETE CASCADE ON UPDATE CASCADE;
