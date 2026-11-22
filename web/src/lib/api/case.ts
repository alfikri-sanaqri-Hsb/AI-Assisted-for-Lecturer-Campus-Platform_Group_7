/**
 * Konversi kunci objek antara snake_case (backend) dan camelCase (web).
 * Hanya kunci objek biasa dan isi array yang diubah; nilai tidak disentuh.
 */

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function mapKeys(value: unknown, convert: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => mapKeys(item, convert));
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [convert(key), mapKeys(inner, convert)]),
    );
  }
  return value;
}

const snakeKeyToCamel = (key: string) =>
  key.replace(/_([a-z0-9])/g, (_match, char: string) => char.toUpperCase());

const camelKeyToSnake = (key: string) =>
  key.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);

export function toCamelCase<T = unknown>(value: unknown): T {
  return mapKeys(value, snakeKeyToCamel) as T;
}

export function toSnakeCase<T = unknown>(value: unknown): T {
  return mapKeys(value, camelKeyToSnake) as T;
}
