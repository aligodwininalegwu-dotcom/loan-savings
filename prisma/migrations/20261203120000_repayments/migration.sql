-- CreateEnum
CREATE TYPE "RepayFrequency" AS ENUM ('WEEKLY', 'MONTHLY');

-- AlterTable
ALTER TABLE "LoanApplication" ADD COLUMN     "closedAt" TIMESTAMP(3),
ADD COLUMN     "disbursedAt" TIMESTAMP(3),
ADD COLUMN     "disbursedBy" TEXT,
ADD COLUMN     "frequency" "RepayFrequency",
ADD COLUMN     "interestPercent" DECIMAL(5,2),
ADD COLUMN     "payoutReference" TEXT,
ADD COLUMN     "totalRepayable" DECIMAL(14,2),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Installment" (
    "id" TEXT NOT NULL,
    "loanApplicationId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "Installment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Repayment" (
    "id" TEXT NOT NULL,
    "loanApplicationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "receiptUrl" TEXT NOT NULL,
    "reference" TEXT,
    "status" "TxStatus" NOT NULL DEFAULT 'PENDING',
    "adminNote" TEXT,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Repayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Installment_loanApplicationId_number_key" ON "Installment"("loanApplicationId", "number");

-- CreateIndex
CREATE INDEX "Repayment_loanApplicationId_idx" ON "Repayment"("loanApplicationId");

-- CreateIndex
CREATE INDEX "Repayment_userId_idx" ON "Repayment"("userId");

-- CreateIndex
CREATE INDEX "Repayment_status_idx" ON "Repayment"("status");

-- AddForeignKey
ALTER TABLE "Installment" ADD CONSTRAINT "Installment_loanApplicationId_fkey" FOREIGN KEY ("loanApplicationId") REFERENCES "LoanApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Repayment" ADD CONSTRAINT "Repayment_loanApplicationId_fkey" FOREIGN KEY ("loanApplicationId") REFERENCES "LoanApplication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Repayment" ADD CONSTRAINT "Repayment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

