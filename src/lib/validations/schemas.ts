import { z } from "zod";
import { cleanOptionalText, normalizePhone } from "@/lib/utils/normalize";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your new password"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    email: z.string().trim().email("Enter a valid work email address"),
    phone: z
      .string()
      .trim()
      .max(40)
      .optional()
      .nullable()
      .transform((v) => cleanOptionalText(v ?? undefined)),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your password"),
    role: z.enum(["employee", "admin"]).default("employee"),
    adminPasskey: z.string().optional().default(""),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((v) => v.role !== "admin" || v.adminPasskey.trim().length > 0, {
    message: "Admin registration passkey is required for Admin accounts",
    path: ["adminPasskey"],
  });

export const verifyRegistrationOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address"),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6,8}$/, "Enter the verification code sent to your email"),
});

export const resendRegistrationOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address"),
});

export const createLeadSchema = z.object({
  name: z.string().trim().min(1, "Lead name is required").max(160),
  phone: z
    .string()
    .trim()
    .min(5, "Phone number is required")
    .max(40)
    .refine((val) => normalizePhone(val).length >= 6, {
      message: "Enter a valid phone number with at least 6 digits",
    }),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(z.literal(""))
    .transform((v) => cleanOptionalText(v)),
  company: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => cleanOptionalText(v)),
  source: z.string().trim().min(1).max(80).default("Manual"),
  campaign: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => cleanOptionalText(v)),
  platform: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => cleanOptionalText(v)),
  message: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .transform((v) => cleanOptionalText(v)),
  status: z.string().trim().min(1).max(80).default("New"),
  assigned_to: z
    .string()
    .uuid("Invalid employee ID")
    .nullable()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  notes: z
    .string()
    .trim()
    .max(3000)
    .optional()
    .transform((v) => cleanOptionalText(v)),
});

export const updateLeadSchema = z.object({
  leadId: z.string().uuid("Invalid lead ID"),
  name: z.string().trim().min(1, "Lead name is required").max(160),
  phone: z
    .string()
    .trim()
    .min(5, "Phone number is required")
    .max(40)
    .refine((val) => normalizePhone(val).length >= 6, {
      message: "Enter a valid phone number with at least 6 digits",
    }),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .nullable()
    .or(z.literal(""))
    .transform((v) => cleanOptionalText(v ?? undefined)),
  company: z
    .string()
    .trim()
    .max(160)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
  campaign: z
    .string()
    .trim()
    .max(120)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
  platform: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
  message: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
  notes: z
    .string()
    .trim()
    .max(3000)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
});

export const assignLeadSchema = z.object({
  leadIds: z.array(z.string().uuid()).min(1, "Select at least one lead"),
  assignedTo: z.string().uuid("Invalid employee ID").nullable(),
});

export const changeLeadStatusSchema = z.object({
  leadId: z.string().uuid("Invalid lead ID"),
  newStatus: z.string().trim().min(1, "Status is required").max(80),
  closedReason: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
  note: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
});

export const bulkStatusUpdateSchema = z.object({
  leadIds: z.array(z.string().uuid()).min(1, "Select at least one lead"),
  newStatus: z.string().trim().min(1).max(80),
});

export const followUpTypeEnum = z.enum(["Call", "WhatsApp", "Email", "Meeting", "Other"]);

export const createFollowUpSchema = z.object({
  leadId: z.string().uuid("Invalid lead ID"),
  title: z.string().trim().min(2, "Title is required").max(160),
  followUpType: followUpTypeEnum.default("Call"),
  followUpAt: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), {
    message: "Valid follow-up date & time is required",
  }),
  message: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
  assignedTo: z.string().uuid().optional(),
});

export const updateFollowUpSchema = z.object({
  followUpId: z.string().uuid("Invalid follow-up ID"),
  title: z.string().trim().min(2, "Title is required").max(160),
  followUpType: followUpTypeEnum,
  followUpAt: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), {
    message: "Valid follow-up date & time is required",
  }),
  message: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
});

export const completeFollowUpSchema = z.object({
  followUpId: z.string().uuid("Invalid follow-up ID"),
  outcome: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
});

export const cancelFollowUpSchema = z.object({
  followUpId: z.string().uuid("Invalid follow-up ID"),
  cancelReason: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
});

export const createNoteSchema = z.object({
  leadId: z.string().uuid("Invalid lead ID"),
  body: z.string().trim().min(1, "Note content is required").max(3000),
  noteType: z.enum(["internal_note", "call_note", "logged_message"]).default("internal_note"),
  followUpType: followUpTypeEnum.optional().nullable(),
  outcome: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
});

export const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required"),
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => cleanOptionalText(v ?? undefined)),
  password: z.string().min(8, "Temporary password must be at least 8 characters"),
  role: z.enum(["employee", "admin"]).default("employee"),
});

export const columnMappingSchema = z.object({
  external_id: z.string().trim().optional().default(""),
  name: z.string().trim().min(1, "Name column mapping is required"),
  phone: z.string().trim().min(1, "Phone column mapping is required"),
  email: z.string().trim().optional().default(""),
  company: z.string().trim().optional().default(""),
  source: z.string().trim().optional().default(""),
  campaign: z.string().trim().optional().default(""),
  platform: z.string().trim().optional().default(""),
  message: z.string().trim().optional().default(""),
  created_at: z.string().trim().optional().default(""),
});

export const googleSheetIntegrationSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Integration name is required").max(120),
  sheetUrl: z.string().trim().url("Enter a valid Google Sheets published URL"),
  sheetTab: z.string().trim().max(80).optional().default("Sheet1"),
  columnMapping: columnMappingSchema,
  isActive: z.boolean().default(true),
});

export const appSettingsSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(100),
  businessTimezone: z.string().trim().min(1, "Timezone is required").max(80),
  defaultFollowUpType: followUpTypeEnum.default("Call"),
  celebrateOnWon: z.boolean().default(true),
});

export const leadStatusConfigSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(60),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex code"),
  sortOrder: z.number().int().min(0).max(1000),
  isWon: z.boolean().default(false),
  isLost: z.boolean().default(false),
  isActive: z.boolean().default(true),
});
