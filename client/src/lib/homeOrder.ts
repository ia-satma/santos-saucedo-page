/** Old layouts nested Industries after Practices; preserve their position during migration. */
export function normalizeHomeOrder(order: readonly string[]): string[] {
  const result = [...order];
  if (!result.includes("industrias")) {
    const practices = result.indexOf("practicas");
    result.splice(practices < 0 ? result.length : practices + 1, 0, "industrias");
  }
  return result;
}
