-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastSavingsReminderAt" TIMESTAMP(3),
ADD COLUMN     "remindersOptOut" BOOLEAN NOT NULL DEFAULT false;

