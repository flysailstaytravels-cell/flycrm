import crypto from "node:crypto";
import type { UserRole } from "@/types/database";

export const PENDING_REG_COOKIE = "flycrm_pending_reg";

export interface PendingRegistrationPayload {
  userId: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  exp: number;
}

function getSigningSecret(explicitSecret?: string): string | null {
  const candidate =
    explicitSecret ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.CRON_SECRET ||
    process.env.ADMIN_REGISTRATION_PASSKEY;
  return candidate && candidate.trim().length > 0 ? candidate.trim() : null;
}

export function signPendingRegistration(
  payload: Omit<PendingRegistrationPayload, "exp">,
  ttlMs = 30 * 60 * 1000,
  explicitSecret?: string
): string | null {
  const secret = getSigningSecret(explicitSecret);
  if (!secret) return null;

  const fullPayload: PendingRegistrationPayload = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyPendingRegistration(
  token: string | undefined | null,
  explicitSecret?: string
): PendingRegistrationPayload | null {
  if (!token) return null;
  const secret = getSigningSecret(explicitSecret);
  if (!secret) return null;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as PendingRegistrationPayload;
    if (
      !parsed ||
      !parsed.userId ||
      !parsed.email ||
      !parsed.fullName ||
      (parsed.role !== "admin" && parsed.role !== "employee") ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
