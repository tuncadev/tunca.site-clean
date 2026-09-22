export function record(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${path}: expected an object`);
  return value as Record<string, unknown>;
}
export function text(value: unknown, path: string): string {
  if (typeof value !== "string") throw new Error(`${path}: expected a string`);
  return value;
}
export function strings(value: unknown, path: string): string[] {
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === "string")) throw new Error(`${path}: expected strings`);
  return value;
}
export function number(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${path}: expected a finite number`);
  return value;
}
export function safeFile(value: unknown, path: string): string {
  const file = text(value, path);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(file) || file.includes("..")) throw new Error(`${path}: unsafe filename`);
  return file;
}
