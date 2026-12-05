-- Hapus nilai default nama pemeriksa/penyetuju agar diisi manual lewat Profil.
ALTER TABLE "User" ALTER COLUMN "examinerName" SET DEFAULT '';
ALTER TABLE "User" ALTER COLUMN "approverName" SET DEFAULT '';

-- Bersihkan nilai default lama yang sudah terlanjur tersimpan.
UPDATE "User"
SET "examinerName" = ''
WHERE "examinerName" = 'Rizky dellireza';

UPDATE "User"
SET "approverName" = ''
WHERE "approverName" = 'Markus Adrian Karjadi';
