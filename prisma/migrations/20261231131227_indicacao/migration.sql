-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "indicacaoUsadaEm" TIMESTAMP(3),
ADD COLUMN     "indicadaPorId" TEXT;

-- AlterTable
ALTER TABLE "PedidoDeTeste" ADD COLUMN     "indicadaPorId" TEXT;

-- AddForeignKey
ALTER TABLE "Academia" ADD CONSTRAINT "Academia_indicadaPorId_fkey" FOREIGN KEY ("indicadaPorId") REFERENCES "Academia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoDeTeste" ADD CONSTRAINT "PedidoDeTeste_indicadaPorId_fkey" FOREIGN KEY ("indicadaPorId") REFERENCES "Academia"("id") ON DELETE SET NULL ON UPDATE CASCADE;
