-- CreateTable
CREATE TABLE "Backup" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "caminho" TEXT NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3),
    "bytes" INTEGER NOT NULL DEFAULT 0,
    "linhas" INTEGER NOT NULL DEFAULT 0,
    "erro" TEXT,

    CONSTRAINT "Backup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ErroDoSistema" (
    "chave" TEXT NOT NULL,
    "onde" TEXT NOT NULL,
    "mensagem" TEXT NOT NULL,
    "vezes" INTEGER NOT NULL DEFAULT 1,
    "primeiraEm" TIMESTAMP(3) NOT NULL,
    "ultimaEm" TIMESTAMP(3) NOT NULL,
    "resolvidoEm" TIMESTAMP(3),
    "avisadoEm" TIMESTAMP(3),

    CONSTRAINT "ErroDoSistema_pkey" PRIMARY KEY ("chave")
);

-- CreateTable
CREATE TABLE "DadosLegais" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nome" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "noAr" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "DadosLegais_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aceite" (
    "id" TEXT NOT NULL,
    "contaId" TEXT,
    "alunoId" TEXT,
    "versao" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Aceite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Backup_caminho_key" ON "Backup"("caminho");

-- CreateIndex
CREATE INDEX "Backup_tipo_inicio_idx" ON "Backup"("tipo", "inicio");

-- CreateIndex
CREATE INDEX "ErroDoSistema_ultimaEm_idx" ON "ErroDoSistema"("ultimaEm");

-- CreateIndex
CREATE UNIQUE INDEX "Aceite_contaId_versao_key" ON "Aceite"("contaId", "versao");

-- CreateIndex
CREATE UNIQUE INDEX "Aceite_alunoId_versao_key" ON "Aceite"("alunoId", "versao");

-- AddForeignKey
ALTER TABLE "Aceite" ADD CONSTRAINT "Aceite_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "Conta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aceite" ADD CONSTRAINT "Aceite_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;
