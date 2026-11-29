export function getCurrentAcademicSession() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  // Academic session typically starts in June/July
  // If current month is before June, session is from previous year
  const startYear = currentMonth < 6 ? currentYear - 1 : currentYear;
  const endYear = startYear + 1;
  const endYearShort = String(endYear).slice(-2);

  return `${startYear}-${endYearShort}`;
}
