-- CreateTable
CREATE TABLE "TimesheetArchive" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "template" TEXT NOT NULL DEFAULT 'sdd',
    "entries" JSONB NOT NULL,
    "entryCount" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TimesheetArchive_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TimesheetArchive_userId_year_month_idx" ON "TimesheetArchive"("userId", "year", "month");

-- CreateIndex
CREATE INDEX "TimesheetArchive_year_month_idx" ON "TimesheetArchive"("year", "month");

-- AddForeignKey
ALTER TABLE "TimesheetArchive" ADD CONSTRAINT "TimesheetArchive_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
