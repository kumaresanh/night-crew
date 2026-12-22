// Preserve JavaScript's default string order across locales.
export function compareNames(a: string, b: string) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
