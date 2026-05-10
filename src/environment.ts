export function isStandalone(): boolean {
  const url = import.meta.url;
  return url.includes("$bunfs") || url.includes("%7EBUN");
}
