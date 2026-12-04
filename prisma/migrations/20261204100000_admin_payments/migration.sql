-- AlterTable
ALTER TABLE "Repayment" ADD COLUMN     "method" TEXT,
ADD COLUMN     "paidOn" TIMESTAMP(3),
ADD COLUMN     "recordedByAdmin" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "receiptUrl" DROP NOT NULL;

