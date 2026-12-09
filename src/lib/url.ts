/** Raw search params as Next.js passes them to pages. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

/** First value of a possibly repeated param (`?page=2&page=3` -> "2"). */
export function firstParam(params: RawSearchParams, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

/** Flattens repeated params, keeping the first value, so they can be validated by a schema. */
export function flattenParams(params: RawSearchParams): Record<string, string> {
  const flat: Record<string, string> = {};
  for (const key of Object.keys(params)) {
    const value = firstParam(params, key);
    if (value !== undefined) flat[key] = value;
  }
  return flat;
}

/**
 * Builds `pathname?query` with `updates` applied on top of the current params.
 * `undefined` removes a key. Keys are sorted so equal queries produce equal URLs.
 */
export function buildHref(
  pathname: string,
  current: Record<string, string>,
  updates: Record<string, string | number | undefined>,
): string {
  const merged: Record<string, string> = { ...current };
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) delete merged[key];
    else merged[key] = String(value);
  }
  const query = new URLSearchParams(
    Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)),
  ).toString();
  return query ? `${pathname}?${query}` : pathname;
}
