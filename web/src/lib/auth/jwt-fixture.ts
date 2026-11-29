/**
 * Alat bantu PENGUJIAN: membuat JWT palsu (tanpa tanda tangan sungguhan)
 * agar session.ts dan auth-service.ts bisa diuji. Jangan diimpor dari kode aplikasi.
 */
const encode = (value: object): string =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

export const makeJwt = (payload: object): string =>
  `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.signature`;
