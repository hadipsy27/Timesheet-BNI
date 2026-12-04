-- Nama pemeriksa & penyetuju dipindah dari .env ke profil pengguna
ALTER TABLE "User"
  ADD COLUMN "examinerName" TEXT NOT NULL DEFAULT 'Rizky dellireza',
  ADD COLUMN "approverName" TEXT NOT NULL DEFAULT 'Markus Adrian Karjadi';
