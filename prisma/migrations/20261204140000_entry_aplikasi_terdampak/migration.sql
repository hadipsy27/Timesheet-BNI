-- Kolom Aplikasi Terdampak pada layout timesheet
ALTER TABLE "TimesheetEntry"
  ADD COLUMN "aplikasiTerdampak" TEXT;
