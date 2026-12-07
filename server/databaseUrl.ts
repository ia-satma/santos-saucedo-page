const strictAliases = new Set(["prefer", "require", "verify-ca"]);

/** Preserve the strict TLS behavior used by pg before its libpq compatibility change. */
export function normalizeDatabaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL is not a valid connection URL.");
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") return value;
  // pg-connection-string uses the last occurrence of a repeated query parameter.
  const mode = url.searchParams.getAll("sslmode").at(-1);
  const libpq = url.searchParams.getAll("uselibpqcompat").at(-1);
  if (!strictAliases.has(mode ?? "") || libpq === "true") return value;
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
