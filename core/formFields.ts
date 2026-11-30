// Small checks for answers the dashboard sends, shared by the forms that take them.

/** Trimmed text, or null for a missing or blank answer. */
export function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

/** Whether `value` is a web address starting with http:// or https://. */
export function isWebLink(value: string): boolean {
  // `URL.canParse` checks a link without throwing on a bad one.
  return URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol);
}
