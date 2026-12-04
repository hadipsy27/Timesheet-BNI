-- Template selection + signature upload
ALTER TABLE "User"
  ADD COLUMN "defaultTemplate" TEXT NOT NULL DEFAULT 'sdd',
  ADD COLUMN "signatureImage" TEXT;

ALTER TABLE "Timesheet"
  ADD COLUMN "template" TEXT NOT NULL DEFAULT 'sdd';
