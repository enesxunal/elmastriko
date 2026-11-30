// Prevent catalog or editorial text from terminating an inline JSON-LD script.
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
