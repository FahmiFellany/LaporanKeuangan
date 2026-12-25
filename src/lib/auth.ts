export const AUTH_COOKIE_NAME = "lk_auth_session";
const TOKEN_SALT = "erp-laporan-keuangan-session-v1";

export function isAuthEnabled(): boolean {
  return Boolean(process.env.APP_PASSWORD?.trim());
}

export async function createSessionToken(secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${TOKEN_SALT}:${secret}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(input: string): Promise<boolean> {
  const expected = process.env.APP_PASSWORD?.trim();
  if (!expected) return true;
  const [inputHash, expectedHash] = await Promise.all([
    createSessionToken(input.trim()),
    createSessionToken(expected),
  ]);
  return timingSafeEqualString(inputHash, expectedHash);
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  const expected = process.env.APP_PASSWORD?.trim();
  if (!expected) return true;
  if (!token) return false;
  const expectedToken = await createSessionToken(expected);
  return timingSafeEqualString(token, expectedToken);
}
