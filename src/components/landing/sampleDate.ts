/** Tanggal untuk teks contoh, misalnya "17 . 12 . 2026". */
export function formatSampleDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date)
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${pick('day')} . ${pick('month')} . ${pick('year')}`
}
