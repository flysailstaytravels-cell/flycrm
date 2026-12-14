import crypto from "node:crypto";

/**
 * Constant-time server-side check for the admin registration passkey.
 * Never call this on the client or pass the configured passkey to browser bundles.
 */
export function verifyAdminPasskey(
  provided: string | null | undefined,
  configured: string | null | undefined
): boolean {
  if (!provided || !configured) return false;
  const a = Buffer.from(provided.trim(), "utf8");
  const b = Buffer.from(configured.trim(), "utf8");
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}
