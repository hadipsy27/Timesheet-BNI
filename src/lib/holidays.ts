export type HolidayType = "national_holiday" | "collective_leave";

export type Holiday = {
  /** Tanggal dalam format YYYY-MM-DD. */
  date: string;
  name: string;
  type: HolidayType;
};

/**
 * Hari libur nasional dan cuti bersama berdasarkan SKB 3 Menteri.
 * Perbarui data di sini setiap terbit SKB tahun berikutnya.
 */
export const HOLIDAYS: Record<number, Holiday[]> = {
  2025: [
    { date: "2025-01-01", name: "Tahun Baru 2025 Masehi", type: "national_holiday" },
    { date: "2025-01-27", name: "Isra Mikraj Nabi Muhammad S.A.W.", type: "national_holiday" },
    { date: "2025-01-28", name: "Tahun Baru Imlek 2576 Kongzili", type: "collective_leave" },
    { date: "2025-01-29", name: "Tahun Baru Imlek 2576 Kongzili", type: "national_holiday" },
    { date: "2025-03-28", name: "Hari Suci Nyepi (Tahun Baru Saka 1947)", type: "collective_leave" },
    { date: "2025-03-29", name: "Hari Suci Nyepi (Tahun Baru Saka 1947)", type: "national_holiday" },
    { date: "2025-03-31", name: "Idul Fitri 1446 Hijriah", type: "national_holiday" },
    { date: "2025-04-01", name: "Idul Fitri 1446 Hijriah", type: "national_holiday" },
    { date: "2025-04-02", name: "Idul Fitri 1446 Hijriah", type: "collective_leave" },
    { date: "2025-04-03", name: "Idul Fitri 1446 Hijriah", type: "collective_leave" },
    { date: "2025-04-04", name: "Idul Fitri 1446 Hijriah", type: "collective_leave" },
    { date: "2025-04-07", name: "Idul Fitri 1446 Hijriah", type: "collective_leave" },
    { date: "2025-04-18", name: "Wafat Yesus Kristus", type: "national_holiday" },
    { date: "2025-04-20", name: "Kebangkitan Yesus Kristus (Paskah)", type: "national_holiday" },
    { date: "2025-05-01", name: "Hari Buruh Internasional", type: "national_holiday" },
    { date: "2025-05-12", name: "Hari Raya Waisak 2569 BE", type: "national_holiday" },
    { date: "2025-05-13", name: "Hari Raya Waisak 2569 BE", type: "collective_leave" },
    { date: "2025-05-29", name: "Kenaikan Yesus Kristus", type: "national_holiday" },
    { date: "2025-05-30", name: "Kenaikan Yesus Kristus", type: "collective_leave" },
    { date: "2025-06-01", name: "Hari Lahir Pancasila", type: "national_holiday" },
    { date: "2025-06-06", name: "Idul Adha 1446 Hijriah", type: "national_holiday" },
    { date: "2025-06-09", name: "Idul Adha 1446 Hijriah", type: "collective_leave" },
    { date: "2025-06-27", name: "1 Muharam Tahun Baru Islam 1447 Hijriah", type: "national_holiday" },
    { date: "2025-08-17", name: "Proklamasi Kemerdekaan", type: "national_holiday" },
    { date: "2025-08-18", name: "Proklamasi Kemerdekaan", type: "collective_leave" },
    { date: "2025-09-05", name: "Maulid Nabi Muhammad S.A.W.", type: "national_holiday" },
    { date: "2025-12-25", name: "Kelahiran Yesus Kristus", type: "national_holiday" },
    { date: "2025-12-26", name: "Kelahiran Yesus Kristus", type: "collective_leave" },
  ],
  2026: [
    { date: "2026-01-01", name: "Tahun Baru 2026 Masehi", type: "national_holiday" },
    { date: "2026-01-16", name: "Isra Mikraj Nabi Muhammad S.A.W.", type: "national_holiday" },
    { date: "2026-02-16", name: "Tahun Baru Imlek 2577 Kongzili", type: "collective_leave" },
    { date: "2026-02-17", name: "Tahun Baru Imlek 2577 Kongzili", type: "national_holiday" },
    { date: "2026-03-18", name: "Hari Suci Nyepi (Tahun Baru Saka 1948)", type: "collective_leave" },
    { date: "2026-03-19", name: "Hari Suci Nyepi (Tahun Baru Saka 1948)", type: "national_holiday" },
    { date: "2026-03-20", name: "Idul Fitri 1447 Hijriah", type: "collective_leave" },
    { date: "2026-03-21", name: "Idul Fitri 1447 Hijriah", type: "national_holiday" },
    { date: "2026-03-22", name: "Idul Fitri 1447 Hijriah", type: "national_holiday" },
    { date: "2026-03-23", name: "Idul Fitri 1447 Hijriah", type: "collective_leave" },
    { date: "2026-03-24", name: "Idul Fitri 1447 Hijriah", type: "collective_leave" },
    { date: "2026-04-03", name: "Wafat Yesus Kristus", type: "national_holiday" },
    { date: "2026-04-05", name: "Kebangkitan Yesus Kristus (Paskah)", type: "national_holiday" },
    { date: "2026-05-01", name: "Hari Buruh Internasional", type: "national_holiday" },
    { date: "2026-05-14", name: "Kenaikan Yesus Kristus", type: "national_holiday" },
    { date: "2026-05-15", name: "Kenaikan Yesus Kristus", type: "collective_leave" },
    { date: "2026-05-27", name: "Idul Adha 1447 Hijriah", type: "national_holiday" },
    { date: "2026-05-28", name: "Idul Adha 1447 Hijriah", type: "collective_leave" },
    { date: "2026-05-31", name: "Hari Raya Waisak 2570 BE", type: "national_holiday" },
    { date: "2026-06-01", name: "Hari Lahir Pancasila", type: "national_holiday" },
    { date: "2026-06-16", name: "1 Muharam Tahun Baru Islam 1448 Hijriah", type: "national_holiday" },
    { date: "2026-08-17", name: "Proklamasi Kemerdekaan", type: "national_holiday" },
    { date: "2026-08-25", name: "Maulid Nabi Muhammad S.A.W.", type: "national_holiday" },
    { date: "2026-12-24", name: "Kelahiran Yesus Kristus", type: "collective_leave" },
    { date: "2026-12-25", name: "Kelahiran Yesus Kristus", type: "national_holiday" },
  ],
  2027: [
    { date: "2027-01-01", name: "Tahun Baru 2027 Masehi", type: "national_holiday" },
    { date: "2027-01-05", name: "Isra Mikraj Nabi Muhammad S.A.W. 1448 Hijriah", type: "national_holiday" },
    { date: "2027-02-05", name: "Tahun Baru Imlek 2578 Kongzili", type: "collective_leave" },
    { date: "2027-02-06", name: "Tahun Baru Imlek 2578 Kongzili", type: "national_holiday" },
    { date: "2027-03-08", name: "Hari Suci Nyepi (Tahun Baru Saka 1949)", type: "national_holiday" },
    { date: "2027-03-09", name: "Idul Fitri 1448 Hijriah", type: "collective_leave" },
    { date: "2027-03-10", name: "Idul Fitri 1448 Hijriah", type: "national_holiday" },
    { date: "2027-03-11", name: "Idul Fitri 1448 Hijriah", type: "national_holiday" },
    { date: "2027-03-12", name: "Idul Fitri 1448 Hijriah", type: "collective_leave" },
    { date: "2027-03-15", name: "Idul Fitri 1448 Hijriah", type: "collective_leave" },
    { date: "2027-03-25", name: "Wafat Yesus Kristus", type: "collective_leave" },
    { date: "2027-03-26", name: "Wafat Yesus Kristus", type: "national_holiday" },
    { date: "2027-03-28", name: "Kebangkitan Yesus Kristus (Paskah)", type: "national_holiday" },
    { date: "2027-05-01", name: "Hari Buruh Internasional", type: "national_holiday" },
    { date: "2027-05-06", name: "Kenaikan Yesus Kristus", type: "national_holiday" },
    { date: "2027-05-17", name: "Idul Adha 1448 Hijriah", type: "national_holiday" },
    { date: "2027-05-18", name: "Idul Adha 1448 Hijriah", type: "collective_leave" },
    { date: "2027-05-19", name: "Hari Raya Waisak 2571 BE", type: "collective_leave" },
    { date: "2027-05-20", name: "Hari Raya Waisak 2571 BE", type: "national_holiday" },
    { date: "2027-06-01", name: "Hari Lahir Pancasila", type: "national_holiday" },
    { date: "2027-06-06", name: "1 Muharam Tahun Baru Islam 1449 Hijriah", type: "national_holiday" },
    { date: "2027-08-15", name: "Maulid Nabi Muhammad S.A.W.", type: "national_holiday" },
    { date: "2027-08-17", name: "Proklamasi Kemerdekaan", type: "national_holiday" },
    { date: "2027-12-24", name: "Kelahiran Yesus Kristus", type: "collective_leave" },
    { date: "2027-12-25", name: "Kelahiran Yesus Kristus", type: "national_holiday" },
    { date: "2027-12-26", name: "Isra Mikraj Nabi Muhammad S.A.W. 1449 Hijriah", type: "national_holiday" },
  ],
};

const HOLIDAY_BY_DATE = new Map<string, Holiday>(
  Object.values(HOLIDAYS)
    .flat()
    .map((holiday) => [holiday.date, holiday])
);

export function getHoliday(date: string): Holiday | null {
  return HOLIDAY_BY_DATE.get(date.slice(0, 10)) ?? null;
}

export function holidayLabel(type: HolidayType): string {
  return type === "collective_leave" ? "Cuti Bersama" : "Libur Nasional";
}

export function supportedHolidayYears(): number[] {
  return Object.keys(HOLIDAYS)
    .map(Number)
    .sort((a, b) => a - b);
}
