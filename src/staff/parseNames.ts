export const MAX_NAME_LENGTH = 40;

/** One name per line or separated by commas. Blank lines and repeats are dropped. */
export function parseNames(text: string): string[] {
  const names = text
    .split(/[\n,]/)
    .map((name) => name.trim().replace(/\s+/g, " ").slice(0, MAX_NAME_LENGTH).trim())
    .filter(Boolean);
  return [...new Set(names)];
}
