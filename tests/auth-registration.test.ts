import { describe, expect, it } from "vitest";
import { verifyAdminPasskey } from "@/lib/auth/passkey";
import { registerSchema } from "@/lib/validations/schemas";

describe("Admin & Employee Registration Validation & Passkey", () => {
  it("verifies admin passkey in constant time and rejects invalid passkeys", () => {
    expect(verifyAdminPasskey("FLYUM27", "FLYUM27")).toBe(true);
    expect(verifyAdminPasskey("  FLYUM27  ", "FLYUM27")).toBe(true);
    expect(verifyAdminPasskey("flyum27", "FLYUM27")).toBe(false);
    expect(verifyAdminPasskey("WRONG", "FLYUM27")).toBe(false);
    expect(verifyAdminPasskey("", "FLYUM27")).toBe(false);
    expect(verifyAdminPasskey("FLYUM27", "")).toBe(false);
  });

  it("allows employee registration without an admin passkey", () => {
    const res = registerSchema.safeParse({
      fullName: "Sam Employee",
      email: "sam@company.com",
      password: "Password123",
      confirmPassword: "Password123",
      role: "employee",
    });
    expect(res.success).toBe(true);
  });

  it("requires admin passkey when registering as admin", () => {
    const missingPasskey = registerSchema.safeParse({
      fullName: "Alex Admin",
      email: "alex@company.com",
      password: "Password123",
      confirmPassword: "Password123",
      role: "admin",
      adminPasskey: "",
    });
    expect(missingPasskey.success).toBe(false);

    const withPasskey = registerSchema.safeParse({
      fullName: "Alex Admin",
      email: "alex@company.com",
      password: "Password123",
      confirmPassword: "Password123",
      role: "admin",
      adminPasskey: "FLYUM27",
    });
    expect(withPasskey.success).toBe(true);
  });
});
