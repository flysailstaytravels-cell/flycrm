import { describe, expect, it } from "vitest";
import { verifyAdminPasskey } from "@/lib/auth/passkey";
import {
  signPendingRegistration,
  verifyPendingRegistration,
} from "@/lib/auth/pending-registration";
import {
  registerSchema,
  verifyRegistrationOtpSchema,
} from "@/lib/validations/schemas";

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

  it("validates 6 to 8 digit email OTP tokens cleanly", () => {
    expect(
      verifyRegistrationOtpSchema.safeParse({
        email: "sam@company.com",
        otp: "123456",
      }).success
    ).toBe(true);

    expect(
      verifyRegistrationOtpSchema.safeParse({
        email: "sam@company.com",
        otp: "12345678",
      }).success
    ).toBe(true);

    expect(
      verifyRegistrationOtpSchema.safeParse({
        email: "sam@company.com",
        otp: "12ab56",
      }).success
    ).toBe(false);

    expect(
      verifyRegistrationOtpSchema.safeParse({
        email: "sam@company.com",
        otp: "123",
      }).success
    ).toBe(false);
  });

  it("signs and verifies pending registration tokens while rejecting tampered or expired tokens", () => {
    const secret = "test-signing-secret";
    const token = signPendingRegistration(
      {
        userId: "user-123",
        email: "alex@company.com",
        fullName: "Alex Admin",
        phone: null,
        role: "admin",
      },
      60_000,
      secret
    );
    expect(token).toBeTruthy();

    const verified = verifyPendingRegistration(token, secret);
    expect(verified).not.toBeNull();
    expect(verified?.role).toBe("admin");
    expect(verified?.email).toBe("alex@company.com");

    // Tampered token must fail
    const tampered = `${token}x`;
    expect(verifyPendingRegistration(tampered, secret)).toBeNull();

    // Expired token must fail
    const expired = signPendingRegistration(
      {
        userId: "user-123",
        email: "alex@company.com",
        fullName: "Alex Admin",
        phone: null,
        role: "admin",
      },
      -1000,
      secret
    );
    expect(verifyPendingRegistration(expired, secret)).toBeNull();
  });
});
