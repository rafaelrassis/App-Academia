-- AlterTable
ALTER TABLE "Aluno" ADD COLUMN     "cobraDesde" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "medidasEm" TIMESTAMP(3),
ADD COLUMN     "planoId" TEXT,
ADD COLUMN     "senhaHash" TEXT,
ADD COLUMN     "venceDia" INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "Mensalidade" ADD COLUMN     "forma" TEXT,
ADD COLUMN     "pagamento" TEXT;

-- AlterTable
ALTER TABLE "Site" ADD COLUMN     "dominio" TEXT,
ADD COLUMN     "dominioDns" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "dominioNoAr" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "PlanoDeAluno" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "centavos" INTEGER NOT NULL,
    "arquivadoEm" TIMESTAMP(3),

    CONSTRAINT "PlanoDeAluno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parcela" (
    "id" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "mes" TEXT,
    "titulo" TEXT NOT NULL,
    "venceEm" TEXT NOT NULL,
    "centavos" INTEGER NOT NULL,
    "pagaEm" TIMESTAMP(3),
    "forma" TEXT,
    "pagamento" TEXT,
    "dispensadaEm" TIMESTAMP(3),

    CONSTRAINT "Parcela_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PixDaAcademia" (
    "academiaId" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,

    CONSTRAINT "PixDaAcademia_pkey" PRIMARY KEY ("academiaId")
);

-- CreateTable
CREATE TABLE "ContaMP" (
    "dono" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "nome" TEXT NOT NULL,

    CONSTRAINT "ContaMP_pkey" PRIMARY KEY ("dono")
);

-- CreateTable
CREATE TABLE "ConviteDeAluno" (
    "hash" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConviteDeAluno_pkey" PRIMARY KEY ("hash")
);

-- CreateTable
CREATE TABLE "SessaoDeAluno" (
    "hash" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessaoDeAluno_pkey" PRIMARY KEY ("hash")
);

-- CreateTable
CREATE TABLE "TreinoFeito" (
    "alunoId" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "treinoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,

    CONSTRAINT "TreinoFeito_pkey" PRIMARY KEY ("alunoId","dia","treinoId")
);

-- CreateTable
CREATE TABLE "Medida" (
    "alunoId" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "peso" INTEGER,
    "altura" INTEGER,
    "gordura" INTEGER,
    "peito" INTEGER,
    "cintura" INTEGER,
    "quadril" INTEGER,
    "braco" INTEGER,
    "coxa" INTEGER,

    CONSTRAINT "Medida_pkey" PRIMARY KEY ("alunoId","dia")
);

-- CreateIndex
CREATE INDEX "PlanoDeAluno_academiaId_idx" ON "PlanoDeAluno"("academiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Parcela_alunoId_mes_key" ON "Parcela"("alunoId", "mes");

-- CreateIndex
CREATE INDEX "ConviteDeAluno_alunoId_idx" ON "ConviteDeAluno"("alunoId");

-- CreateIndex
CREATE INDEX "SessaoDeAluno_alunoId_idx" ON "SessaoDeAluno"("alunoId");

-- CreateIndex
CREATE INDEX "Aluno_email_idx" ON "Aluno"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_academiaId_email_key" ON "Aluno"("academiaId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "Site_dominio_key" ON "Site"("dominio");

-- AddForeignKey
ALTER TABLE "Aluno" ADD CONSTRAINT "Aluno_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "PlanoDeAluno"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoDeAluno" ADD CONSTRAINT "PlanoDeAluno_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Parcela" ADD CONSTRAINT "Parcela_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PixDaAcademia" ADD CONSTRAINT "PixDaAcademia_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConviteDeAluno" ADD CONSTRAINT "ConviteDeAluno_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessaoDeAluno" ADD CONSTRAINT "SessaoDeAluno_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreinoFeito" ADD CONSTRAINT "TreinoFeito_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medida" ADD CONSTRAINT "Medida_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

